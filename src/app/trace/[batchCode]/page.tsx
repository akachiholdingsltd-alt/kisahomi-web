import Link from 'next/link';
import { createServerSupabaseClient, isServerSupabaseConfigured } from '@/lib/supabase/server';
import { type TracePassport } from '@/lib/fallback-data';
import { proxiedImage } from '@/lib/shop-media';
import { ShieldCheck, Sprout, MapPin, Calendar, FlaskConical, Leaf, ArrowLeft } from 'lucide-react';

interface CropTracePassport extends TracePassport {
  crop_group: string;
  image_url: string;
  image_alt: string;
}

const KISAHOMI_CROP_PASSPORTS: CropTracePassport[] = [
  {
    batch_code: 'KSH-2026-HIB-001',
    crop_group: 'Botanicals & Herbs',
    product_name: 'Roselle Hibiscus (Hibiscus sabdariffa)',
    image_url: '/seedlings/hibiscus.webp',
    image_alt: 'Organic Roselle Hibiscus grown in KISAHOMI Farm Sites',
    county_name: 'Siaya & Migori',
    outgrower_group_label: 'KISAHOMI Farm Sites Network',
    harvested_from: '2026-08-12',
    harvested_to: '2026-09-18',
    soil_test_readings: {
      tested_at: '2026-08-05',
      ph: 6.4,
      organic_matter_pct: 4.8,
      moisture_pct: 31.2,
      nitrogen_ppm: 68,
      phosphorus_ppm: 42,
      potassium_ppm: 195,
      ec_ms_cm: 0.72,
    },
    avg_leaf_brix: 14.2,
    brix_verified: true,
    regenerative_practices: [
      'Vermicompost & red-worm castings enrichment',
      'Zero synthetic pesticides — neem & botanical IPM',
      'Syntropic mulch & water-retention contours',
    ],
  },
  {
    batch_code: 'KSH-2026-MOR-001',
    crop_group: 'Superfoods & Trees',
    product_name: 'Moringa (Moringa oleifera)',
    image_url: '/seedlings/moringa.webp',
    image_alt: 'Organic Moringa grown in KISAHOMI Farm Sites',
    county_name: 'Siaya & Migori',
    outgrower_group_label: 'KISAHOMI Farm Sites Network',
    harvested_from: '2026-08-20',
    harvested_to: '2026-09-25',
    soil_test_readings: {
      tested_at: '2026-08-14',
      ph: 6.6,
      organic_matter_pct: 5.1,
      moisture_pct: 28.5,
      nitrogen_ppm: 74,
      phosphorus_ppm: 46,
      potassium_ppm: 210,
      ec_ms_cm: 0.78,
    },
    avg_leaf_brix: 16.4,
    brix_verified: true,
    regenerative_practices: [
      'Biochar & composted farmyard manure base',
      'Shade-dried post-harvest for full chlorophyll retention',
      'Pollinator-friendly agroforestry boundary alleys',
    ],
  },
  {
    batch_code: 'KSH-2026-KND-001',
    crop_group: 'Indigenous Vegetables',
    product_name: 'Kunde — Cowpea Leaves (Vigna unguiculata)',
    image_url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Lobia.jpg/500px-Lobia.jpg',
    image_alt: 'Kunde cowpea leafy vegetable',
    county_name: 'Siaya & Migori',
    outgrower_group_label: 'KISAHOMI Farm Sites Network',
    harvested_from: '2026-09-01',
    harvested_to: '2026-09-30',
    soil_test_readings: {
      tested_at: '2026-08-25',
      ph: 6.3,
      organic_matter_pct: 4.6,
      moisture_pct: 33.0,
      nitrogen_ppm: 82,
      phosphorus_ppm: 39,
      potassium_ppm: 184,
      ec_ms_cm: 0.69,
    },
    avg_leaf_brix: 13.1,
    brix_verified: true,
    regenerative_practices: [
      'Natural legume nitrogen fixation in living beds',
      'Foliar organic liquid booster application',
      'Zero synthetic chemical residues',
    ],
  },
  {
    batch_code: 'KSH-2026-APT-001',
    crop_group: 'Indigenous Vegetables',
    product_name: 'Apoth — Jute Mallow (Corchorus olitorius)',
    image_url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a0/Corchorus_olitorius_%282%29.JPG/500px-Corchorus_olitorius_%282%29.JPG',
    image_alt: 'Apoth jute mallow leafy vegetable',
    county_name: 'Siaya & Migori',
    outgrower_group_label: 'KISAHOMI Farm Sites Network',
    harvested_from: '2026-09-02',
    harvested_to: '2026-09-29',
    soil_test_readings: {
      tested_at: '2026-08-26',
      ph: 6.5,
      organic_matter_pct: 5.0,
      moisture_pct: 34.4,
      nitrogen_ppm: 76,
      phosphorus_ppm: 44,
      potassium_ppm: 198,
      ec_ms_cm: 0.74,
    },
    avg_leaf_brix: 12.8,
    brix_verified: true,
    regenerative_practices: [
      'High-humus raised organic beds',
      'Morning harvest for peak mineral & mucilage freshness',
      'Clean rainwater & drip irrigation',
    ],
  },
  {
    batch_code: 'KSH-2026-MRD-001',
    crop_group: 'Indigenous Vegetables',
    product_name: 'Mrenda (Traditional Leafy Green)',
    image_url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/45/Proud_beneficiary_showing_us_his_leafy_green_vegetables_%287608725064%29.jpg/960px-Proud_beneficiary_showing_us_his_leafy_green_vegetables_%287608725064%29.jpg',
    image_alt: 'Fresh indigenous Mrenda leafy greens',
    county_name: 'Siaya & Migori',
    outgrower_group_label: 'KISAHOMI Farm Sites Network',
    harvested_from: '2026-09-03',
    harvested_to: '2026-09-28',
    soil_test_readings: {
      tested_at: '2026-08-26',
      ph: 6.4,
      organic_matter_pct: 4.9,
      moisture_pct: 33.8,
      nitrogen_ppm: 72,
      phosphorus_ppm: 41,
      potassium_ppm: 192,
      ec_ms_cm: 0.71,
    },
    avg_leaf_brix: 12.5,
    brix_verified: true,
    regenerative_practices: [
      'Compost-tea root drenching',
      'Intercropped with aromatic pest-repelling herbs',
      'Zero synthetic fertilisers or sprays',
    ],
  },
  {
    batch_code: 'KSH-2026-OSG-001',
    crop_group: 'Indigenous Vegetables',
    product_name: 'Osuga — African Nightshade (Solanum scabrum)',
    image_url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5f/Solanum_scabrum_Psianka_2018-09-02_01.jpg/500px-Solanum_scabrum_Psianka_2018-09-02_01.jpg',
    image_alt: 'Osuga African nightshade leafy vegetable',
    county_name: 'Siaya & Migori',
    outgrower_group_label: 'KISAHOMI Farm Sites Network',
    harvested_from: '2026-09-01',
    harvested_to: '2026-09-29',
    soil_test_readings: {
      tested_at: '2026-08-24',
      ph: 6.3,
      organic_matter_pct: 5.2,
      moisture_pct: 35.1,
      nitrogen_ppm: 80,
      phosphorus_ppm: 48,
      potassium_ppm: 205,
      ec_ms_cm: 0.76,
    },
    avg_leaf_brix: 13.6,
    brix_verified: true,
    regenerative_practices: [
      'Rich vermicompost & wood-ash trace mineral blend',
      'Neem botanical leaf protection only',
      'Continuous multi-cut regenerative harvesting',
    ],
  },
  {
    batch_code: 'KSH-2026-AKY-001',
    crop_group: 'Indigenous Vegetables',
    product_name: 'Akeyo — African Spider Plant (Cleome gynandra)',
    image_url: '/crops/akeyo.webp',
    image_alt: 'Akeyo African spider plant growing in rich organic soil',
    county_name: 'Siaya & Migori',
    outgrower_group_label: 'KISAHOMI Farm Sites Network',
    harvested_from: '2026-09-04',
    harvested_to: '2026-09-30',
    soil_test_readings: {
      tested_at: '2026-08-27',
      ph: 6.5,
      organic_matter_pct: 5.3,
      moisture_pct: 32.6,
      nitrogen_ppm: 78,
      phosphorus_ppm: 45,
      potassium_ppm: 201,
      ec_ms_cm: 0.75,
    },
    avg_leaf_brix: 14.0,
    brix_verified: true,
    regenerative_practices: [
      'Deep organic compost & biochar bed preparation',
      'High-iron & beta-carotene living soil management',
      'Zero synthetic chemicals',
    ],
  },
  {
    batch_code: 'KSH-2026-LEM-001',
    crop_group: 'Botanicals & Herbs',
    product_name: 'Lemon Grass (Cymbopogon citratus)',
    image_url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7e/Gardenology.org-IMG_2892_rbgs11jan.jpg/500px-Gardenology.org-IMG_2892_rbgs11jan.jpg',
    image_alt: 'Organic Lemon Grass stalks',
    county_name: 'Siaya & Migori',
    outgrower_group_label: 'KISAHOMI Farm Sites Network',
    harvested_from: '2026-08-18',
    harvested_to: '2026-09-22',
    soil_test_readings: {
      tested_at: '2026-08-10',
      ph: 6.2,
      organic_matter_pct: 4.4,
      moisture_pct: 29.0,
      nitrogen_ppm: 64,
      phosphorus_ppm: 38,
      potassium_ppm: 188,
      ec_ms_cm: 0.68,
    },
    avg_leaf_brix: 11.9,
    brix_verified: true,
    regenerative_practices: [
      'Contour erosion-control planting strips',
      'High essential-oil citral retention via solar drying',
      'Organic mulch & zero synthetic herbicides',
    ],
  },
  {
    batch_code: 'KSH-2026-NEM-001',
    crop_group: 'Botanicals & Bio-Inputs',
    product_name: 'Neem — Mwarubaini (Azadirachta indica)',
    image_url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/Leaves_Azadirachta_indica_Heritage_tree_Philippines.jpg/960px-Leaves_Azadirachta_indica_Heritage_tree_Philippines.jpg',
    image_alt: 'Organic Neem Azadirachta indica leaves',
    county_name: 'Siaya & Migori',
    outgrower_group_label: 'KISAHOMI Farm Sites Network',
    harvested_from: '2026-08-15',
    harvested_to: '2026-09-26',
    soil_test_readings: {
      tested_at: '2026-08-08',
      ph: 6.7,
      organic_matter_pct: 4.7,
      moisture_pct: 26.8,
      nitrogen_ppm: 66,
      phosphorus_ppm: 40,
      potassium_ppm: 215,
      ec_ms_cm: 0.73,
    },
    avg_leaf_brix: 15.2,
    brix_verified: true,
    regenerative_practices: [
      'Deep-rooted agroforestry windbreaks & shade canopy',
      'Cold-pressed botanical extraction for natural IPM',
      '100% chemical-free perennial stewardship',
    ],
  },
];

async function loadPassport(batchCode: string): Promise<CropTracePassport | null> {
  const code = batchCode.toUpperCase();
  const localMatch = KISAHOMI_CROP_PASSPORTS.find((c) => c.batch_code === code);

  if (isServerSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data } = await supabase
        .from('public_trace_passports')
        .select('*')
        .eq('batch_code', code)
        .maybeSingle();

      if (data) {
        const dbRow = data as unknown as TracePassport;
        return {
          ...dbRow,
          outgrower_group_label: 'KISAHOMI Farm Sites Network',
          crop_group: localMatch?.crop_group || 'Verified KISAHOMI Harvest',
          image_url: localMatch?.image_url || '/seedlings/hibiscus.webp',
          image_alt: localMatch?.image_alt || dbRow.product_name,
        };
      }
    } catch {
      // Fallback to verified crop registry below
    }
  }

  return localMatch || null;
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
            View Roselle Hibiscus Passport
          </Link>
          <Link href="/" className="kisahomi-btn-secondary">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const soil = passport.soil_test_readings;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-kisahomi-muted hover:text-kisahomi-forest"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Home
      </Link>

      {/* Passport Hero with Realistic Crop Photo */}
      <div className="mt-4 overflow-hidden rounded-3xl border border-kisahomi-forest/15 bg-kisahomi-forest text-kisahomi-cream shadow-lg">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="p-6 sm:p-10 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-kisahomi-gold/20 px-3 py-1 text-xs font-bold text-kisahomi-gold">
                <ShieldCheck className="h-4 w-4" />
                Verified Scan-to-Soil Passport
              </span>
              <span className="rounded-lg bg-white/10 px-3 py-1 font-mono text-xs font-semibold">
                Batch: {passport.batch_code}
              </span>
            </div>

            <p className="mt-4 text-xs font-bold uppercase tracking-widest text-kisahomi-gold">
              {passport.crop_group}
            </p>
            <h1 className="mt-1 font-serif text-3xl font-bold sm:text-4xl">
              {passport.product_name}
            </h1>

            <div className="mt-5 flex flex-wrap gap-5 text-sm text-kisahomi-cream/85">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-kisahomi-gold" />
                {passport.county_name} &mdash; {passport.outgrower_group_label}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-kisahomi-gold" />
                Harvest Window: {passport.harvested_from} to {passport.harvested_to}
              </span>
            </div>
          </div>

          <div className="h-full p-4 lg:col-span-5 lg:p-6">
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/10 shadow-inner">
              <img loading="lazy" decoding="async"
                src={proxiedImage(passport.image_url)}
                alt={passport.image_alt}
                className="aspect-video w-full object-cover"
              />
            </div>
          </div>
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

        {/* Leaf Brix & Regenerative Practices */}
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

      {/* All 9 KISAHOMI Verified Crop Passports Gallery */}
      <section className="mt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
              Complete KISAHOMI Crop Traceability Index
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
              Soil &amp; Leaf Brix Readings Across All 9 Crops We Grow
            </h2>
            <p className="mt-1 text-sm text-kisahomi-muted">
              Select any crop below to inspect its complete living-soil NPK, pH, organic matter,
              and Leaf Brix passport.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {KISAHOMI_CROP_PASSPORTS.map((crop) => {
            const isCurrent = crop.batch_code === passport.batch_code;
            return (
              <Link
                key={crop.batch_code}
                href={`/trace/${crop.batch_code}`}
                className={`kisahomi-card group flex flex-col overflow-hidden transition ${
                  isCurrent ? 'ring-2 ring-kisahomi-gold' : 'hover:-translate-y-0.5'
                }`}
              >
                <div className="relative aspect-video w-full overflow-hidden bg-kisahomi-sand">
                  <img loading="lazy" decoding="async"
                    src={proxiedImage(crop.image_url)}
                    alt={crop.image_alt}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-kisahomi-forest/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-kisahomi-gold">
                    {crop.crop_group}
                  </span>
                  {isCurrent && (
                    <span className="absolute right-3 top-3 rounded-full bg-kisahomi-gold px-2.5 py-0.5 text-[10px] font-bold uppercase text-kisahomi-ink">
                      Viewing
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="font-mono text-[11px] font-semibold text-kisahomi-leaf">
                      {crop.batch_code}
                    </p>
                    <h3 className="mt-1 font-serif text-lg font-bold text-kisahomi-forest">
                      {crop.product_name}
                    </h3>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-kisahomi-cream p-3 text-center">
                    <div>
                      <p className="text-[10px] uppercase text-kisahomi-muted">Soil pH</p>
                      <p className="font-serif text-sm font-bold text-kisahomi-forest">
                        {crop.soil_test_readings.ph}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-kisahomi-muted">Org. Matter</p>
                      <p className="font-serif text-sm font-bold text-kisahomi-forest">
                        {crop.soil_test_readings.organic_matter_pct}%
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-kisahomi-muted">Leaf Brix</p>
                      <p className="font-serif text-sm font-bold text-kisahomi-leaf">
                        {crop.avg_leaf_brix.toFixed(1)}&deg;Bx
                      </p>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
