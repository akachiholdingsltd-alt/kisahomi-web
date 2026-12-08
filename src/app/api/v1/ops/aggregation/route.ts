import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { canSeePrivateFarmDetails } from '@/lib/rbac';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';

const MovementSchema = z.object({
  stage: z.enum([
    'farm_to_aggregation',
    'aggregation_qc_storage',
    'aggregation_to_hq',
    'hq_to_nairobi_distribution',
    'nairobi_export_dispatch',
    'kenya_online_fulfilment',
  ]),
  aggregation_center_code: z.string().min(2),
  source_county: z.string().min(2),
  source_site_code: z.string().optional(),
  crop_or_product: z.string().min(2),
  gross_weight_kg: z.number().min(0),
  net_weight_kg: z.number().min(0),
  qc_grade: z.enum(['A', 'B', 'C', 'Rejected']),
  moisture_pct: z.number().min(0).max(100).optional().nullable(),
  brix_reading: z.number().min(0).max(40).optional().nullable(),
  storage_bay: z.string().optional(),
  destination: z.string().min(2),
  status: z.enum(['logged', 'qc_passed', 'stored', 'in_transit', 'received_hq', 'dispatched_nairobi', 'fulfilled', 'rejected']),
  notes: z.string().optional(),
});

const DEFAULT_CENTERS = [
  {
    code: 'KSH-AGG-SYA',
    county_name: 'Siaya',
    sub_county: 'Siaya County HQ',
    public_label: 'KISAHOMI HQ & Siaya County Aggregation Centre',
    private_host_note: 'Dual-role hub: Serves as BOTH the Main HQ Processing/Aggregation Hub AND the Siaya County Aggregation Centre.',
    status: 'active',
  },
  {
    code: 'KSH-AGG-MGR',
    county_name: 'Migori',
    sub_county: 'Uriri',
    public_label: 'Migori County Aggregation Centre (Uriri)',
    private_host_note: 'Hosted at Uriri receiving, storage & dispatch point — executive eyes only.',
    status: 'active',
  },
  {
    code: 'KSH-AGG-KSM',
    county_name: 'Kisumu',
    sub_county: 'Kisumu County Hub',
    public_label: 'Kisumu County Aggregation Centre (Planned Expansion)',
    private_host_note: 'Target county aggregation hub for incoming Kisumu outgrowers.',
    status: 'planned',
  },
  {
    code: 'KSH-AGG-HMB',
    county_name: 'Homa Bay',
    sub_county: 'Homa Bay County Hub',
    public_label: 'Homa Bay County Aggregation Centre (Planned Expansion)',
    private_host_note: 'Target county aggregation hub for incoming Homa Bay outgrowers.',
    status: 'planned',
  },
];

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ centers: DEFAULT_CENTERS, movements: [], canSeePrivate: false });
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const role = profile?.is_active ? profile.app_role : null;
    const canSeePrivate = canSeePrivateFarmDetails(role);

    const [centersRes, movRes] = await Promise.all([
      admin.from('aggregation_centers').select('*').order('status', { ascending: true }),
      admin
        .from('aggregation_movements')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100),
    ]);

    const dbCenters = centersRes.data || [];
    const hasSiayaHq = dbCenters.some((c) => c.code === 'KSH-AGG-SYA');
    const mergedCenters = dbCenters.length > 0
      ? hasSiayaHq
        ? dbCenters
        : [DEFAULT_CENTERS[0], ...dbCenters]
      : DEFAULT_CENTERS;

    const centers = mergedCenters.map((c) => ({
      ...c,
      private_host_note: canSeePrivate ? c.private_host_note : null,
    }));

    return NextResponse.json({
      centers,
      movements: movRes.data || [],
      canSeePrivate,
      appRole: role,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = MovementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please complete all required aggregation log fields.' }, { status: 400 });
    }

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const role = profile?.is_active ? profile.app_role : 'staff';
    const d = parsed.data;
    const movementCode = `AGG-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    const { error } = await admin.from('aggregation_movements').insert({
      movement_code: movementCode,
      stage: d.stage,
      aggregation_center_code: d.aggregation_center_code,
      source_county: d.source_county,
      source_site_code: d.source_site_code || null,
      crop_or_product: d.crop_or_product,
      gross_weight_kg: d.gross_weight_kg,
      net_weight_kg: d.net_weight_kg,
      qc_grade: d.qc_grade,
      moisture_pct: d.moisture_pct ?? null,
      brix_reading: d.brix_reading ?? null,
      storage_bay: d.storage_bay || null,
      destination: d.destination,
      status: d.status,
      logged_by_email: user.email || 'staff@kisahomi.com',
      logged_by_role: role || 'staff',
      notes: d.notes || null,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await logAuditEvent({
      actorId: user.id,
      actorEmail: user.email || 'unknown',
      actorRole: role,
      action: 'log_aggregation_movement',
      resourceType: 'aggregation_movements',
      resourceId: movementCode,
      severity: d.qc_grade === 'Rejected' ? 'warning' : 'info',
      ipAddress: getClientIp(request),
      metadata: {
        stage: d.stage,
        center: d.aggregation_center_code,
        crop: d.crop_or_product,
        net_weight_kg: d.net_weight_kg,
        qc_grade: d.qc_grade,
      },
    });

    return NextResponse.json({ ok: true, movementCode });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
