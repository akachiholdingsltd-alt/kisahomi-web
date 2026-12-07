import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

const RunSchema = z.object({
  site_code: z.string().min(2),
  batch_code: z.string().min(3),
  input_crop: z.string().min(2),
  output_product_name: z.string().min(2),
  input_kg: z.number().positive(),
  output_kg: z.number().min(0),
});

const PatchRunSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['in_progress', 'completed', 'qa_hold']),
  output_kg: z.number().min(0).optional(),
});

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ runs: [] });

    const admin = createAdminClient();
    const { data, error } = await admin
      .from('processing_runs')
      .select('*, sites(code, name)')
      .order('processed_at', { ascending: false })
      .limit(50);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ runs: data || [] });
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
    const parsed = RunSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid processing run fields.' }, { status: 400 });
    }

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const d = parsed.data;

    const { data: site } = await admin.from('sites').select('id').eq('code', d.site_code).single();
    if (!site) return NextResponse.json({ error: 'Processing hub not found.' }, { status: 404 });

    const { error } = await admin.from('processing_runs').insert({
      site_id: site.id,
      batch_code: d.batch_code.toUpperCase(),
      input_crop: d.input_crop,
      output_product_name: d.output_product_name,
      input_kg: d.input_kg,
      output_kg: d.output_kg,
      status: d.output_kg > 0 ? 'completed' : 'in_progress',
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

export async function PATCH(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = PatchRunSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid run update.' }, { status: 400 });
    }

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const updateObj: Record<string, string | number> = { status: parsed.data.status };
    if (parsed.data.output_kg !== undefined) updateObj.output_kg = parsed.data.output_kg;

    const { error } = await admin
      .from('processing_runs')
      .update(updateObj)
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
