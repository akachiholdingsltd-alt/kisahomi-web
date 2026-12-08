import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';

const ROLES = [
  'super_admin',
  'director',
  'operations_manager',
  'field_officer',
  'processing_manager',
  'aggregation_admin',
  'storekeeper',
  'sales_marketing',
  'site_supervisor',
  'livestock_officer',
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
  pause_reason: z.string().nullable().optional(),
});

async function requireSuperAdmin() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, status: 401, error: 'Unauthorized', role: null, user: null };

  const { data: prof } = await supabase
    .from('profiles')
    .select('app_role, is_active')
    .eq('id', user.id)
    .maybeSingle();

  if (!prof?.is_active || (prof.app_role !== 'super_admin' && prof.app_role !== 'director')) {
    return {
      ok: false as const,
      status: 403,
      error: 'Restricted: Super Admin or Director access required.',
      role: prof?.app_role || null,
      user,
    };
  }
  return { ok: true as const, user, role: prof.app_role };
}

export async function GET() {
  try {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ members: [] });
    const admin = createAdminClient();
    let { data, error } = await admin
      .from('profiles')
      .select('id, email, display_name, phone, org_entity, app_role, department, must_change_password, is_active, pause_reason, paused_at, created_at')
      .order('created_at', { ascending: true });

    if (error && error.message.includes('pause_reason')) {
      const retry = await admin
        .from('profiles')
        .select('id, email, display_name, phone, org_entity, app_role, department, must_change_password, is_active, created_at')
        .order('created_at', { ascending: true });
      data = retry.data as typeof data;
      error = retry.error;
    }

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
    if (!gate.ok) {
      if (gate.user) {
        await logAuditEvent({
          actorId: gate.user.id,
          actorEmail: gate.user.email || 'unknown',
          actorRole: gate.role,
          action: 'blocked_unauthorized_staff_create',
          resourceType: 'profiles',
          severity: 'warning',
          ipAddress: getClientIp(request),
        });
      }
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }

    const body = await request.json();
    const parsed = CreateStaffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please complete all staff account fields (min 8-char password).' },
        { status: 400 }
      );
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

    await logAuditEvent({
      actorId: gate.user.id,
      actorEmail: gate.user.email || 'admin',
      actorRole: gate.role,
      action: 'create_staff_account',
      resourceType: 'profiles',
      resourceId: created.user.id,
      severity: 'warning',
      ipAddress: getClientIp(request),
      metadata: { target_email: d.email, target_role: d.app_role, department: d.department },
    });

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
    if (!parsed.success) return NextResponse.json({ error: 'Invalid user update.' }, { status: 400 });

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const updatePayload: Record<string, unknown> = {
      app_role: parsed.data.app_role,
      department: parsed.data.department,
      is_active: parsed.data.is_active,
      pause_reason: parsed.data.is_active ? null : parsed.data.pause_reason || 'Paused by Super Admin',
      paused_at: parsed.data.is_active ? null : new Date().toISOString(),
    };

    let { error } = await admin.from('profiles').update(updatePayload).eq('id', parsed.data.id);
    if (error && error.message.includes('pause_reason')) {
      const retry = await admin
        .from('profiles')
        .update({
          app_role: parsed.data.app_role,
          department: parsed.data.department,
          is_active: parsed.data.is_active,
        })
        .eq('id', parsed.data.id);
      error = retry.error;
    }

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await logAuditEvent({
      actorId: gate.user.id,
      actorEmail: gate.user.email || 'admin',
      actorRole: gate.role,
      action: parsed.data.is_active ? 'update_or_resume_staff' : 'pause_staff_account',
      resourceType: 'profiles',
      resourceId: parsed.data.id,
      severity: 'warning',
      ipAddress: getClientIp(request),
      metadata: {
        new_role: parsed.data.app_role,
        is_active: parsed.data.is_active,
        pause_reason: parsed.data.pause_reason || null,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const reason = searchParams.get('reason') || 'Removed by Super Admin';
    if (!id) return NextResponse.json({ error: 'User ID required.' }, { status: 400 });
    if (id === gate.user.id) {
      return NextResponse.json({ error: 'You cannot delete your own Super Admin account.' }, { status: 400 });
    }

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();

    await admin.from('profiles').delete().eq('id', id);
    await admin.auth.admin.deleteUser(id).catch(() => {});

    await logAuditEvent({
      actorId: gate.user.id,
      actorEmail: gate.user.email || 'admin',
      actorRole: gate.role,
      action: 'remove_staff_account',
      resourceType: 'profiles',
      resourceId: id,
      severity: 'critical',
      ipAddress: getClientIp(request),
      metadata: { reason },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
