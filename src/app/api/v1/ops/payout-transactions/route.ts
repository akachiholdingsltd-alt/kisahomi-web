import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';

const CreatePayoutSchema = z.object({
  outgrower_name: z.string().min(2),
  outgrower_email: z.string().email().optional().or(z.literal('')),
  outgrower_phone: z.string().optional(),
  aggregation_movement_code: z.string().optional(),
  crop_or_product: z.string().min(2),
  accepted_weight_kg: z.number().min(0),
  amount_kes: z.number().positive(),
  payment_method: z.enum(['M-Pesa', 'Bank Transfer', 'Cash']),
  submitted_tx_code: z.string().min(4),
  notes: z.string().optional(),
});

const CancelPayoutSchema = z.object({
  id: z.string().uuid(),
  cancel_reason: z.string().min(4),
});

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({
        transactions: [],
        counts: { completed: 0, open: 0, cancelled: 0, totalCompletedKes: 0, totalOpenKes: 0 },
      });
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from('outgrower_payout_transactions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(150);

    if (error) {
      return NextResponse.json({
        transactions: [],
        counts: { completed: 0, open: 0, cancelled: 0, totalCompletedKes: 0, totalOpenKes: 0 },
        notice: 'Run Migration 004 in Supabase to activate outgrower_payout_transactions.',
      });
    }

    const rows = data || [];
    const completed = rows.filter((r) => r.status === 'completed');
    const open = rows.filter((r) => r.status === 'open');
    const cancelled = rows.filter((r) => r.status === 'cancelled');

    return NextResponse.json({
      transactions: rows,
      counts: {
        completed: completed.length,
        open: open.length,
        cancelled: cancelled.length,
        totalCompletedKes: completed.reduce((s, r) => s + Number(r.amount_kes || 0), 0),
        totalOpenKes: open.reduce((s, r) => s + Number(r.amount_kes || 0), 0),
      },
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
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = CreatePayoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please complete all payout fields including transaction code.' },
        { status: 400 }
      );
    }

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const { data: prof } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const role = prof?.is_active ? prof.app_role : null;
    if (!role || !['super_admin', 'director', 'operations_manager', 'finance_reviewer'].includes(role)) {
      return NextResponse.json(
        { error: 'Only Super Admins, Directors, Operations, or Finance may submit outgrower payments.' },
        { status: 403 }
      );
    }

    const d = parsed.data;
    const payoutRef = `PAY-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    const { error } = await admin.from('outgrower_payout_transactions').insert({
      payout_ref: payoutRef,
      outgrower_name: d.outgrower_name.trim(),
      outgrower_email: d.outgrower_email ? d.outgrower_email.trim().toLowerCase() : null,
      outgrower_phone: d.outgrower_phone?.trim() || null,
      aggregation_movement_code: d.aggregation_movement_code?.trim() || null,
      crop_or_product: d.crop_or_product.trim(),
      accepted_weight_kg: d.accepted_weight_kg,
      amount_kes: d.amount_kes,
      payment_method: d.payment_method,
      submitted_tx_code: d.submitted_tx_code.trim().toUpperCase(),
      status: 'open',
      submitted_by_email: user.email || 'finance@kisahomi.com',
      notes: d.notes || null,
    });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await logAuditEvent({
      actorId: user.id,
      actorEmail: user.email || 'admin',
      actorRole: role,
      action: 'submit_outgrower_payout',
      resourceType: 'outgrower_payout_transactions',
      resourceId: payoutRef,
      severity: 'info',
      ipAddress: getClientIp(request),
      metadata: {
        amount_kes: d.amount_kes,
        method: d.payment_method,
        tx_code: d.submitted_tx_code.trim().toUpperCase(),
      },
    });

    return NextResponse.json({ ok: true, payoutRef });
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
    const parsed = CancelPayoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please provide a cancellation reason.' }, { status: 400 });
    }

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const { data: prof } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    const role = prof?.is_active ? prof.app_role : null;
    if (!role || !['super_admin', 'director', 'operations_manager', 'finance_reviewer'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { error } = await admin
      .from('outgrower_payout_transactions')
      .update({
        status: 'cancelled',
        cancel_reason: parsed.data.cancel_reason.trim(),
        closed_at: new Date().toISOString(),
      })
      .eq('id', parsed.data.id)
      .eq('status', 'open');

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await logAuditEvent({
      actorId: user.id,
      actorEmail: user.email || 'admin',
      actorRole: role,
      action: 'cancel_outgrower_payout',
      resourceType: 'outgrower_payout_transactions',
      resourceId: parsed.data.id,
      severity: 'warning',
      ipAddress: getClientIp(request),
      metadata: { cancel_reason: parsed.data.cancel_reason },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
