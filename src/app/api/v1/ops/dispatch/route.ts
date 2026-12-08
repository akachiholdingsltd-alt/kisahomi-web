import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';

const CreateDispatchSchema = z.object({
  origin_location: z.string().min(2),
  destination_location: z.string().min(2),
  item_code: z.string().min(3),
  item_description: z.string().min(2),
  collected_qty: z.number().positive(),
  collected_unit: z.string().min(1),
  produce_photo_url: z.string().nullable().optional(),
  driver_name: z.string().min(2),
  driver_phone: z.string().min(7),
  recipient_type: z.enum([
    'aggregation_hub',
    'hq',
    'nairobi_hub',
    'client',
    'retailer',
    'wholesaler',
    'member_farmer',
  ]),
  recipient_name: z.string().optional(),
  notes: z.string().optional(),
});

export async function GET(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const driverPhone = searchParams.get('driver_phone')?.trim();

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ dispatches: [] });
    const admin = createAdminClient();
    let query = admin
      .from('transport_dispatches')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (driverPhone) {
      query = query.ilike('driver_phone', `%${driverPhone.replace(/\s+/g, '')}%`);
    }

    const { data, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ dispatches: data || [] });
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

    const body = await request.json();
    const parsed = CreateDispatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please complete all transport dispatch fields.' }, { status: 400 });
    }

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const d = parsed.data;
    const dispatchCode = `KSH-TRN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const { data: inserted, error } = await admin
      .from('transport_dispatches')
      .insert({
        dispatch_code: dispatchCode,
        origin_location: d.origin_location,
        destination_location: d.destination_location,
        item_code: d.item_code.toUpperCase(),
        item_description: d.item_description,
        collected_qty: d.collected_qty,
        collected_unit: d.collected_unit,
        produce_photo_url: d.produce_photo_url || null,
        driver_name: d.driver_name,
        driver_phone: d.driver_phone.replace(/\s+/g, ''),
        recipient_type: d.recipient_type,
        recipient_name: d.recipient_name || null,
        status: 'scheduled',
        logged_by_email: user.email || 'staff@kisahomi.com',
        notes: d.notes || null,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await logAuditEvent({
      actorId: user.id,
      actorEmail: user.email || 'unknown',
      action: 'create_transport_dispatch',
      resourceType: 'transport_dispatches',
      resourceId: dispatchCode,
      severity: 'info',
      ipAddress: getClientIp(request),
      metadata: {
        origin: d.origin_location,
        destination: d.destination_location,
        driver_phone: d.driver_phone,
        collected_qty: d.collected_qty,
      },
    });

    return NextResponse.json({ ok: true, dispatch: inserted });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { id, action, lat, lng, signed_delivery_note_url } = body;
    if (!id || !action) {
      return NextResponse.json({ error: 'Dispatch ID and action are required.' }, { status: 400 });
    }

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const now = new Date().toISOString();
    const updates: Record<string, unknown> = {};

    if (action === 'mark_received') {
      updates.status = 'received_in_transit';
      updates.received_at = now;
      if (typeof lat === 'number' && typeof lng === 'number') {
        updates.live_lat = lat;
        updates.live_lng = lng;
        updates.last_gps_at = now;
      }
    } else if (action === 'gps_ping') {
      if (typeof lat !== 'number' || typeof lng !== 'number') {
        return NextResponse.json({ error: 'Valid GPS coordinates required.' }, { status: 400 });
      }
      updates.live_lat = lat;
      updates.live_lng = lng;
      updates.last_gps_at = now;
    } else if (action === 'mark_delivered') {
      if (!signed_delivery_note_url) {
        return NextResponse.json(
          { error: 'Please upload the signed delivery note photo/PDF before marking delivered.' },
          { status: 400 }
        );
      }
      updates.status = 'delivered';
      updates.delivered_at = now;
      updates.signed_delivery_note_url = signed_delivery_note_url;
      if (typeof lat === 'number' && typeof lng === 'number') {
        updates.live_lat = lat;
        updates.live_lng = lng;
        updates.last_gps_at = now;
      }
    } else {
      return NextResponse.json({ error: 'Unsupported dispatch action.' }, { status: 400 });
    }

    const { error } = await admin.from('transport_dispatches').update(updates).eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    if (action !== 'gps_ping') {
      await logAuditEvent({
        actorId: user.id,
        actorEmail: user.email || 'unknown',
        action: `dispatch_${action}`,
        resourceType: 'transport_dispatches',
        resourceId: id,
        severity: 'info',
        ipAddress: getClientIp(request),
        metadata: { lat, lng, has_signed_note: Boolean(signed_delivery_note_url) },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
