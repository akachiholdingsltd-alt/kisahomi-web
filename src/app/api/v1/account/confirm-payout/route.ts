import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';

const ConfirmSchema = z.object({
  payout_id: z.string().uuid(),
  tx_code: z.string().min(4),
});

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ payouts: [] });
    const admin = createAdminClient();

    const email = (user.email || '').toLowerCase();
    const { data, error } = await admin
      .from('outgrower_payout_transactions')
      .select(
        'id, payout_ref, crop_or_product, accepted_weight_kg, amount_kes, payment_method, status, cancel_reason, farmer_confirmed_tx_code, confirmed_at, closed_at, created_at'
      )
      .ilike('outgrower_email', email)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) return NextResponse.json({ payouts: [] });
    return NextResponse.json({ payouts: data || [] });
  } catch {
    return NextResponse.json({ payouts: [] });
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
    const parsed = ConfirmSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please enter the exact M-Pesa or Bank transaction code you received.' },
        { status: 400 }
      );
    }

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();

    const { data: payout, error: fetchErr } = await admin
      .from('outgrower_payout_transactions')
      .select('*')
      .eq('id', parsed.data.payout_id)
      .single();

    if (fetchErr || !payout) {
      return NextResponse.json({ error: 'Payout transaction not found.' }, { status: 404 });
    }

    if (payout.status !== 'open') {
      return NextResponse.json(
        { error: `This payout is already ${payout.status}.` },
        { status: 400 }
      );
    }

    const userEmail = (user.email || '').toLowerCase();
    if (payout.outgrower_email && payout.outgrower_email.toLowerCase() !== userEmail) {
      return NextResponse.json(
        { error: 'You are not authorized to confirm this payout.' },
        { status: 403 }
      );
    }

    const enteredCode = parsed.data.tx_code.trim().toUpperCase();
    const expectedCode = String(payout.submitted_tx_code || '').trim().toUpperCase();

    if (enteredCode !== expectedCode) {
      await logAuditEvent({
        actorId: user.id,
        actorEmail: user.email || 'farmer',
        actorRole: 'outgrower',
        action: 'payout_code_mismatch',
        resourceType: 'outgrower_payout_transactions',
        resourceId: payout.payout_ref,
        severity: 'warning',
        ipAddress: getClientIp(request),
        metadata: { entered_code: enteredCode },
      });
      return NextResponse.json(
        {
          error:
            'Transaction code does not match KISAHOMI payment records. Please double-check your M-Pesa/Bank SMS and try again.',
        },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const { error: updErr } = await admin
      .from('outgrower_payout_transactions')
      .update({
        status: 'completed',
        farmer_confirmed_tx_code: enteredCode,
        confirmed_by_email: user.email || 'farmer',
        confirmed_at: now,
        closed_at: now,
      })
      .eq('id', payout.id);

    if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

    await logAuditEvent({
      actorId: user.id,
      actorEmail: user.email || 'farmer',
      actorRole: 'outgrower',
      action: 'farmer_confirmed_and_closed_payout',
      resourceType: 'outgrower_payout_transactions',
      resourceId: payout.payout_ref,
      severity: 'info',
      ipAddress: getClientIp(request),
      metadata: { amount_kes: payout.amount_kes, tx_code: enteredCode },
    });

    return NextResponse.json({
      ok: true,
      message: `Receipt confirmed (${enteredCode}). Transaction ${payout.payout_ref} is now closed and logged as Completed.`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
