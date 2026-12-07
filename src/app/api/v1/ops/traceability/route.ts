import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

const BatchSchema = z.object({
  batch_code: z.string().min(4),
  product_name: z.string().min(3),
  county_name: z.string().min(2),
  outgrower_group_label: z.string().min(3),
  harvested_from: z.string().min(8),
  harvested_to: z.string().min(8),
  avg_leaf_brix: z.number().min(0).max(40),
  ph: z.number().min(3).max(10),
  nitrogen_ppm: z.number().min(0),
  phosphorus_ppm: z.number().min(0),
  potassium_ppm: z.number().min(0),
  ec_ms_cm: z.number().min(0),
  moisture_pct: z.number().min(0).max(100),
  organic_matter_pct: z.number().min(0).max(100),
  regenerative_practices: z.array(z.string()).min(1),
});

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ batches: [] });
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from('traceability_batches')
      .select(
        'id, batch_code, product_name, outgrower_group_label, avg_leaf_brix, brix_verified, soil_summary_snapshot, regenerative_practices, harvested_from, harvested_to, counties(name)'
      )
      .order('harvested_to', { ascending: false })
      .limit(30);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ batches: data || [] });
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
    const parsed = BatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please complete all batch fields.' }, { status: 400 });
    }

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ ok: true, batch_code: parsed.data.batch_code });
    }

    const admin = createAdminClient();
    const d = parsed.data;
    const { data: county } = await admin
      .from('counties')
      .select('id')
      .eq('name', d.county_name)
      .maybeSingle();

    const { error } = await admin.from('traceability_batches').insert({
      batch_code: d.batch_code.toUpperCase(),
      product_name: d.product_name,
      source_county_id: county?.id ?? null,
      outgrower_group_label: d.outgrower_group_label,
      soil_summary_snapshot: {
        ph: d.ph,
        nitrogen_ppm: d.nitrogen_ppm,
        phosphorus_ppm: d.phosphorus_ppm,
        potassium_ppm: d.potassium_ppm,
        ec_ms_cm: d.ec_ms_cm,
        moisture_pct: d.moisture_pct,
        organic_matter_pct: d.organic_matter_pct,
        tested_at: d.harvested_to,
      },
      avg_leaf_brix: d.avg_leaf_brix,
      brix_verified: d.avg_leaf_brix >= 10,
      regenerative_practices: d.regenerative_practices,
      harvested_from: d.harvested_from,
      harvested_to: d.harvested_to,
      is_public: true,
    });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, batch_code: d.batch_code.toUpperCase() });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
