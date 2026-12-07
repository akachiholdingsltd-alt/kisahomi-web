import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

const MovementSchema = z.object({
  site_code: z.string().min(2),
  product_sku: z.string().min(2),
  movement_type: z.enum([
    'receipt',
    'issue',
    'order_reserve',
    'order_dispatch',
    'count_adjustment',
    'processing_out',
  ]),
  qty_delta: z.number().refine((v) => v !== 0, 'Quantity must be non-zero'),
});

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ balances: [], movements: [], products: [] });
    }

    const admin = createAdminClient();
    const [movRes, prodRes] = await Promise.all([
      admin
        .from('inventory_ledger')
        .select('id, movement_type, qty_delta, created_at, sites(code, name), products(sku, name, unit)')
        .order('created_at', { ascending: false })
        .limit(100),
      admin
        .from('products')
        .select('id, sku, name, unit, catalog_group')
        .eq('is_published', true)
        .order('name', { ascending: true }),
    ]);

    const movements = movRes.data || [];

    // Aggregate on-hand balance per (site_code, product_sku)
    const balanceMap = new Map<
      string,
      { site_code: string; site_name: string; sku: string; product_name: string; unit: string; on_hand: number }
    >();

    for (const m of movements) {
      const siteObj = (Array.isArray(m.sites) ? m.sites[0] : m.sites) as { code?: string; name?: string } | null;
      const prodObj = (Array.isArray(m.products) ? m.products[0] : m.products) as {
        sku?: string;
        name?: string;
        unit?: string;
      } | null;
      if (!siteObj?.code || !prodObj?.sku) continue;
      const key = `${siteObj.code}::${prodObj.sku}`;
      const prev = balanceMap.get(key) || {
        site_code: siteObj.code,
        site_name: siteObj.name || siteObj.code,
        sku: prodObj.sku,
        product_name: prodObj.name || prodObj.sku,
        unit: prodObj.unit || 'unit',
        on_hand: 0,
      };
      prev.on_hand += Number(m.qty_delta || 0);
      balanceMap.set(key, prev);
    }

    return NextResponse.json({
      balances: Array.from(balanceMap.values()).sort((a, b) => a.on_hand - b.on_hand),
      movements: movements.slice(0, 30),
      products: prodRes.data || [],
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
    const parsed = MovementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid stock movement inputs.' }, { status: 400 });
    }

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ ok: true });
    }

    const admin = createAdminClient();
    const d = parsed.data;

    const [siteRes, prodRes] = await Promise.all([
      admin.from('sites').select('id').eq('code', d.site_code).single(),
      admin.from('products').select('id').eq('sku', d.product_sku).single(),
    ]);

    if (!siteRes.data || !prodRes.data) {
      return NextResponse.json({ error: 'Hub site or product SKU not found.' }, { status: 404 });
    }

    const signedDelta =
      ['issue', 'order_reserve', 'order_dispatch'].includes(d.movement_type) && d.qty_delta > 0
        ? -d.qty_delta
        : d.qty_delta;

    const { error } = await admin.from('inventory_ledger').insert({
      site_id: siteRes.data.id,
      product_id: prodRes.data.id,
      movement_type: d.movement_type,
      qty_delta: signedDelta,
      created_by: user.id,
    });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
