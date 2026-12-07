import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { canSeePrivateFarmDetails } from '@/lib/rbac';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';

const SiteSchema = z.object({
  kind: z.literal('site'),
  code: z.string().min(3),
  name: z.string().min(2),
  county_name: z.string().min(2),
  sub_county: z.string().min(2),
  locality: z.string().min(2),
  owner_block: z.enum(['kisahomi_hq', 'kisahomi_farm_sites', 'outgrower', 'county_hub', 'distribution_hub']),
  site_type: z.enum([
    'hq_hub',
    'farm_block',
    'county_hub',
    'outgrower_farm',
    'sub_outgrower',
    'institutional_school',
    'packaging_distribution_hub',
  ]),
  acreage: z.number().min(0).nullable(),
  include_in_cultivated_totals: z.boolean(),
  farm_manager_name: z.string().min(2),
});

const OutgrowerSchema = z.object({
  kind: z.literal('outgrower'),
  site_code: z.string().min(2),
  farmer_code: z.string().min(3),
  full_name: z.string().min(2),
  phone: z.string().optional(),
  acreage: z.number().min(0),
  focus_crops: z.array(z.string()),
});

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ sites: [], outgrowers: [], canSeePrivate: false });
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const role = profile?.is_active ? profile.app_role : null;
    const canSeePrivate = canSeePrivateFarmDetails(role);

    const [sitesRes, outRes] = await Promise.all([
      admin
        .from('sites')
        .select('id, code, name, owner_block, site_type, sub_county, locality, acreage, include_in_cultivated_totals, farm_manager_name, is_active, counties(name)')
        .eq('is_active', true)
        .order('owner_block', { ascending: true }),
      admin
        .from('outgrowers')
        .select('id, farmer_code, full_name, phone, acreage, focus_crops, created_at, sites(code, name)')
        .order('created_at', { ascending: false })
        .limit(100),
    ]);

    // STRICT PRIVACY MASKING: Only Super Admins & the 3 Department Heads see private farm & manager names!
    const rawSites = sitesRes.data || [];
    const sites = canSeePrivate
      ? rawSites
      : rawSites.map((s) => ({
          ...s,
          name:
            s.owner_block === 'kisahomi_hq'
              ? 'KISAHOMI HQ'
              : s.owner_block === 'distribution_hub'
                ? 'Nairobi Distribution & Export Hub'
                : s.owner_block === 'county_hub'
                  ? s.name
                  : 'KISAHOMI OUTGROWER',
          locality: s.owner_block === 'kisahomi_hq' ? 'Siaya County' : s.sub_county || 'Network Zone',
          farm_manager_name: 'Private (Executive Eyes Only)',
        }));

    const rawOutgrowers = outRes.data || [];
    const outgrowers = canSeePrivate
      ? rawOutgrowers
      : rawOutgrowers.map((o) => ({
          ...o,
          full_name: 'KISAHOMI OUTGROWER',
          phone: null,
          sites: Array.isArray(o.sites)
            ? o.sites.map((item) => ({ ...item, name: 'KISAHOMI OUTGROWER' }))
            : o.sites && typeof o.sites === 'object'
              ? { ...(o.sites as unknown as Record<string, unknown>), name: 'KISAHOMI OUTGROWER' }
              : null,
        }));

    return NextResponse.json({
      sites,
      outgrowers,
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

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const role = profile?.is_active ? profile.app_role : null;
    if (!canSeePrivateFarmDetails(role)) {
      await logAuditEvent({
        actorId: user.id,
        actorEmail: user.email || 'unknown',
        actorRole: role,
        action: 'blocked_unauthorized_site_write',
        resourceType: 'sites',
        severity: 'warning',
        ipAddress: getClientIp(request),
      });
      return NextResponse.json(
        { error: 'Restricted: Only Super Admins and Department Heads can register farm sites or outgrowers.' },
        { status: 403 }
      );
    }

    const body = await request.json();

    if (body.kind === 'site') {
      const parsed = SiteSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Please complete all farm site fields.' }, { status: 400 });
      }
      const d = parsed.data;
      const { data: county } = await admin
        .from('counties')
        .select('id')
        .eq('name', d.county_name)
        .maybeSingle();

      const { error } = await admin.from('sites').insert({
        code: d.code.toUpperCase(),
        name: d.name,
        county_id: county?.id ?? null,
        owner_block: d.owner_block,
        site_type: d.site_type,
        sub_county: d.sub_county,
        locality: d.locality,
        acreage: d.acreage,
        include_in_cultivated_totals: d.include_in_cultivated_totals,
        farm_manager_name: d.farm_manager_name,
        is_active: true,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      await logAuditEvent({
        actorId: user.id,
        actorEmail: user.email || 'unknown',
        actorRole: role,
        action: 'create_site',
        resourceType: 'sites',
        resourceId: d.code.toUpperCase(),
        severity: 'info',
        ipAddress: getClientIp(request),
        metadata: { county: d.county_name, owner_block: d.owner_block },
      });

      return NextResponse.json({ ok: true });
    }

    if (body.kind === 'outgrower') {
      const parsed = OutgrowerSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Please complete all outgrower farmer fields.' }, { status: 400 });
      }
      const d = parsed.data;
      const { data: site } = await admin
        .from('sites')
        .select('id')
        .eq('code', d.site_code)
        .maybeSingle();

      const { error } = await admin.from('outgrowers').insert({
        site_id: site?.id ?? null,
        farmer_code: d.farmer_code.toUpperCase(),
        full_name: d.full_name,
        phone: d.phone || null,
        acreage: d.acreage,
        focus_crops: d.focus_crops,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      await logAuditEvent({
        actorId: user.id,
        actorEmail: user.email || 'unknown',
        actorRole: role,
        action: 'create_outgrower',
        resourceType: 'outgrowers',
        resourceId: d.farmer_code.toUpperCase(),
        severity: 'info',
        ipAddress: getClientIp(request),
        metadata: { site_code: d.site_code, acreage: d.acreage },
      });

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Unsupported kind.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
