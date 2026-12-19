import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { canSeePrivateFarmDetails } from '@/lib/rbac';

const MAX_PHOTO_DATA_URL_BYTES = 240 * 1024; // ~180 KB binary image ceiling to keep site ultra-fast

async function getPortalContext() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.email) {
    return { ok: false as const, status: 401, error: 'Please sign in to continue.' };
  }
  if (!isAdminSupabaseConfigured()) {
    return { ok: false as const, status: 500, error: 'Database not configured.' };
  }

  const admin = createAdminClient();
  const email = user.email.toLowerCase();

  const [profRes, handRes, ownedSitesRes] = await Promise.all([
    admin
      .from('profiles')
      .select('app_role, is_active, display_name')
      .eq('id', user.id)
      .maybeSingle(),
    admin
      .from('farm_hands')
      .select('*')
      .or(`user_id.eq.${user.id},email.ilike.${email}`)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    admin.from('sites').select('code, name').ilike('owner_email', email).eq('is_active', true),
  ]);

  const profile = profRes.data;
  const farmHand = handRes.data;
  const role = profile?.is_active ? profile.app_role : null;
  const isManagement = canSeePrivateFarmDetails(role);
  const ownedSiteCodes = (ownedSitesRes.data || []).map((s) => s.code);

  const isFarmHand =
    profile?.app_role === 'farm_hand' ||
    (!isManagement && ownedSiteCodes.length === 0 && Boolean(farmHand));

  const isSuspended =
    isFarmHand &&
    (profile?.is_active === false || (farmHand && farmHand.status !== 'active'));

  return {
    ok: true as const,
    user,
    email,
    admin,
    profile,
    farmHand,
    role,
    isManagement,
    isFarmHand,
    isSuspended,
    ownedSiteCodes,
  };
}

export async function GET(request: Request) {
  try {
    const ctx = await getPortalContext();
    if (!ctx.ok) return NextResponse.json({ error: ctx.error }, { status: ctx.status });

    const { searchParams } = new URL(request.url);
    const mode = searchParams.get('mode') || 'self';

    // Farm Owner or Management oversight feed
    if (mode === 'manage') {
      if (!ctx.isManagement && ctx.ownedSiteCodes.length === 0) {
        const { data: ownHands } = await ctx.admin
          .from('farm_hands')
          .select('id')
          .ilike('owner_email', ctx.email)
          .limit(1);
        if (!ownHands || ownHands.length === 0) {
          return NextResponse.json(
            { error: 'Restricted to Farm Owners and KISAHOMI Management.' },
            { status: 403 }
          );
        }
      }

      const siteCode = searchParams.get('site_code');
      let actQuery = ctx.admin
        .from('farm_hand_activities')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(80);
      let msgQuery = ctx.admin
        .from('farm_hand_messages')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(60);
      let handsQuery = ctx.admin
        .from('farm_hands')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      let shiftsQuery = ctx.admin
        .from('farm_hand_shifts')
        .select('*')
        .order('check_in_at', { ascending: false })
        .limit(60);
      let supplyQuery = ctx.admin
        .from('farm_hand_supply_requests')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(60);
      let tasksQuery = ctx.admin
        .from('farm_hand_tasks')
        .select('*')
        .order('due_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(60);

      if (siteCode) {
        actQuery = actQuery.eq('site_code', siteCode);
        msgQuery = msgQuery.eq('site_code', siteCode);
        handsQuery = handsQuery.eq('site_code', siteCode);
        shiftsQuery = shiftsQuery.eq('site_code', siteCode);
        supplyQuery = supplyQuery.eq('site_code', siteCode);
        tasksQuery = tasksQuery.eq('site_code', siteCode);
      }
      if (!ctx.isManagement) {
        actQuery = actQuery.ilike('owner_email', ctx.email);
        handsQuery = handsQuery.ilike('owner_email', ctx.email);
        shiftsQuery = shiftsQuery.ilike('owner_email', ctx.email);
        supplyQuery = supplyQuery.ilike('owner_email', ctx.email);
        tasksQuery = tasksQuery.ilike('owner_email', ctx.email);
      }

      const [actRes, msgRes, handsRes, shiftsRes, supplyRes, tasksRes] = await Promise.all([
        actQuery,
        msgQuery,
        handsQuery,
        shiftsQuery,
        supplyQuery,
        tasksQuery,
      ]);

      return NextResponse.json({
        activities: actRes.data || [],
        messages: msgRes.data || [],
        farmHands: handsRes.data || [],
        shifts: shiftsRes.data || [],
        supplyRequests: supplyRes.data || [],
        tasks: tasksRes.data || [],
        isManagement: ctx.isManagement,
      });
    }

    // Farm Hand self portal — strictly scoped to ONLY their own farm, own logs, own shifts, own tasks & own messages
    if (ctx.isSuspended) {
      return NextResponse.json(
        {
          suspended: true,
          error:
            'Your farm hand account has been suspended. Please contact your farm owner or KISAHOMI management.',
        },
        { status: 403 }
      );
    }

    if (!ctx.farmHand) {
      return NextResponse.json(
        { error: 'No active farm hand assignment found for this account.' },
        { status: 403 }
      );
    }

    const [actRes, msgRes, shiftsRes, supplyRes, tasksRes] = await Promise.all([
      ctx.admin
        .from('farm_hand_activities')
        .select(
          'id, activity_date, activity_type, title, notes, weather_note, photo_data_url, photo_size_kb, created_at'
        )
        .eq('farm_hand_id', ctx.farmHand.id)
        .order('created_at', { ascending: false })
        .limit(40),
      ctx.admin
        .from('farm_hand_messages')
        .select(
          'id, sender_name, sender_role, subject, body, priority, is_read, read_at, created_at'
        )
        .eq('farm_hand_id', ctx.farmHand.id)
        .order('created_at', { ascending: false })
        .limit(40),
      ctx.admin
        .from('farm_hand_shifts')
        .select(
          'id, shift_date, check_in_at, check_in_lat, check_in_lng, check_out_at, check_out_lat, check_out_lng'
        )
        .eq('farm_hand_id', ctx.farmHand.id)
        .order('check_in_at', { ascending: false })
        .limit(14),
      ctx.admin
        .from('farm_hand_supply_requests')
        .select('id, item_name, quantity_needed, urgency, notes, status, created_at')
        .eq('farm_hand_id', ctx.farmHand.id)
        .order('created_at', { ascending: false })
        .limit(25),
      ctx.admin
        .from('farm_hand_tasks')
        .select(
          'id, assigned_by_name, task_title, scheduled_time, due_date, is_completed, completed_at, created_at'
        )
        .eq('farm_hand_id', ctx.farmHand.id)
        .order('is_completed', { ascending: true })
        .order('due_date', { ascending: false })
        .limit(40),
    ]);

    return NextResponse.json({
      profile: {
        id: ctx.farmHand.id,
        full_name: ctx.farmHand.full_name,
        role_title: ctx.farmHand.role_title || 'Farm Hand',
        site_code: ctx.farmHand.site_code,
        site_name: ctx.farmHand.site_name,
        owner_email: ctx.farmHand.owner_email,
        status: ctx.farmHand.status,
      },
      activities: actRes.data || [],
      messages: msgRes.data || [],
      shifts: shiftsRes.data || [],
      supplyRequests: supplyRes.data || [],
      tasks: tasksRes.data || [],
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
    const ctx = await getPortalContext();
    if (!ctx.ok) return NextResponse.json({ error: ctx.error }, { status: ctx.status });

    const body = await request.json();
    const action = String(body.action || 'log_activity');

    // Helper for verifying active farm hand
    const ensureActiveHand = () =>
      !ctx.isSuspended && Boolean(ctx.farmHand) && ctx.farmHand.status === 'active';

    // 1. Farm Hand logs daily activity & compressed farm progress photo
    if (action === 'log_activity') {
      if (!ensureActiveHand()) {
        return NextResponse.json({ error: 'Your farm hand account is not active.' }, { status: 403 });
      }

      const title = String(body.title || '').trim();
      const activityType = String(body.activity_type || 'daily_photo_update').trim();
      const notes = String(body.notes || '').trim() || null;
      const weatherNote = String(body.weather_note || '').trim() || null;
      const photoDataUrl =
        typeof body.photo_data_url === 'string' && body.photo_data_url.startsWith('data:image/')
          ? body.photo_data_url
          : null;
      const photoSizeKb = Number(body.photo_size_kb) || null;

      if (!title) {
        return NextResponse.json({ error: 'Please add a short update title.' }, { status: 400 });
      }
      if (photoDataUrl && photoDataUrl.length > MAX_PHOTO_DATA_URL_BYTES) {
        return NextResponse.json(
          { error: 'Photo is too large. Please compress below 180 KB to keep KISAHOMI fast.' },
          { status: 400 }
        );
      }

      const { data: created, error } = await ctx.admin
        .from('farm_hand_activities')
        .insert({
          farm_hand_id: ctx.farmHand.id,
          user_id: ctx.user.id,
          farm_hand_name: ctx.farmHand.full_name,
          site_code: ctx.farmHand.site_code,
          site_name: ctx.farmHand.site_name,
          owner_email: ctx.farmHand.owner_email,
          activity_date: new Date().toISOString().slice(0, 10),
          activity_type: activityType,
          title,
          notes,
          weather_note: weatherNote,
          photo_data_url: photoDataUrl,
          photo_size_kb: photoSizeKb,
        })
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, activity: created });
    }

    // 2. Daily Shift Check-In (optional GPS pin)
    if (action === 'check_in') {
      if (!ensureActiveHand()) {
        return NextResponse.json({ error: 'Your farm hand account is not active.' }, { status: 403 });
      }
      const today = new Date().toISOString().slice(0, 10);
      const lat = typeof body.lat === 'number' ? body.lat : null;
      const lng = typeof body.lng === 'number' ? body.lng : null;

      // Check if there is already an open shift today
      const { data: openShift } = await ctx.admin
        .from('farm_hand_shifts')
        .select('*')
        .eq('farm_hand_id', ctx.farmHand.id)
        .eq('shift_date', today)
        .is('check_out_at', null)
        .maybeSingle();

      if (openShift) {
        return NextResponse.json({ ok: true, shift: openShift });
      }

      const { data: shift, error } = await ctx.admin
        .from('farm_hand_shifts')
        .insert({
          farm_hand_id: ctx.farmHand.id,
          user_id: ctx.user.id,
          farm_hand_name: ctx.farmHand.full_name,
          site_code: ctx.farmHand.site_code,
          site_name: ctx.farmHand.site_name,
          owner_email: ctx.farmHand.owner_email,
          shift_date: today,
          check_in_at: new Date().toISOString(),
          check_in_lat: lat,
          check_in_lng: lng,
        })
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, shift });
    }

    // 3. Daily Shift Check-Out (optional GPS pin)
    if (action === 'check_out') {
      if (!ensureActiveHand()) {
        return NextResponse.json({ error: 'Your farm hand account is not active.' }, { status: 403 });
      }
      const shiftId = String(body.shift_id || '').trim();
      const lat = typeof body.lat === 'number' ? body.lat : null;
      const lng = typeof body.lng === 'number' ? body.lng : null;

      if (!shiftId) {
        return NextResponse.json({ error: 'Active shift ID required.' }, { status: 400 });
      }

      const { data: shift, error } = await ctx.admin
        .from('farm_hand_shifts')
        .update({
          check_out_at: new Date().toISOString(),
          check_out_lat: lat,
          check_out_lng: lng,
        })
        .eq('id', shiftId)
        .eq('farm_hand_id', ctx.farmHand.id)
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, shift });
    }

    // 4. Input / Tool Supply Request (Farm Hand -> Farm Owner)
    if (action === 'request_supply') {
      if (!ensureActiveHand()) {
        return NextResponse.json({ error: 'Your farm hand account is not active.' }, { status: 403 });
      }
      const itemName = String(body.item_name || '').trim();
      const quantityNeeded = String(body.quantity_needed || '').trim() || null;
      const urgency = body.urgency === 'urgent' ? 'urgent' : 'normal';
      const notes = String(body.notes || '').trim() || null;

      if (!itemName) {
        return NextResponse.json({ error: 'Please specify the input or tool needed.' }, { status: 400 });
      }

      const { data: reqRow, error } = await ctx.admin
        .from('farm_hand_supply_requests')
        .insert({
          farm_hand_id: ctx.farmHand.id,
          user_id: ctx.user.id,
          farm_hand_name: ctx.farmHand.full_name,
          site_code: ctx.farmHand.site_code,
          site_name: ctx.farmHand.site_name,
          owner_email: ctx.farmHand.owner_email,
          item_name: itemName,
          quantity_needed: quantityNeeded,
          urgency,
          notes,
          status: 'pending',
        })
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, supplyRequest: reqRow });
    }

    // 5. Owner / Admin updates Supply Request status
    if (action === 'update_supply_status') {
      const requestId = String(body.request_id || '').trim();
      const status = ['approved', 'fulfilled', 'declined', 'pending'].includes(body.status)
        ? body.status
        : null;
      if (!requestId || !status) {
        return NextResponse.json({ error: 'Request ID and valid status required.' }, { status: 400 });
      }

      const { data: existing } = await ctx.admin
        .from('farm_hand_supply_requests')
        .select('*')
        .eq('id', requestId)
        .maybeSingle();
      if (!existing) return NextResponse.json({ error: 'Supply request not found.' }, { status: 404 });

      const isOwner = String(existing.owner_email || '').toLowerCase() === ctx.email;
      if (!ctx.isManagement && !isOwner) {
        return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
      }

      const { data: updated, error } = await ctx.admin
        .from('farm_hand_supply_requests')
        .update({
          status,
          resolved_by_email: ctx.email,
          resolved_at: new Date().toISOString(),
        })
        .eq('id', requestId)
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, supplyRequest: updated });
    }

    // 6. Farm Hand ticks off / unticks a Crop Care Checklist task
    if (action === 'toggle_task') {
      if (!ensureActiveHand()) {
        return NextResponse.json({ error: 'Your farm hand account is not active.' }, { status: 403 });
      }
      const taskId = String(body.task_id || '').trim();
      const isCompleted = Boolean(body.is_completed);
      if (!taskId) return NextResponse.json({ error: 'Task ID required.' }, { status: 400 });

      const { data: updated, error } = await ctx.admin
        .from('farm_hand_tasks')
        .update({
          is_completed: isCompleted,
          completed_at: isCompleted ? new Date().toISOString() : null,
        })
        .eq('id', taskId)
        .eq('farm_hand_id', ctx.farmHand.id)
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, task: updated });
    }

    // 7. Owner / Admin assigns a Crop Care Checklist task to a Farm Hand
    if (action === 'create_task') {
      const farmHandId = String(body.farm_hand_id || '').trim();
      const taskTitle = String(body.task_title || '').trim();
      const scheduledTime = String(body.scheduled_time || '').trim() || null;
      const dueDate = String(body.due_date || new Date().toISOString().slice(0, 10)).trim();

      if (!farmHandId || !taskTitle) {
        return NextResponse.json({ error: 'Farm hand and task description are required.' }, { status: 400 });
      }

      const { data: targetHand } = await ctx.admin
        .from('farm_hands')
        .select('*')
        .eq('id', farmHandId)
        .maybeSingle();
      if (!targetHand) return NextResponse.json({ error: 'Farm hand not found.' }, { status: 404 });

      const isOwner = String(targetHand.owner_email || '').toLowerCase() === ctx.email;
      if (!ctx.isManagement && !isOwner) {
        return NextResponse.json(
          { error: 'Only the assigned farm owner or KISAHOMI admins can assign tasks.' },
          { status: 403 }
        );
      }

      const assignedByName =
        ctx.profile?.display_name ||
        (ctx.user.user_metadata?.full_name as string | undefined) ||
        ctx.email;

      const { data: created, error } = await ctx.admin
        .from('farm_hand_tasks')
        .insert({
          farm_hand_id: targetHand.id,
          farm_hand_user_id: targetHand.user_id || null,
          site_code: targetHand.site_code,
          site_name: targetHand.site_name,
          owner_email: targetHand.owner_email,
          assigned_by_name: assignedByName,
          assigned_by_email: ctx.email,
          task_title: taskTitle,
          scheduled_time: scheduledTime,
          due_date: dueDate,
          is_completed: false,
        })
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, task: created });
    }

    // 8. Farm Hand marks an owner/admin message as read
    if (action === 'mark_read') {
      const messageId = String(body.message_id || '').trim();
      if (!messageId || !ctx.farmHand) {
        return NextResponse.json({ error: 'Message ID required.' }, { status: 400 });
      }
      await ctx.admin
        .from('farm_hand_messages')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq('id', messageId)
        .eq('farm_hand_id', ctx.farmHand.id);
      return NextResponse.json({ ok: true });
    }

    // 9. Farm Owner or Management sends a notification/instruction to a Farm Hand
    if (action === 'send_message') {
      const farmHandId = String(body.farm_hand_id || '').trim();
      const subject = String(body.subject || '').trim();
      const msgBody = String(body.body || '').trim();
      const priority = body.priority === 'urgent' ? 'urgent' : 'normal';

      if (!farmHandId || !subject || !msgBody) {
        return NextResponse.json(
          { error: 'Farm hand, subject, and message are required.' },
          { status: 400 }
        );
      }

      const { data: targetHand } = await ctx.admin
        .from('farm_hands')
        .select('*')
        .eq('id', farmHandId)
        .maybeSingle();

      if (!targetHand) {
        return NextResponse.json({ error: 'Farm hand not found.' }, { status: 404 });
      }

      const isOwnerOfHand =
        String(targetHand.owner_email || '').toLowerCase() === ctx.email;
      if (!ctx.isManagement && !isOwnerOfHand) {
        return NextResponse.json(
          { error: 'Only the assigned farm owner or KISAHOMI admins can message this farm hand.' },
          { status: 403 }
        );
      }

      const senderName =
        ctx.profile?.display_name ||
        (ctx.user.user_metadata?.full_name as string | undefined) ||
        ctx.email;
      const senderRole = ctx.isManagement ? 'KISAHOMI Management' : 'Farm Owner';

      const { data: sent, error } = await ctx.admin
        .from('farm_hand_messages')
        .insert({
          farm_hand_id: targetHand.id,
          farm_hand_user_id: targetHand.user_id || null,
          site_code: targetHand.site_code,
          site_name: targetHand.site_name,
          sender_user_id: ctx.user.id,
          sender_name: senderName,
          sender_email: ctx.email,
          sender_role: senderRole,
          subject,
          body: msgBody,
          priority,
        })
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, message: sent });
    }

    return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
