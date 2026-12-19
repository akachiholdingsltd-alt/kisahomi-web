import Link from 'next/link';
import { createServerSupabaseClient, isServerSupabaseConfigured } from '@/lib/supabase/server';
import { FALLBACK_ACADEMY_RESOURCES, type AcademyResource } from '@/lib/fallback-data';
import { School, Compass, Globe } from 'lucide-react';
import AcademyResourceGrid from '@/components/AcademyResourceGrid';

export const metadata = {
  title: 'KISAHOMI Academy — Open-Access Regenerative Library & 3D Nyanza Atlas',
  description:
    'Free agroforestry manuals, syntropic farming guides, soil health papers, videos, the Buzzing Safari school farming program, and the interactive 3D/2D Luoland Heritage Codex Atlas.',
};

const BROKEN_LEGACY_SLUGS = new Set(['life-in-syntropy-youtube', 'life-in-syntropy-film']);

async function loadResources(): Promise<AcademyResource[]> {
  if (!isServerSupabaseConfigured()) return FALLBACK_ACADEMY_RESOURCES;
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('academy_resources')
      .select('slug, resource_type, topic, title, author_org, summary, external_url')
      .order('resource_type', { ascending: true });
    if (error || !data || data.length === 0) return FALLBACK_ACADEMY_RESOURCES;

    // Merge live DB rows with verified fallback resources, filtering out obsolete broken video links
    const bySlug = new Map<string, AcademyResource>();
    for (const item of FALLBACK_ACADEMY_RESOURCES) {
      bySlug.set(item.slug, item);
    }
    for (const row of data as AcademyResource[]) {
      if (BROKEN_LEGACY_SLUGS.has(row.slug)) continue;
      bySlug.set(row.slug, row);
    }
    return Array.from(bySlug.values());
  } catch {
    return FALLBACK_ACADEMY_RESOURCES;
  }
}

const BUZZING_MODULES = [
  '1. Sustainable Vegetable Production & Indigenous Greens',
  '2. Apiculture, Pollination Ecology & Safe Hive Stewardship',
  '3. Living Soils, Composting & Biochar Making',
  '4. Water Harvesting & Syntropic School Food Forests',
  '5. Youth Agribusiness, Harvest Record-Keeping & Nutrition',
];

export default async function AcademyPage() {
  const resources = await loadResources();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          KISAHOMI Academy
        </p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-kisahomi-forest">
          Open-Access Regenerative Knowledge, School Farming &amp; Ecological Heritage
        </h1>
        <p className="mt-3 text-base text-kisahomi-muted">
          Explore curated field manuals, peer-reviewed soil research, syntropic farming videos,
          our institutional school farming curriculum, and Western Kenya&apos;s living biodiversity
          in realistic 3D &amp; 2D satellite terrain.
        </p>
      </div>

      {/* Interactive 3D/2D Luoland Heritage Codex Atlas Feature */}
      <section className="mt-10 rounded-3xl border border-kisahomi-forest/15 bg-gradient-to-br from-[#0e3125] via-kisahomi-forest to-[#1d543e] p-6 text-kisahomi-cream shadow-lg sm:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-kisahomi-gold/20 px-3 py-1 text-xs font-bold text-kisahomi-gold">
              <Globe className="h-3.5 w-3.5" />
              Interactive 3D &amp; 2D Satellite Atlas
            </span>
            <h2 className="mt-3 font-serif text-3xl font-bold">
              Nyanza Biodiversity Codex — 708 Photo-Verified Species
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-kisahomi-cream/85">
              Fly across real satellite terrain of Siaya, Kisumu, Homa Bay, Migori, and Lake
              Victoria. Search 357 Flora, 266 Birds, 48 Mammals, 13 Fish, 13 Snakes, and 11
              Reptiles by English common name, known nicknames, scientific taxonomy, habitat, and agronomic use.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/academy/atlas"
                className="inline-flex items-center gap-2 rounded-xl bg-kisahomi-gold px-6 py-3 text-sm font-bold text-kisahomi-ink transition hover:bg-[#d8aa3e]"
              >
                <Compass className="h-4 w-4" />
                Launch 3D &amp; 2D Satellite Atlas
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center lg:col-span-5">
            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-xs">
              <p className="font-serif text-2xl font-bold text-kisahomi-gold">357</p>
              <p className="text-xs text-kisahomi-cream/80">Flora</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-xs">
              <p className="font-serif text-2xl font-bold text-kisahomi-gold">266</p>
              <p className="text-xs text-kisahomi-cream/80">Birds</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-xs">
              <p className="font-serif text-2xl font-bold text-kisahomi-gold">85</p>
              <p className="text-xs text-kisahomi-cream/80">Mammals, Fish &amp; Reptiles</p>
            </div>
          </div>
        </div>
      </section>

      {/* MIZIZI YA KENYA — National 3D Ethnobotanical Atlas */}
      <section className="mt-8 overflow-hidden rounded-3xl border border-kisahomi-forest/20 bg-gradient-to-br from-[#0e2a1f] via-[#133f2f] to-[#1f513b] text-kisahomi-cream shadow-lg">
        <div className="flex h-1.5 w-full">
          <span className="w-1/4 bg-[#111111]" />
          <span className="w-1/4 bg-[#b91c1c]" />
          <span className="w-1/4 bg-[#15803d]" />
          <span className="w-1/4 bg-[#eab308]" />
        </div>
        <div className="grid items-center gap-6 p-6 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-kisahomi-gold/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-kisahomi-gold">
              One Land &bull; Many Tongues &bull; Shared Roots
            </span>
            <h2 className="mt-3 font-serif text-3xl font-bold sm:text-4xl">
              MIZIZI YA KENYA &mdash; Visual Library of Kenyan Trees &amp; Shrubs
            </h2>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-kisahomi-cream/85">
              Uniting 42 Kenyan communities through our shared indigenous trees and shrubs. Search any local plant name across Swahili, Kikuyu,
              Luo, Luhya, Kamba, Maasai, Kalenjin, Meru, Giriama, Boran, Samburu, Turkana, Somali
              &amp; more, and explore traditional uses alongside commercial value potential.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/academy/mizizi"
                className="inline-flex items-center gap-2 rounded-xl bg-kisahomi-gold px-5 py-2.5 text-sm font-bold text-kisahomi-ink hover:bg-[#d8aa3e]"
              >
                Explore Mizizi ya Kenya Library
              </Link>
              <Link
                href="/academy/mizizi?view=list"
                className="inline-flex items-center gap-2 rounded-xl border border-kisahomi-cream/35 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
              >
                Open Full Tree &amp; Shrub List
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center lg:col-span-4">
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="font-serif text-2xl font-bold text-kisahomi-gold">36</p>
              <p className="text-xs text-kisahomi-cream/80">Iconic Trees &amp; Shrubs</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="font-serif text-2xl font-bold text-kisahomi-gold">42</p>
              <p className="text-xs text-kisahomi-cream/80">Kenyan Languages</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="font-serif text-2xl font-bold text-kisahomi-gold">6</p>
              <p className="text-xs text-kisahomi-cream/80">Knowledge Pillars</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="font-serif text-2xl font-bold text-kisahomi-gold">100%</p>
              <p className="text-xs text-kisahomi-cream/80">Uses &amp; Value Potential</p>
            </div>
          </div>
        </div>
      </section>

      {/* Branded Buzzing Safari Feature */}
      <section className="mt-10 overflow-hidden rounded-3xl border border-kisahomi-gold/40 bg-gradient-to-br from-[#133f2f] via-[#1c543c] to-[#2e6b44] p-6 text-kisahomi-cream shadow-lg sm:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-white p-2.5 shadow-md">
                <img
                  loading="lazy"
                  decoding="async"
                  src="/brand/buzzing-safari-logo.webp"
                  alt="Buzzing Safari — Africa's Tiny Wonders"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-kisahomi-gold/40 bg-kisahomi-gold/15 px-3 py-1 text-xs font-bold text-kisahomi-gold">
                  <School className="h-3.5 w-3.5" />
                  Institutional School Farming Program
                </span>
                <h2 className="mt-2 font-serif text-3xl font-bold text-white">
                  Buzzing Safari &mdash; Africa&apos;s Tiny Wonders
                </h2>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-kisahomi-cream/90">
              Anchored on our Siaya County flagship partner school plot and built to scale across
              Siaya, Kisumu, Homa Bay, and Migori Counties, Buzzing Safari transforms school
              compounds into living regenerative classrooms—uniting pollinator ecology, indigenous
              vegetables, living soils, and student nutrition.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/buzzing-safari"
                className="inline-flex items-center gap-2 rounded-xl bg-kisahomi-gold px-5 py-2.5 text-sm font-bold text-kisahomi-ink transition hover:bg-[#d8aa3e]"
              >
                Explore Buzzing Safari Program
              </Link>
              <Link
                href="/buzzing-safari#sponsor"
                className="inline-flex items-center gap-2 rounded-xl border border-kisahomi-cream/35 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                Partner or Sponsor a Cohort
              </Link>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-xs lg:col-span-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
              Five Core Curriculum Modules
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-kisahomi-ink">
              {BUZZING_MODULES.map((m) => (
                <li key={m} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-kisahomi-leaf" />
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Open-Access Resource Library */}
      <section className="mt-14">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
              Free Knowledge Hub
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
              Open-Access Field Manuals, Research &amp; Videos
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-kisahomi-muted">
              Verified free manuals, peer-reviewed soil studies, and practical Kenyan &amp; East African
              agronomy videos. Videos play right inside KISAHOMI, and all books &amp; research manuals open
              in a new tab so you never lose your place.
            </p>
          </div>
          <div className="overflow-hidden rounded-3xl border border-kisahomi-forest/15 bg-kisahomi-sand/40 shadow-md lg:col-span-7">
            <img
              loading="lazy"
              decoding="async"
              src="/sections/academy-library.webp"
              alt="Farmers and students studying open-access field manuals and agricultural training videos"
              className="aspect-video w-full object-contain"
            />
          </div>
        </div>

        <AcademyResourceGrid resources={resources} />
      </section>
    </div>
  );
}
