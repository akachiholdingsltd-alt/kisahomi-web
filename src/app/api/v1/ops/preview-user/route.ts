import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { canManageTeam, canSeePrivateFarmDetails, ROLE_NAV_ACCESS } from '@/lib/rbac';

/**
 * Super Admin / Director "Preview User Account" (View As User) API.
 * Strictly read-only diagnostic snapshot showing exactly what any selected user sees
 * when they log in (portal route, visible menus, Notice Board access, docs, alerts, orders, etc.).
 */
export async function GET(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isAdminSupabaseConfigured()) return NextResponse.json({ error: 'DB not configured' }, { status: 500 });

    const admin = createAdminClient();
    const { data: callerProf } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    if (!callerProf?.is_active || !canManageTeam(callerProf.app_role)) {
      return NextResponse.json(
        { error: 'Restricted: Only Super Admins and Directors can preview user accounts.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const targetEmail = (searchParams.get('email') || '').trim().toLowerCase();

    // Directory of all previewable accounts across Staff, Buyers/Outgrowers, and NGO Partners
    const [profilesRes, customersRes, partnersRes] = await Promise.all([
      admin.from('profiles').select('id, email, display_name, app_role, is_active, must_change_password').limit(200),
      admin.from('customer_accounts').select('id, user_id, email, contact_name, tier, business_name, delivery_county').limit(200),
      admin.from('ngo_partners').select('id, organization_name, contact_name, contact_email, status').limit(100),
    ]);

    const directoryMap = new Map<
      string,
      { email: string; name: string; badge: string; portal: string; isActive: boolean }
    >();

    for (const p of profilesRes.data || []) {
      const em = String(p.email || '').toLowerCase();
      if (!em) continue;
      directoryMap.set(em, {
        email: em,
        name: p.display_name || em,
        badge: `Staff: ${String(p.app_role || '').replaceAll('_', ' ')}`,
        portal: '/ops',
        isActive: Boolean(p.is_active),
      });
    }

    for (const c of customersRes.data || []) {
      const em = String(c.email || '').toLowerCase();
      if (!em || directoryMap.has(em)) continue;
      directoryMap.set(em, {
        email: em,
        name: c.contact_name || c.business_name || em,
        badge: `Account: ${c.tier || 'consumer'}`,
        portal: '/account',
        isActive: true,
      });
    }

    for (const np of partnersRes.data || []) {
      const em = String(np.contact_email || '').toLowerCase();
      if (!em || directoryMap.has(em)) continue;
      directoryMap.set(em, {
        email: em,
        name: `${np.organization_name}${np.contact_name ? ` (${np.contact_name})` : ''}`,
        badge: `NGO Partner (${np.status})`,
        portal: '/partner',
        isActive: np.status === 'active',
      });
    }

    const directory = Array.from(directoryMap.values()).sort((a, b) => a.name.localeCompare(b.name));

    if (!targetEmail) {
      return NextResponse.json({ directory, preview: null });
    }

    const prof = (profilesRes.data || []).find((p) => String(p.email || '').toLowerCase() === targetEmail) || null;
    const cust = (customersRes.data || []).find((c) => String(c.email || '').toLowerCase() === targetEmail) || null;
    const partner = (partnersRes.data || []).find((np) => String(np.contact_email || '').toLowerCase() === targetEmail) || null;

    const isStaff = Boolean(prof?.is_active && prof?.app_role);
    const isManagement = isStaff && canSeePrivateFarmDetails(prof?.app_role);
    const isMemberFarmer = cust?.tier === 'outgrower';
    const isPartner = Boolean(partner && partner.status === 'active' && !isStaff);
    const canSeeNoticeBoard = isStaff || isMemberFarmer;

    const landingPortal = isStaff ? '/ops' : isPartner ? '/partner' : '/account';
    const allowedOpsRoutes = isStaff ? ROLE_NAV_ACCESS[prof!.app_role] || ['/ops'] : [];

    const [docsRes, issuesRes, dailyRes, handsRes, ordersRes, partnerMsgsRes] = await Promise.all([
      admin
        .from('farmer_documents')
        .select('id, farmer_code, title, doc_type, created_at')
        .or(`farmer_email.ilike.${targetEmail},farm_manager_email.ilike.${targetEmail}`)
        .limit(20),
      isManagement
        ? admin.from('farm_issue_reports').select('id, site_name, title, severity, status, created_at').order('created_at', { ascending: false }).limit(10)
        : admin
            .from('farm_issue_reports')
            .select('id, site_name, title, severity, status, created_at')
            .or(`owner_email.ilike.${targetEmail},reported_by_email.ilike.${targetEmail}`)
            .order('created_at', { ascending: false })
            .limit(10),
      isManagement
        ? admin.from('farm_daily_activity_logs').select('id, site_name, log_date, worker_name, status').order('log_date', { ascending: false }).limit(10)
        : admin
            .from('farm_daily_activity_logs')
            .select('id, site_name, log_date, worker_name, status')
            .or(`owner_email.ilike.${targetEmail},opened_by_email.ilike.${targetEmail}`)
            .order('log_date', { ascending: false })
            .limit(10),
      isManagement
        ? admin.from('farm_hands').select('id, site_name, full_name, status').limit(20)
        : admin.from('farm_hands').select('id, site_name, full_name, status').ilike('owner_email', targetEmail).limit(20),
      cust?.id
        ? admin.from('orders').select('id, order_number, status, total_kes, created_at').eq('customer_id', cust.id).order('created_at', { ascending: false }).limit(10)
        : Promise.resolve({ data: [] }),
      partner?.id
        ? admin.from('ngo_partner_messages').select('id, sender_role, subject, created_at').eq('partner_id', partner.id).order('created_at', { ascending: false }).limit(10)
        : Promise.resolve({ data: [] }),
    ]);

    return NextResponse.json({
      directory,
      preview: {
        email: targetEmail,
        displayName: prof?.display_name || cust?.contact_name || partner?.organization_name || targetEmail,
        landingPortal,
        isStaff,
        isManagement,
        isMemberFarmer,
        isPartner,
        appRole: prof?.app_role || null,
        customerTier: cust?.tier || null,
        isActive: prof ? Boolean(prof.is_active) : partner ? partner.status === 'active' : true,
        mustChangePassword: Boolean(prof?.must_change_password),
        canSeeNoticeBoard,
        allowedOpsRoutes,
        documents: docsRes.data || [],
        farmIssues: issuesRes.data || [],
        dailyLogs: dailyRes.data || [],
        farmHands: handsRes.data || [],
        orders: ordersRes.data || [],
        partnerMessages: partnerMsgsRes.data || [],
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Server error' }, { status: 500 });
  }
}
