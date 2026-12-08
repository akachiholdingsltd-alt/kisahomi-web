import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';

const OpenTicketSchema = z.object({
  crop_code: z.string().min(3),
  product_name: z.string().min(2),
  value_addition_type: z.string().min(2),
  source_location: z.string().min(2),
  input_qty: z.number().positive(),
  input_unit: z.string().min(1),
  output_unit: z.enum(['ml', 'L', 'g', 'kg', 'bottles', 'jars', 'packs', 'trays', 'pieces']),
  output_qty: z.number().min(0).nullable().optional(),
  quality_photo_url: z.string().nullable().optional(),
  notes: z.string().optional(),
});

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ tickets: [] });
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('processing_tickets')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(120);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ tickets: data || [] });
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
    const parsed = OpenTicketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please complete all processing ticket fields.' }, { status: 400 });
    }

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const d = parsed.data;
    const ticketCode = `KSH-PRC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const hasOutput = typeof d.output_qty === 'number' && d.output_qty > 0;

    const { data: inserted, error } = await admin
      .from('processing_tickets')
      .insert({
        ticket_code: ticketCode,
        crop_code: d.crop_code.toUpperCase(),
        product_name: d.product_name,
        value_addition_type: d.value_addition_type,
        source_location: d.source_location,
        input_qty: d.input_qty,
        input_unit: d.input_unit,
        output_qty: hasOutput ? d.output_qty : null,
        output_unit: d.output_unit,
        status: hasOutput ? 'closed' : 'open',
        closed_at: hasOutput ? new Date().toISOString() : null,
        quality_photo_url: d.quality_photo_url || null,
        logged_by_email: user.email || 'staff@kisahomi.com',
        notes: d.notes || null,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await logAuditEvent({
      actorId: user.id,
      actorEmail: user.email || 'unknown',
      action: hasOutput ? 'create_closed_processing_ticket' : 'open_processing_ticket',
      resourceType: 'processing_tickets',
      resourceId: ticketCode,
      severity: 'info',
      ipAddress: getClientIp(request),
      metadata: { crop_code: d.crop_code, input_qty: d.input_qty, output_qty: d.output_qty, output_unit: d.output_unit },
    });

    return NextResponse.json({ ok: true, ticket: inserted });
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
    if (!body.id) return NextResponse.json({ error: 'Ticket ID required.' }, { status: 400 });

    const outputQty = Number(body.output_qty);
    if (Number.isNaN(outputQty) || outputQty <= 0) {
      return NextResponse.json({ error: 'Enter a valid final processed output quantity to close this ticket.' }, { status: 400 });
    }

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const updates: Record<string, unknown> = {
      output_qty: outputQty,
      status: 'closed',
      closed_at: new Date().toISOString(),
    };
    if (body.output_unit) updates.output_unit = body.output_unit;
    if (body.notes) updates.notes = body.notes;

    const { error } = await admin.from('processing_tickets').update(updates).eq('id', body.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await logAuditEvent({
      actorId: user.id,
      actorEmail: user.email || 'unknown',
      action: 'close_processing_ticket',
      resourceType: 'processing_tickets',
      resourceId: body.id,
      severity: 'info',
      ipAddress: getClientIp(request),
      metadata: updates,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
