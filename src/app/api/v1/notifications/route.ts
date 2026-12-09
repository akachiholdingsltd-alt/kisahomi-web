import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { canSeePrivateFarmDetails } from '@/lib/rbac';

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ notifications: [], unreadCount: 0, upcomingReminders: [] });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ notifications: [], unreadCount: 0, upcomingReminders: [] });
    }
    const admin = createAdminClient();

    const [profRes, custRes, notifRes, readsRes, upcomingRes] = await Promise.all([
      admin.from('profiles').select('app_role, is_active').eq('id', user.id).maybeSingle(),
      admin.from('customer_accounts').select('tier').eq('user_id', user.id).maybeSingle(),
      admin.from('app_notifications').select('*').order('created_at', { ascending: false }).limit(60),
      admin.from('notification_reads').select('notification_id').eq('user_id', user.id),
      admin
        .from('notice_board_posts')
        .select('id, title, event_date, event_location, audience')
        .not('event_date', 'is', null)
        .gte('event_date', new Date().toISOString())
        .lte('event_date', new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('event_date', { ascending: true })
        .limit(5),
    ]);

    const role = profRes.data?.is_active ? profRes.data.app_role : null;
    const isStaff = Boolean(role);
    const isManagement = canSeePrivateFarmDetails(role);
    const tier = custRes.data?.tier || 'consumer';
    const isMemberFarmer = tier === 'outgrower';
    const canSeeNotices = isStaff || isMemberFarmer;
    const userEmail = (user.email || '').toLowerCase();
    const readIds = new Set((readsRes.data || []).map((r) => r.notification_id));

    const filtered = (notifRes.data || [])
      .filter((n) => {
        // Notice board & calendar reminders: ONLY Member Farmers and Staff
        if (n.notification_type === 'notice' || n.notification_type === 'calendar_reminder') {
          if (!canSeeNotices) return false;
          if (n.target_audience === 'staff' && !isStaff) return false;
          return true;
        }
        // Farm issues: ONLY Management/Super Admins OR the specific farm owner (target_email)
        if (n.notification_type === 'farm_issue') {
          if (n.target_audience === 'management' && isManagement) return true;
          if (n.target_audience === 'user' && (n.target_email || '').toLowerCase() === userEmail) return true;
          return false;
        }
        if (n.target_audience === 'user' && (n.target_email || '').toLowerCase() === userEmail) return true;
        if (n.target_audience === 'management' && isManagement) return true;
        if (n.target_audience === 'staff' && isStaff) return true;
        if (n.target_audience === 'outgrowers' && (isMemberFarmer || isStaff)) return true;
        if (n.target_audience === 'all' && canSeeNotices) return true;
        return false;
      })
      .map((n) => ({
        ...n,
        is_read: readIds.has(n.id),
      }));

    const unreadCount = filtered.filter((n) => !n.is_read).length;

    const visibleReminders = canSeeNotices
      ? (upcomingRes.data || []).filter((r) => {
          if (r.audience === 'staff' && !isStaff) return false;
          return true;
        })
      : [];

    return NextResponse.json({
      notifications: filtered.slice(0, 25),
      unreadCount,
      upcomingReminders: visibleReminders,
      canSeeNoticeBoard: canSeeNotices,
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Server error' }, { status: 500 });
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
    const body = await request.json();
    const ids: string[] = Array.isArray(body.notification_ids) ? body.notification_ids : [];

    if (ids.length > 0) {
      const rows = ids.map((nid) => ({ notification_id: nid, user_id: user.id }));
      await admin.from('notification_reads').upsert(rows, { onConflict: 'notification_id,user_id' });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Server error' }, { status: 500 });
  }
}
