import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { canSeePrivateFarmDetails } from '@/lib/rbac';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';

async function requireManagement() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, status: 401, error: 'Unauthorized' };
  if (!isAdminSupabaseConfigured()) return { ok: false as const, status: 500, error: 'DB not configured' };

  const admin = createAdminClient();
  const { data: prof } = await admin
    .from('profiles')
    .select('app_role, is_active, display_name')
    .eq('id', user.id)
    .maybeSingle();

  const role = prof?.is_active ? prof.app_role : null;
  if (!canSeePrivateFarmDetails(role)) {
    return { ok: false as const, status: 403, error: 'Restricted to KISAHOMI Super Admins and Management.' };
  }

  return {
    ok: true as const,
    user,
    admin,
    role: role || 'super_admin',
    displayName: prof?.display_name || user.email || 'KISAHOMI Management',
  };
}

export async function GET() {
  try {
    const gate = await requireManagement();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    const [partnersRes, msgsRes] = await Promise.all([
      gate.admin.from('ngo_partners').select('*').order('created_at', { ascending: false }),
      gate.admin.from('ngo_partner_messages').select('*').order('created_at', { ascending: false }).limit(150),
    ]);

    return NextResponse.json({
      partners: partnersRes.data || [],
      messages: msgsRes.data || [],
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
    const gate = await requireManagement();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    const body = await request.json();
    const kind = body.kind;

    // A. Add a new NGO Partner (optionally provisioning their Supabase Auth login immediately)
    if (kind === 'create_partner') {
      const orgName = String(body.organization_name || '').trim();
      const contactEmail = String(body.contact_email || '').trim().toLowerCase() || null;
      if (!orgName) {
        return NextResponse.json({ error: 'Organization name is required.' }, { status: 400 });
      }

      let linkedUserId: string | null = null;
      let provisionedPassword: string | null = null;

      if (contactEmail && body.provision_login) {
        const tempPwd = String(body.temp_password || 'Partner2027@').trim();
        const { data: listData } = await gate.admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
        const existingAuth = listData?.users?.find((u) => (u.email || '').toLowerCase() === contactEmail);

        if (existingAuth) {
          linkedUserId = existingAuth.id;
          await gate.admin.auth.admin.updateUserById(existingAuth.id, {
            password: tempPwd,
            email_confirm: true,
            user_metadata: {
              ...(existingAuth.user_metadata || {}),
              full_name: body.contact_name || orgName,
              account_kind: 'ngo_partner',
              must_change_password: true,
            },
          });
        } else {
          const { data: created, error: createErr } = await gate.admin.auth.admin.createUser({
            email: contactEmail,
            password: tempPwd,
            email_confirm: true,
            user_metadata: {
              full_name: body.contact_name || orgName,
              account_kind: 'ngo_partner',
              must_change_password: true,
            },
          });
          if (createErr) {
            return NextResponse.json({ error: `Could not create partner login: ${createErr.message}` }, { status: 500 });
          }
          linkedUserId = created.user?.id || null;
        }
        provisionedPassword = tempPwd;
      }

      const { data: inserted, error } = await gate.admin
        .from('ngo_partners')
        .insert({
          organization_name: orgName,
          website_url: body.website_url ? String(body.website_url).trim() : null,
          contact_name: body.contact_name ? String(body.contact_name).trim() : null,
          contact_email: contactEmail,
          user_id: linkedUserId,
          focus_areas: body.focus_areas ? String(body.focus_areas).trim() : 'Community Aggregation & Regenerative Agriculture',
          status: 'active',
          can_view_aggregation: body.can_view_aggregation !== false,
          can_view_seedlings: body.can_view_seedlings !== false,
          can_view_soil_impact: body.can_view_soil_impact !== false,
          can_view_community_trainings: body.can_view_community_trainings !== false,
          created_by_email: gate.user.email || 'management@kisahomi.com',
        })
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      await logAuditEvent({
        actorId: gate.user.id,
        actorEmail: gate.user.email || 'management',
        actorRole: gate.role,
        action: 'create_ngo_partner',
        resourceType: 'ngo_partners',
        resourceId: inserted.id,
        severity: 'info',
        ipAddress: getClientIp(request),
        metadata: { organization_name: orgName, contact_email: contactEmail, provisioned: Boolean(provisionedPassword) },
      });

      return NextResponse.json({ ok: true, partner: inserted, provisionedPassword });
    }

    // B. Management Reply to an NGO Partner Thread
    if (kind === 'reply_message') {
      const partnerId = String(body.partner_id || '').trim();
      const subject = String(body.subject || 'Re: KISAHOMI Partnership').trim();
      const messageBody = String(body.body || '').trim();
      if (!partnerId || !messageBody) {
        return NextResponse.json({ error: 'Partner and reply message are required.' }, { status: 400 });
      }

      const { data: partner } = await gate.admin
        .from('ngo_partners')
        .select('*')
        .eq('id', partnerId)
        .single();
      if (!partner) return NextResponse.json({ error: 'Partner not found.' }, { status: 404 });

      const { data: inserted, error } = await gate.admin
        .from('ngo_partner_messages')
        .insert({
          partner_id: partner.id,
          organization_name: partner.organization_name,
          sender_role: 'management',
          sender_name: gate.displayName,
          sender_email: gate.user.email || 'management@kisahomi.com',
          subject,
          body: messageBody,
          is_read_by_management: true,
          is_read_by_partner: false,
        })
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      // Mark previous partner messages as read by management
      await gate.admin
        .from('ngo_partner_messages')
        .update({ is_read_by_management: true })
        .eq('partner_id', partner.id)
        .eq('sender_role', 'partner');

      if (partner.contact_email) {
        await gate.admin.from('app_notifications').insert({
          notification_type: 'inbox_message',
          title: `Reply from KISAHOMI: ${subject}`,
          message: messageBody.slice(0, 140),
          link_href: '/partner',
          target_audience: 'user',
          target_email: partner.contact_email.toLowerCase(),
        });
      }

      return NextResponse.json({ ok: true, message: inserted });
    }

    return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const gate = await requireManagement();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    const body = await request.json();
    const id = String(body.id || '').trim();
    if (!id) return NextResponse.json({ error: 'Partner ID required.' }, { status: 400 });

    const { data: existing } = await gate.admin.from('ngo_partners').select('*').eq('id', id).single();
    if (!existing) return NextResponse.json({ error: 'Partner not found.' }, { status: 404 });

    const nextEmail =
      body.contact_email !== undefined
        ? String(body.contact_email || '').trim().toLowerCase() || null
        : existing.contact_email;

    let linkedUserId: string | null = existing.user_id || null;
    let provisionedPassword: string | null = null;

    if (body.provision_login && nextEmail) {
      const tempPwd = String(body.temp_password || 'Partner2027@').trim();
      const { data: listData } = await gate.admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const existingAuth = listData?.users?.find((u) => (u.email || '').toLowerCase() === nextEmail);

      if (existingAuth) {
        linkedUserId = existingAuth.id;
        await gate.admin.auth.admin.updateUserById(existingAuth.id, {
          password: tempPwd,
          email_confirm: true,
          user_metadata: {
            ...(existingAuth.user_metadata || {}),
            full_name: body.contact_name || existing.contact_name || existing.organization_name,
            account_kind: 'ngo_partner',
            must_change_password: true,
          },
        });
      } else {
        const { data: created, error: createErr } = await gate.admin.auth.admin.createUser({
          email: nextEmail,
          password: tempPwd,
          email_confirm: true,
          user_metadata: {
            full_name: body.contact_name || existing.contact_name || existing.organization_name,
            account_kind: 'ngo_partner',
            must_change_password: true,
          },
        });
        if (createErr) {
          return NextResponse.json({ error: createErr.message }, { status: 500 });
        }
        linkedUserId = created.user?.id || null;
      }
      provisionedPassword = tempPwd;
    }

    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
      user_id: linkedUserId,
      contact_email: nextEmail,
    };

    if (body.organization_name !== undefined) updatePayload.organization_name = String(body.organization_name).trim();
    if (body.website_url !== undefined) updatePayload.website_url = String(body.website_url || '').trim() || null;
    if (body.contact_name !== undefined) updatePayload.contact_name = String(body.contact_name || '').trim() || null;
    if (body.focus_areas !== undefined) updatePayload.focus_areas = String(body.focus_areas || '').trim() || null;
    if (body.status !== undefined) updatePayload.status = body.status;
    if (body.can_view_aggregation !== undefined) updatePayload.can_view_aggregation = Boolean(body.can_view_aggregation);
    if (body.can_view_seedlings !== undefined) updatePayload.can_view_seedlings = Boolean(body.can_view_seedlings);
    if (body.can_view_soil_impact !== undefined) updatePayload.can_view_soil_impact = Boolean(body.can_view_soil_impact);
    if (body.can_view_community_trainings !== undefined) updatePayload.can_view_community_trainings = Boolean(body.can_view_community_trainings);

    const { data: updated, error } = await gate.admin
      .from('ngo_partners')
      .update(updatePayload)
      .eq('id', id)
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, partner: updated, provisionedPassword });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const gate = await requireManagement();
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Partner ID required.' }, { status: 400 });

    const { error } = await gate.admin.from('ngo_partners').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
