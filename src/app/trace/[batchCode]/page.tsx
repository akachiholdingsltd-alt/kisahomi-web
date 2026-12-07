import Link from 'next/link';
import { createServerSupabaseClient, isServerSupabaseConfigured } from '@/lib/supabase/server';
import { FALLBACK_TRACE_BATCH, type TracePassport } from '@/lib/fallback-data';
import { ShieldCheck, Sprout, MapPin, Calendar, FlaskConical, Leaf, ArrowLeft } from 'lucide-react';

async function loadPassport(batchCode: string): Promise<TracePassport | null> {
  if (isServerSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data } = await supabase
        .from('public_trace_passports')
        .select('*')
        .eq('batch_code', batchCode)
        .maybeSingle();

      if (data) {
        return data as unknown as TracePassport;
      }
    } catch {
      // Fall through to sample check
    }
  }

  if (batchCode.toUpperCase() === FALLBACK_TRACE_BATCH.batch_code) {
    return FALLBACK_TRACE_BATCH;
  }
  return null;
}

export default async function TraceBatchPage({
  params,
}: {
  params: Promise<{ batchCode: string }>;
}) {
  const { batchCode } = await params;
  const passport = await loadPassport(batchCode);

  if (!passport) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-kisahomi-muted" />
        <h1 className="mt-4 font-serif text-3xl font-bold text-kisahomi-forest">
          Batch Not Found
        </h1>
        <p className="mt-2 text-sm text-kisahomi-muted">
          We could not find a public traceability passport for code{' '}
          <span className="font-mono font-semibold text-kisahomi-ink">{batchCode}</span>.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/trace/KSH-2026-HIB-001" className="kisahomi-btn-primary">
            View Sample Batch (KSH-2026-HIB-001)
          </Link>
          <Link href="/shop" className="kisahomi-btn-secondary">
            Return to Shop
          </Link>
        </div>
      </div>
    );
  }

  const soil = passport.soil_test_readings;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/shop"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-kisahomi-muted hover:text-kisahomi-forest"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Shop
      </Link>

      {/* Passport Header */}
      <div className="mt-4 rounded-3xl border border-kisahomi-forest/15 bg-kisahomi-forest p-6 text-kisahomi-cream sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-kisahomi-gold/20 px-3 py-1 text-xs font-bold text-kisahomi-gold">
            <ShieldCheck className="h-4 w-4" />
            Verified Scan-to-Soil Passport
          </span>
          <span className="rounded-lg bg-white/10 px-3 py-1 font-mono text-xs font-semibold">
            Batch: {passport.batch_code}
          </span>
        </div>

        <h1 className="mt-4 font-serif text-3xl font-bold sm:text-4xl">{passport.product_name}</h1>

        <div className="mt-5 flex flex-wrap gap-6 text-sm text-kisahomi-cream/85">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-kisahomi-gold" />
            {passport.county_name} County &mdash; {passport.outgrower_group_label}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-kisahomi-gold" />
            Harvest Window: {passport.harvested_from} to {passport.harvested_to}
          </span>
        </div>
      </div>

      {/* Soil Test Readings + Leaf Brix */}
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="kisahomi-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
              <FlaskConical className="h-4 w-4" />
              Verified Soil Test Readings
            </div>
            <span className="text-xs text-kisahomi-muted">Tested: {soil.tested_at}</span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-kisahomi-cream p-4">
              <p className="text-xs text-kisahomi-muted">Soil pH</p>
              <p className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">{soil.ph}</p>
              <p className="text-[11px] text-kisahomi-leaf">Optimal range</p>
            </div>
            <div className="rounded-xl bg-kisahomi-cream p-4">
              <p className="text-xs text-kisahomi-muted">Organic Matter</p>
              <p className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
                {soil.organic_matter_pct}%
              </p>
              <p className="text-[11px] text-kisahomi-leaf">Living soil</p>
            </div>
            <div className="rounded-xl bg-kisahomi-cream p-4">
              <p className="text-xs text-kisahomi-muted">Soil Moisture</p>
              <p className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
                {soil.moisture_pct}%
              </p>
              <p className="text-[11px] text-kisahomi-muted">Field capacity</p>
            </div>
            <div className="rounded-xl bg-kisahomi-cream p-4">
              <p className="text-xs text-kisahomi-muted">Nitrogen (N)</p>
              <p className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
                {soil.nitrogen_ppm} ppm
              </p>
            </div>
            <div className="rounded-xl bg-kisahomi-cream p-4">
              <p className="text-xs text-kisahomi-muted">Phosphorus (P)</p>
              <p className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
                {soil.phosphorus_ppm} ppm
              </p>
            </div>
            <div className="rounded-xl bg-kisahomi-cream p-4">
              <p className="text-xs text-kisahomi-muted">Potassium (K) &amp; EC</p>
              <p className="mt-1 font-serif text-xl font-bold text-kisahomi-forest">
                {soil.potassium_ppm} ppm
              </p>
              <p className="text-[11px] text-kisahomi-muted">EC: {soil.ec_ms_cm} mS/cm</p>
            </div>
          </div>
        </div>

        {/* Leaf Brix & EUDR */}
        <div className="space-y-6">
          <div className="kisahomi-card p-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
              <Leaf className="h-4 w-4" />
              Leaf Brix Nutrient Density
            </div>
            <p className="mt-3 font-serif text-5xl font-bold text-kisahomi-forest">
              {Number(passport.avg_leaf_brix).toFixed(1)}&deg;Bx
            </p>
            <p className="mt-2 text-xs text-kisahomi-muted">
              {passport.brix_verified
                ? 'Verified high-Brix nutrient density recorded prior to harvest.'
                : 'Field Brix reading logged.'}
            </p>
          </div>

          <div className="kisahomi-card p-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-kisahomi-forest">
              <Sprout className="h-4 w-4 text-kisahomi-leaf" />
              Regenerative Practices
            </div>
            <ul className="mt-3 space-y-2 text-sm text-kisahomi-ink">
              {passport.regenerative_practices.map((practice) => (
                <li key={practice} className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-kisahomi-leaf" />
                  <span>{practice}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-kisahomi-forest/10 pt-3 text-xs text-kisahomi-muted">
              Deforestation-free, GPS-polygon verified sourcing under KISAHOMI Four-County
              Traceability standards.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
