import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

const ROLES = [
  'super_admin',
  'director',
  'operations_manager',
  'field_officer',
  'site_supervisor',
  'storekeeper',
  'livestock_officer',
  'processing_manager',
  'finance_reviewer',
  'auditor',
  'read_only',
] as const;

const CreateStaffSchema = z.object({
  email: z.string().email(),
  display_name: z.string().min(2),
  phone: z.string().optional(),
  org_entity: z.enum(['akachi', 'lacamo', 'joint']),
  app_role: z.enum(ROLES),
  department: z.enum(['executive', 'operations_sales', 'production', 'processing_analytics']),
  temp_password: z.string().min(8),
});

const PatchStaffSchema = z.object({
  id: z.string().uuid(),
  app_role: z.enum(ROLES),
  department: z.enum(['executive', 'operations_sales', 'production', 'processing_analytics']),
  is_active: z.boolean(),
});

async function requireSuperAdmin() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, status: 401, error: 'Unauthorized' };

  const { data: prof } = await supabase
    .from('profiles')
    .select('app_role')
    .eq('id', user.id)
    .maybeSingle();

  if (prof?.app_role !== 'super_admin' && prof?.app_role !== 'director') {
    return { ok: false as const, status: 403, error: 'Super Admin or Director access required.' };
  }
  return { ok: true as const, user };
}

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ members: [] });
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('profiles')
      .select('id, email, display_name, phone, org_entity, app_role, department, must_change_password, is_active, created_at')
      .order('created_at', { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ members: data || [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    const body = await request.json();
    const parsed = CreateStaffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please complete all staff account fields (min 8-char password).' }, { status: 400 });
    }

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const d = parsed.data;

    const { data: created, error: authErr } = await admin.auth.admin.createUser({
      email: d.email.trim(),
      password: d.temp_password,
      email_confirm: true,
      user_metadata: { full_name: d.display_name },
    });

    if (authErr || !created.user) {
      return NextResponse.json({ error: authErr?.message || 'Could not create auth user.' }, { status: 500 });
    }

    const { error: profErr } = await admin.from('profiles').upsert({
      id: created.user.id,
      email: d.email.trim(),
      display_name: d.display_name,
      phone: d.phone || null,
      org_entity: d.org_entity,
      app_role: d.app_role,
      department: d.department,
      must_change_password: true,
      is_active: true,
    });

    if (profErr) return NextResponse.json({ error: profErr.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    const body = await request.json();
    const parsed = PatchStaffSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'Invalid role update.' }, { status: 400 });

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const { error } = await admin
      .from('profiles')
      .update({
        app_role: parsed.data.app_role,
        department: parsed.data.department,
        is_active: parsed.data.is_active,
      })
      .eq('id', parsed.data.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
