import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient, isAdminSupabaseConfigured } from '@/lib/supabase/admin';

const SoilTestSchema = z.object({
  kind: z.literal('soil_brix'),
  site_code: z.string().min(2),
  crop: z.string().min(2),
  soil_ph: z.number().min(3).max(10),
  nitrogen_ppm: z.number().min(0),
  phosphorus_ppm: z.number().min(0),
  potassium_ppm: z.number().min(0),
  ec_ms_cm: z.number().min(0),
  moisture_pct: z.number().min(0).max(100),
  organic_matter_pct: z.number().min(0).max(100),
  leaf_brix: z.number().min(0).max(40),
  brix_line_quality: z.string().min(2),
  tested_at: z.string().min(8),
});

const FieldRecordSchema = z.object({
  kind: z.literal('field_record'),
  site_code: z.string().min(2),
  entity_type: z.enum([
    'site-updates',
    'field-visits',
    'activities',
    'tasks',
    'issues',
    'production',
    'nursery',
    'harvests',
  ]),
  title: z.string().min(2),
  weight_kg: z.number().min(0).optional(),
  notes: z.string().optional(),
});

const BuzzingSchema = z.object({
  kind: z.literal('buzzing_safari'),
  site_code: z.string().min(2),
  current_phase: z.number().int().min(1).max(3),
  student_count: z.number().int().min(0),
  completed_modules: z.array(z.string()),
  harvest_revenue_kes: z.number().min(0),
  mentor_name: z.string().min(2),
});

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ soilTests: [], fieldRecords: [], cohorts: [] });
    }

    const admin = createAdminClient();
    const [soilRes, fieldRes, cohortRes] = await Promise.all([
      admin
        .from('soil_brix_tests')
        .select('id, crop, soil_ph, soil_metrics, leaf_brix, brix_line_quality, tested_at, sites(code, name)')
        .order('tested_at', { ascending: false })
        .limit(25),
      admin
        .from('field_records')
        .select('id, entity_type, title, status, payload, recorded_at, sites(code, name)')
        .order('recorded_at', { ascending: false })
        .limit(25),
      admin
        .from('buzzing_safari_cohorts')
        .select('id, cohort_year, current_phase, student_count, completed_modules, harvest_revenue_kes, mentor_name, sites(code, name)')
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    return NextResponse.json({
      soilTests: soilRes.data || [],
      fieldRecords: fieldRes.data || [],
      cohorts: cohortRes.data || [],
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

    if (!isAdminSupabaseConfigured()) {
      return NextResponse.json({ ok: true });
    }

    const admin = createAdminClient();

    if (body.kind === 'soil_brix') {
      const parsed = SoilTestSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid soil test values.' }, { status: 400 });
      }
      const d = parsed.data;
      const { data: site } = await admin.from('sites').select('id').eq('code', d.site_code).maybeSingle();

      const { error } = await admin.from('soil_brix_tests').insert({
        site_id: site?.id ?? null,
        crop: d.crop,
        soil_ph: d.soil_ph,
        soil_metrics: {
          nitrogen_ppm: d.nitrogen_ppm,
          phosphorus_ppm: d.phosphorus_ppm,
          potassium_ppm: d.potassium_ppm,
          ec_ms_cm: d.ec_ms_cm,
          moisture_pct: d.moisture_pct,
          organic_matter_pct: d.organic_matter_pct,
        },
        leaf_brix: d.leaf_brix,
        brix_line_quality: d.brix_line_quality,
        tested_at: d.tested_at,
        verified_by: user.id,
      });

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    if (body.kind === 'field_record') {
      const parsed = FieldRecordSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid field record values.' }, { status: 400 });
      }
      const d = parsed.data;
      const { data: site } = await admin.from('sites').select('id').eq('code', d.site_code).single();
      if (!site) return NextResponse.json({ error: 'Site not found.' }, { status: 404 });

      const { error } = await admin.from('field_records').insert({
        entity_type: d.entity_type,
        site_id: site.id,
        title: d.title,
        status: 'submitted',
        payload: {
          weight_kg: d.weight_kg ?? null,
          notes: d.notes ?? '',
        },
        created_by: user.id,
      });

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    if (body.kind === 'buzzing_safari') {
      const parsed = BuzzingSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid Buzzing Safari data.' }, { status: 400 });
      }
      const d = parsed.data;
      const { data: site } = await admin
        .from('sites')
        .select('id, county_id')
        .eq('code', d.site_code)
        .single();
      if (!site) return NextResponse.json({ error: 'School site not found.' }, { status: 404 });

      const { data: existing } = await admin
        .from('buzzing_safari_cohorts')
        .select('id')
        .eq('site_id', site.id)
        .eq('cohort_year', 2026)
        .maybeSingle();

      if (existing) {
        const { error } = await admin
          .from('buzzing_safari_cohorts')
          .update({
            current_phase: d.current_phase,
            student_count: d.student_count,
            completed_modules: d.completed_modules,
            harvest_revenue_kes: d.harvest_revenue_kes,
            mentor_name: d.mentor_name,
          })
          .eq('id', existing.id);
        if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      } else {
        const { error } = await admin.from('buzzing_safari_cohorts').insert({
          site_id: site.id,
          county_id: site.county_id,
          cohort_year: 2026,
          current_phase: d.current_phase,
          student_count: d.student_count,
          completed_modules: d.completed_modules,
          harvest_revenue_kes: d.harvest_revenue_kes,
          mentor_name: d.mentor_name,
        });
        if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Unsupported submission type.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
