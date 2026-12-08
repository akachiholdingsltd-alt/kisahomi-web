import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { canManageTeam } from '@/lib/rbac';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';

interface ProvisionAccountSpec {
  email: string;
  password: string;
  display_name: string;
  kind: 'management' | 'outgrower';
  app_role?: string;
  department?: string;
  farmer_code?: string;
  county?: string;
}

const ACCOUNTS_TO_PROVISION: ProvisionAccountSpec[] = [
  {
    email: 'maria.otieno69@gmail.com',
    password: 'Kisahomi2026@',
    display_name: 'Maria Otieno',
    kind: 'management',
    app_role: 'operations_manager',
    department: 'operations_sales',
  },
  {
    email: 'ywalgwe@gmail.com',
    password: 'Kisahomi2026@',
    display_name: 'Benjamin Walgwe',
    kind: 'management',
    app_role: 'field_officer',
    department: 'production',
  },
  {
    email: 'churchil.audi@gmail.com',
    password: 'Kisahomi2026@',
    display_name: 'Churchill Audi',
    kind: 'management',
    app_role: 'super_admin',
    department: 'processing_analytics',
  },
  {
    email: 'ojalare063@gmail.com',
    password: 'Success2027@',
    display_name: 'Regina Akinyi Ojala',
    kind: 'outgrower',
    farmer_code: 'KSH-OG-REGINA',
    county: 'Siaya',
  },
  {
    email: 'ktikolo@gmail.com',
    password: 'Success2027@',
    display_name: 'Kentice Tikolo',
    kind: 'outgrower',
    farmer_code: 'KSH-OG-KENTICE',
    county: 'Siaya',
  },
  {
    email: 'dorothy.adega@gmail.com',
    password: 'Success2027@',
    display_name: 'Dorothy Adega',
    kind: 'outgrower',
    farmer_code: 'KSH-OG-DOROTHY',
    county: 'Migori',
  },
];

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ error: 'Supabase admin client not configured.' }, { status: 500 });
    }

    const admin = createAdminClient();
    const { data: callerProfile } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    if (!callerProfile?.is_active || !canManageTeam(callerProfile.app_role)) {
      return NextResponse.json(
        { error: 'Restricted: Only Super Admins or Directors can run batch account provisioning.' },
        { status: 403 }
      );
    }

    const { data: existingList } = await admin.auth.admin.listUsers({ perPage: 1000 });
    const existingByEmail = new Map(
      (existingList?.users || []).map((u) => [(u.email || '').toLowerCase(), u])
    );

    const results: Array<{ email: string; status: string; role: string }> = [];

    for (const acc of ACCOUNTS_TO_PROVISION) {
      const lowerEmail = acc.email.toLowerCase();
      const existing = existingByEmail.get(lowerEmail);
      let userId: string | null = existing?.id || null;
      let statusLabel = 'updated';

      if (!existing) {
        const { data: created, error: createErr } = await admin.auth.admin.createUser({
          email: acc.email,
          password: acc.password,
          email_confirm: true,
          user_metadata: {
            display_name: acc.display_name,
            must_change_password: true,
          },
        });
        if (createErr || !created.user) {
          results.push({
            email: acc.email,
            status: `error: ${createErr?.message || 'create failed'}`,
            role: acc.app_role || 'outgrower',
          });
          continue;
        }
        userId = created.user.id;
        statusLabel = 'created';
      } else {
        // Set temporary password & enforce password change on next login (skip overwriting caller's own password if already signed in)
        const isCallerSelf = existing.id === user.id;
        await admin.auth.admin.updateUserById(existing.id, {
          ...(isCallerSelf ? {} : { password: acc.password }),
          email_confirm: true,
          user_metadata: {
            ...(existing.user_metadata || {}),
            display_name: acc.display_name,
            ...(isCallerSelf ? {} : { must_change_password: true }),
          },
        });
        statusLabel = isCallerSelf ? 'linked_existing_session' : 'reset_with_temp_password';
      }

      if (acc.kind === 'management' && userId) {
        await admin.from('profiles').upsert(
          {
            id: userId,
            email: acc.email,
            display_name: acc.display_name,
            org_entity: 'joint',
            app_role: acc.app_role,
            department: acc.department,
            must_change_password: userId !== user.id,
            is_active: true,
          },
          { onConflict: 'id' }
        );
      }

      if (acc.kind === 'outgrower' && userId) {
        await admin.from('customer_accounts').upsert(
          {
            user_id: userId,
            contact_name: acc.display_name,
            tier: 'outgrower',
            delivery_county: acc.county || 'Siaya',
            phone: '',
          },
          { onConflict: 'user_id' }
        );

        if (acc.farmer_code) {
          await admin
            .from('farmer_documents')
            .update({ farmer_email: acc.email })
            .eq('farmer_code', acc.farmer_code);
        }
      }

      results.push({
        email: acc.email,
        status: statusLabel,
        role: acc.app_role || 'outgrower',
      });
    }

    await logAuditEvent({
      actorId: user.id,
      actorEmail: user.email || 'super_admin',
      actorRole: callerProfile.app_role,
      action: 'batch_provision_management_and_outgrowers',
      resourceType: 'auth_users',
      resourceId: '6_core_accounts',
      severity: 'info',
      ipAddress: getClientIp(request),
      metadata: { results },
    });

    return NextResponse.json({ ok: true, results });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
