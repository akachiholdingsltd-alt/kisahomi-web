import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

const LivestockSchema = z.object({
  site_code: z.string().min(2),
  tag_code: z.string().min(2),
  species: z.string().min(2),
  breed: z.string().optional(),
  status: z.enum(['active', 'breeding', 'quarantine', 'sold', 'retired']),
  notes: z.string().optional(),
});

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ animals: [] });
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('livestock_animals')
      .select('*, sites(code, name)')
      .order('tag_code', { ascending: true })
      .limit(100);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ animals: data || [] });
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
    const parsed = LivestockSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid livestock/circular unit fields.' }, { status: 400 });
    }

    if (!isAdminSupabaseConfigured()) return NextResponse.json({ ok: true });
    const admin = createAdminClient();
    const d = parsed.data;
    const { data: site } = await admin.from('sites').select('id').eq('code', d.site_code).single();
    if (!site) return NextResponse.json({ error: 'Site not found.' }, { status: 404 });

    const { error } = await admin.from('livestock_animals').insert({
      site_id: site.id,
      tag_code: d.tag_code.toUpperCase(),
      species: d.species,
      breed: d.breed || null,
      status: d.status,
      metadata: { notes: d.notes || '' },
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
