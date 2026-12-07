import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

const PayoutSchema = z.object({
  site_code: z.string().min(2),
  farm_name: z.string().min(2),
  manager_name: z.string().min(2),
  crop: z.string().min(2),
  qty_kg: z.number().positive(),
  rate_per_kg_kes: z.number().positive(),
  input_deduction_kes: z.number().min(0),
  mpesa_receipt_code: z.string().optional(),
  notes: z.string().optional(),
});

const PatchPayoutSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['pending', 'confirmed', 'reconciled', 'reversed']),
  mpesa_receipt_code: z.string().optional(),
});

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ payouts: [] });
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from('payments_ledger')
      .select('*')
      .eq('direction', 'outbound_outgrower')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ payouts: data || [] });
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
    const parsed = PayoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please complete all outgrower payout fields.' }, { status: 400 });
    }

    const d = parsed.data;
    const grossKes = Math.round(d.qty_kg * d.rate_per_kg_kes);
    const netPayoutKes = Math.max(0, grossKes - d.input_deduction_kes);

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ ok: true });
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from('payments_ledger')
      .insert({
        direction: 'outbound_outgrower',
        mpesa_receipt_code: d.mpesa_receipt_code?.trim() || null,
        amount_kes: netPayoutKes,
        status: d.mpesa_receipt_code?.trim() ? 'confirmed' : 'pending',
        raw_callback: {
          site_code: d.site_code,
          farm_name: d.farm_name,
          manager_name: d.manager_name,
          crop: d.crop,
          qty_kg: d.qty_kg,
          rate_per_kg_kes: d.rate_per_kg_kes,
          gross_kes: grossKes,
          input_deduction_kes: d.input_deduction_kes,
          notes: d.notes || '',
        },
        verified_by: user.id,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, payout: data });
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
    const parsed = PatchPayoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid payout status update.' }, { status: 400 });
    }

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ ok: true });
    }

    const admin = createAdminClient();
    const updatePayload: Record<string, string | null> = {
      status: parsed.data.status,
      verified_by: user.id,
    };
    if (parsed.data.mpesa_receipt_code !== undefined) {
      updatePayload.mpesa_receipt_code = parsed.data.mpesa_receipt_code.trim() || null;
    }

    const { error } = await admin
      .from('payments_ledger')
      .update(updatePayload)
      .eq('id', parsed.data.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
