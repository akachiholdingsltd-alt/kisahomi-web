import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { canSeePrivateFarmDetails } from '@/lib/rbac';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';

const SITE_OWNERS: Record<string, string | null> = {
  'KSH-OUT-ECHO': 'ktikolo@gmail.com',
  'KSH-OUT-REGINA': 'ojalare063@gmail.com',
  'KSH-OUT-DOROTHY': 'dorothy.adega@gmail.com',
  'KSH-OUT-DORCAS': null,
  'KSH-AK-WPF': 'ywalgwe@gmail.com',
  'KSH-AK-ORANGO': 'akachiholdingsltd@gmail.com',
  'KSH-AGG-SYA': 'akachiholdingsltd@gmail.com',
  'KSH-HQ-OGERO': 'akachiholdingsltd@gmail.com',
  'KSH-AK-NYARKISII': 'akachiholdingsltd@gmail.com',
  'KSH-AK-YALA-SCH': 'akachiholdingsltd@gmail.com',
  'KSH-HUB-NBO': 'akachiholdingsltd@gmail.com',
};

async function getCaller() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.email) return { ok: false as const, status: 401, error: 'Unauthorized' };
  if (!isAdminSupabaseConfigured()) return { ok: false as const, status: 500, error: 'DB not configured' };

  const admin = createAdminClient();
  const email = user.email.toLowerCase();
  const [profRes, custRes] = await Promise.all([
    admin.from('profiles').select('app_role, is_active, display_name').eq('id', user.id).maybeSingle(),
    admin.from('customer_accounts').select('tier').eq('user_id', user.id).maybeSingle(),
  ]);

  const role = profRes.data?.is_active ? profRes.data.app_role : null;
  const isManagement = canSeePrivateFarmDetails(role);
  const { data: ownedSiteRows } = await admin
    .from('sites')
    .select('code, name')
    .ilike('owner_email', email)
    .eq('is_active', true);
  const dbOwnedCodes = (ownedSiteRows || []).map((r) => r.code);
  const isFarmOwner =
    custRes.data?.tier === 'outgrower' ||
    custRes.data?.tier === 'outgrower_supply' ||
    dbOwnedCodes.length > 0 ||
    Object.values(SITE_OWNERS).includes(email);

  if (!isManagement && !isFarmOwner) {
    return { ok: false as const, status: 403, error: 'Restricted to KISAHOMI Management or Farm Owners.' };
  }

  return {
    ok: true as const,
    user,
    email,
    admin,
    role: role || 'farm_owner',
    isManagement,
    isFarmOwner,
    dbOwnedCodes,
    ownedSiteRows: ownedSiteRows || [],
  };
}

export async function GET(request: Request) {
  try {
    const gate = await getCaller();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    const { searchParams } = new URL(request.url);
    const siteCode = searchParams.get('site_code');

    let query = gate.admin.from('farm_hands').select('*').order('created_at', { ascending: false });
    if (siteCode) query = query.eq('site_code', siteCode);
    if (!gate.isManagement) {
      query = query.ilike('owner_email', gate.email);
    }

    const { data, error } = await query.limit(200);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({
      farmHands: data || [],
      isManagement: gate.isManagement,
      ownedSites: Array.from(
        new Set([
          ...Object.entries(SITE_OWNERS)
            .filter(([, owner]) => owner === gate.email)
            .map(([code]) => code),
          ...gate.dbOwnedCodes,
        ])
      ),
      ownedSiteDetails: gate.ownedSiteRows,
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const gate = await getCaller();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    const body = await request.json();
    const siteCode = String(body.site_code || '').trim();
    const siteName = String(body.site_name || siteCode).trim();
    const fullName = String(body.full_name || '').trim();
    const phone = String(body.phone || '').trim() || null;
    const handEmail = String(body.email || '').trim().toLowerCase() || null;
    const roleTitle = String(body.role_title || 'Farm Hand').trim();

    if (!siteCode || !fullName) {
      return NextResponse.json({ error: 'Farm site and farm hand full name are required.' }, { status: 400 });
    }

    const mappedOwner = SITE_OWNERS[siteCode] ?? (gate.isManagement ? null : gate.email);
    const ownerEmail = body.owner_email ? String(body.owner_email).trim().toLowerCase() : mappedOwner;

    if (!gate.isManagement && ownerEmail !== gate.email) {
      return NextResponse.json({ error: 'You can only add farm hands to your own farm.' }, { status: 403 });
    }

    let linkedUserId: string | null = null;
    let provisionedPassword: string | null = null;

    if (handEmail && body.provision_login) {
      const tempPwd = String(body.temp_password || 'FarmHand2027@').trim();
      const { data: listData } = await gate.admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const existingAuth = listData?.users?.find((u) => (u.email || '').toLowerCase() === handEmail);

      if (existingAuth) {
        linkedUserId = existingAuth.id;
        await gate.admin.auth.admin.updateUserById(existingAuth.id, {
          password: tempPwd,
          email_confirm: true,
        });
      } else {
        const { data: created, error: createErr } = await gate.admin.auth.admin.createUser({
          email: handEmail,
          password: tempPwd,
          email_confirm: true,
          user_metadata: { full_name: fullName, site_code: siteCode },
        });
        if (createErr) {
          return NextResponse.json({ error: `Could not create farm hand login: ${createErr.message}` }, { status: 500 });
        }
        linkedUserId = created.user?.id || null;
      }

      if (linkedUserId) {
        await gate.admin.from('profiles').upsert(
          {
            id: linkedUserId,
            email: handEmail,
            display_name: fullName,
            phone,
            org_entity: 'joint',
            app_role: 'farm_hand',
            department: 'production',
            is_active: true,
            must_change_password: true,
          },
          { onConflict: 'id' }
        );
      }
      provisionedPassword = tempPwd;
    }

    const { data: inserted, error } = await gate.admin
      .from('farm_hands')
      .insert({
        site_code: siteCode,
        site_name: siteName,
        owner_email: ownerEmail,
        full_name: fullName,
        phone,
        email: handEmail,
        user_id: linkedUserId,
        role_title: roleTitle,
        status: 'active',
        created_by_email: gate.email,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await logAuditEvent({
      actorId: gate.user.id,
      actorEmail: gate.email,
      actorRole: gate.role,
      action: 'add_farm_hand',
      resourceType: 'farm_hands',
      resourceId: inserted.id,
      severity: 'info',
      ipAddress: getClientIp(request),
      metadata: { site_code: siteCode, full_name: fullName, handEmail },
    });

    return NextResponse.json({ ok: true, farmHand: inserted, provisionedPassword });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Server error' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const gate = await getCaller();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    const body = await request.json();
    const id = String(body.id || '').trim();
    const status = body.status === 'active' ? 'active' : 'deactivated';
    if (!id) return NextResponse.json({ error: 'Farm hand ID required.' }, { status: 400 });

    const { data: existing } = await gate.admin.from('farm_hands').select('*').eq('id', id).single();
    if (!existing) return NextResponse.json({ error: 'Farm hand not found.' }, { status: 404 });

    if (!gate.isManagement && String(existing.owner_email || '').toLowerCase() !== gate.email) {
      return NextResponse.json({ error: 'You can only manage farm hands on your own farm.' }, { status: 403 });
    }

    const { error } = await gate.admin
      .from('farm_hands')
      .update({
        status,
        deactivated_by_email: status === 'deactivated' ? gate.email : null,
        deactivated_at: status === 'deactivated' ? new Date().toISOString() : null,
      })
      .eq('id', id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Sync login active status immediately & ban/unban at Supabase Auth level
    if (existing.user_id) {
      await gate.admin
        .from('profiles')
        .update({ is_active: status === 'active' })
        .eq('id', existing.user_id);
      await gate.admin.auth.admin
        .updateUserById(existing.user_id, {
          ban_duration: status === 'active' ? 'none' : '876000h',
        })
        .catch(() => {});
    }

    await logAuditEvent({
      actorId: gate.user.id,
      actorEmail: gate.email,
      actorRole: gate.role,
      action: status === 'deactivated' ? 'deactivate_farm_hand' : 'reactivate_farm_hand',
      resourceType: 'farm_hands',
      resourceId: id,
      severity: 'warning',
      ipAddress: getClientIp(request),
      metadata: { site_code: existing.site_code, full_name: existing.full_name },
    });

    return NextResponse.json({ ok: true, status });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const gate = await getCaller();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Farm hand ID required.' }, { status: 400 });

    const { data: existing } = await gate.admin.from('farm_hands').select('*').eq('id', id).single();
    if (!existing) return NextResponse.json({ error: 'Farm hand not found.' }, { status: 404 });

    if (!gate.isManagement && String(existing.owner_email || '').toLowerCase() !== gate.email) {
      return NextResponse.json({ error: 'You can only remove farm hands from your own farm.' }, { status: 403 });
    }

    if (existing.user_id) {
      await gate.admin.from('profiles').update({ is_active: false }).eq('id', existing.user_id);
    }

    const { error } = await gate.admin.from('farm_hands').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Server error' }, { status: 500 });
  }
}
