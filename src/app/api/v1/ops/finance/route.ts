import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

const ExpenseSchema = z.object({
  kind: z.literal('expense'),
  org_entity: z.enum(['akachi', 'lacamo', 'joint']),
  category: z.string().min(2),
  description: z.string().min(2),
  amount_kes: z.number().positive(),
  mpesa_receipt_code: z.string().optional(),
});

const PeriodSchema = z.object({
  kind: z.literal('period'),
  name: z.string().min(3),
  starts_on: z.string().min(8),
  ends_on: z.string().min(8),
});

const PatchPeriodSchema = z.object({
  kind: z.literal('period_status'),
  id: z.string().uuid(),
  status: z.enum(['open', 'closing', 'locked']),
});

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ expenses: [], periods: [] });
    }

    const admin = createAdminClient();
    const [expRes, perRes] = await Promise.all([
      admin
        .from('payments_ledger')
        .select('*')
        .eq('direction', 'expense')
        .order('created_at', { ascending: false })
        .limit(50),
      admin
        .from('accounting_periods')
        .select('*')
        .order('starts_on', { ascending: false })
        .limit(24),
    ]);

    return NextResponse.json({
      expenses: expRes.data || [],
      periods: perRes.data || [],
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
    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();

    if (body.kind === 'expense') {
      const parsed = ExpenseSchema.safeParse(body);
      if (!parsed.success) return NextResponse.json({ error: 'Invalid expense details.' }, { status: 400 });
      const d = parsed.data;
      const { error } = await admin.from('payments_ledger').insert({
        direction: 'expense',
        amount_kes: d.amount_kes,
        mpesa_receipt_code: d.mpesa_receipt_code?.trim() || null,
        status: 'confirmed',
        raw_callback: {
          org_entity: d.org_entity,
          category: d.category,
          description: d.description,
        },
        verified_by: user.id,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    if (body.kind === 'period') {
      const parsed = PeriodSchema.safeParse(body);
      if (!parsed.success) return NextResponse.json({ error: 'Invalid accounting period.' }, { status: 400 });
      const { error } = await admin.from('accounting_periods').insert({
        name: parsed.data.name,
        starts_on: parsed.data.starts_on,
        ends_on: parsed.data.ends_on,
        status: 'open',
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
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
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = PatchPeriodSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'Invalid update.' }, { status: 400 });

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const { error } = await admin
      .from('accounting_periods')
      .update({ status: parsed.data.status })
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
