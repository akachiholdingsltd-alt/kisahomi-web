import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { canSeePrivateFarmDetails } from '@/lib/rbac';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ posts: [], canPost: false, canSeeNoticeBoard: false });
    }
    const admin = createAdminClient();

    const [profRes, custRes] = await Promise.all([
      admin.from('profiles').select('app_role, is_active').eq('id', user.id).maybeSingle(),
      admin.from('customer_accounts').select('tier').eq('user_id', user.id).maybeSingle(),
    ]);

    const role = profRes.data?.is_active ? profRes.data.app_role : null;
    const isStaff = Boolean(role);
    const isMemberFarmer = custRes.data?.tier === 'outgrower';
    const canPost = canSeePrivateFarmDetails(role);

    // STRICT PRIVACY: Only Member Farmers (Outgrowers) and Staff can see the Notice Board.
    // Consumers, retailers, wholesalers, and external partners cannot view it.
    if (!isStaff && !isMemberFarmer) {
      return NextResponse.json(
        {
          posts: [],
          canPost: false,
          isStaff: false,
          canSeeNoticeBoard: false,
          redirectTo: '/login',
          error: 'Please sign in with a KISAHOMI member farmer or staff account to view the Notice Board.',
        },
        { status: 403 }
      );
    }

    const { data: allPosts, error } = await admin
      .from('notice_board_posts')
      .select('*')
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(80);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const visiblePosts = (allPosts || []).filter((p) => {
      if (canPost) return true;
      if (p.audience === 'all') return true;
      if (p.audience === 'staff' && isStaff) return true;
      if (p.audience === 'outgrowers' && (isMemberFarmer || isStaff)) return true;
      return false;
    });

    return NextResponse.json({
      posts: visiblePosts,
      canPost,
      isStaff,
      canSeeNoticeBoard: true,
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

    const { data: prof } = await admin
      .from('profiles')
      .select('app_role, is_active, display_name')
      .eq('id', user.id)
      .maybeSingle();

    const role = prof?.is_active ? prof.app_role : null;
    if (!canSeePrivateFarmDetails(role)) {
      return NextResponse.json(
        { error: 'Restricted: Only Super Admins and Management can publish official notices or calendar trainings.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const title = String(body.title || '').trim();
    const text = String(body.body || '').trim();
    if (!title || !text) {
      return NextResponse.json({ error: 'Notice title and message are required.' }, { status: 400 });
    }

    const requestedAudience = String(body.audience || 'all');
    const audience = ['all', 'staff', 'outgrowers'].includes(requestedAudience)
      ? requestedAudience
      : 'all';
    const eventDate = body.event_date ? new Date(body.event_date).toISOString() : null;

    const { data: inserted, error } = await admin
      .from('notice_board_posts')
      .insert({
        title,
        body: text,
        category: body.category || 'general',
        audience,
        is_pinned: Boolean(body.is_pinned),
        event_date: eventDate,
        event_location: body.event_location || null,
        reminder_enabled: body.reminder_enabled !== false,
        posted_by_email: user.email || 'management@kisahomi.com',
        posted_by_name: prof?.display_name || user.email || 'KISAHOMI Management',
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Broadcast live In-App Notification ONLY to member farmers and/or staff
    await admin.from('app_notifications').insert({
      notification_type: eventDate ? 'calendar_reminder' : 'notice',
      title: eventDate ? `Calendar Event: ${title}` : `Notice Board: ${title}`,
      message: eventDate
        ? `${new Date(eventDate).toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short' })}${body.event_location ? ` @ ${body.event_location}` : ''} — ${text.slice(0, 120)}`
        : text.slice(0, 140),
      link_href: audience === 'staff' ? '/ops/notices' : '/account#notice-board',
      target_audience: audience === 'all' ? 'outgrowers' : audience,
    });

    await logAuditEvent({
      actorId: user.id,
      actorEmail: user.email || 'management',
      actorRole: role,
      action: 'publish_notice_board_post',
      resourceType: 'notice_board_posts',
      resourceId: inserted?.id || title,
      severity: 'info',
      ipAddress: getClientIp(request),
      metadata: { title, audience, eventDate },
    });

    return NextResponse.json({ ok: true, post: inserted });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const { data: prof } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    if (!prof?.is_active || !canSeePrivateFarmDetails(prof.app_role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Notice ID required.' }, { status: 400 });

    const { error } = await admin.from('notice_board_posts').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Server error' }, { status: 500 });
  }
}
