import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

const CreateSettlementSchema = z.object({
  channel_scope: z.enum(['kisahomi_network', 'external_channel']),
  title_owner: z.enum(['akachi', 'lacamo', 'joint']),
  gross_revenue_kes: z.number().min(0),
  akachi_deductions_kes: z.number().min(0),
  lacamo_deductions_kes: z.number().min(0),
  reference_note: z.string().optional(),
});

const PatchSettlementSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['draft', 'verified', 'settled']),
});

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ settlements: [] });
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from('commercial_settlements')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ settlements: data || [] });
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
    const parsed = CreateSettlementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid settlement inputs.' }, { status: 400 });
    }

    const d = parsed.data;
    const netProfit = Math.max(0, d.gross_revenue_kes - d.akachi_deductions_kes - d.lacamo_deductions_kes);

    let akachiPct = 50;
    let lacamoPct = 50;
    let owner: 'akachi' | 'lacamo' | 'joint' = 'joint';

    if (d.channel_scope === 'external_channel') {
      owner = d.title_owner === 'lacamo' ? 'lacamo' : 'akachi';
      if (owner === 'akachi') {
        akachiPct = 60;
        lacamoPct = 40;
      } else {
        akachiPct = 40;
        lacamoPct = 60;
      }
    }

    const akachiPayout = Math.round((netProfit * akachiPct) / 100);
    const lacamoPayout = Math.round((netProfit * lacamoPct) / 100);

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ ok: true });
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from('commercial_settlements')
      .insert({
        channel_scope: d.channel_scope,
        title_owner: owner,
        gross_revenue_kes: d.gross_revenue_kes,
        akachi_deductions_kes: d.akachi_deductions_kes,
        lacamo_deductions_kes: d.lacamo_deductions_kes,
        deduction_line_items: d.reference_note ? [{ note: d.reference_note }] : [],
        akachi_share_pct: akachiPct,
        lacamo_share_pct: lacamoPct,
        akachi_payout_kes: akachiPayout,
        lacamo_payout_kes: lacamoPayout,
        status: 'draft',
        verified_by: user.id,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, settlement: data });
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
    const parsed = PatchSettlementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid status update.' }, { status: 400 });
    }

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ ok: true });
    }

    const admin = createAdminClient();
    const { error } = await admin
      .from('commercial_settlements')
      .update({ status: parsed.data.status, verified_by: user.id })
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

export async function DELETE(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Settlement ID required.' }, { status: 400 });

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();

    const { data: prof } = await admin
      .from('profiles')
      .select('app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    if (!prof?.is_active || !['super_admin', 'director'].includes(prof.app_role || '')) {
      return NextResponse.json({ error: 'Super Admin or Director access required to delete settlements.' }, { status: 403 });
    }

    const { error } = await admin.from('commercial_settlements').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
