import Link from 'next/link';
import { createServerSupabaseClient, isServerSupabaseConfigured } from '@/lib/supabase/server';
import { FALLBACK_ACADEMY_RESOURCES, type AcademyResource } from '@/lib/fallback-data';
import { BookOpen, FileText, PlayCircle, ExternalLink, School, Compass } from 'lucide-react';

export const metadata = {
  title: 'KISAHOMI Academy — Open-Access Regenerative Library & Buzzing Safari',
  description:
    'Free agroforestry manuals, syntropic farming guides, soil health papers, videos, the Buzzing Safari school farming program, and the Luoland Heritage Codex.',
};

async function loadResources(): Promise<AcademyResource[]> {
  if (!isServerSupabaseConfigured()) return FALLBACK_ACADEMY_RESOURCES;
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('academy_resources')
      .select('slug, resource_type, topic, title, author_org, summary, external_url')
      .order('resource_type', { ascending: true });
    if (error || !data || data.length === 0) return FALLBACK_ACADEMY_RESOURCES;
    return data as AcademyResource[];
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
          our institutional school farming curriculum, and Western Kenya&apos;s living biodiversity.
        </p>
      </div>

      {/* Buzzing Safari Feature */}
      <section className="mt-10 rounded-3xl border border-kisahomi-forest/15 bg-gradient-to-br from-kisahomi-forest to-[#1d543e] p-6 text-kisahomi-cream sm:p-10">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-kisahomi-gold/20 px-3 py-1 text-xs font-bold text-kisahomi-gold">
              <School className="h-3.5 w-3.5" />
              Institutional School Farming Program
            </span>
            <h2 className="mt-3 font-serif text-3xl font-bold">
              Buzzing Safari — Yala Township Primary Pilot &amp; Four-County Scale
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-kisahomi-cream/85">
              Anchored on a 0.25-acre demonstration plot at Yala Township Primary School (Gem,
              Siaya County) under Mr. Odinga, Buzzing Safari transforms school compounds into
              living classrooms across three structured phases: Foundation &amp; Soil Setup,
              Pollinator &amp; Crop Integration, and Student-Led Harvest &amp; Nutrition.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/services"
                className="inline-flex items-center gap-2 rounded-xl bg-kisahomi-gold px-5 py-2.5 text-sm font-bold text-kisahomi-ink hover:bg-[#d8aa3e]"
              >
                Enroll a School in Buzzing Safari
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-xl border border-kisahomi-cream/30 px-5 py-2.5 text-sm font-semibold text-kisahomi-cream hover:bg-white/10"
              >
                Partner or Sponsor a Cohort
              </Link>
            </div>
          </div>

          <div className="rounded-2xl bg-white/10 p-5 backdrop-blur-xs lg:col-span-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-gold">
              Five Core Curriculum Modules
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-kisahomi-cream/90">
              {BUZZING_MODULES.map((m) => (
                <li key={m} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-kisahomi-gold" />
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Luoland Heritage Codex Teaser */}
      <section className="mt-10 rounded-3xl border border-kisahomi-forest/15 bg-kisahomi-sand/60 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-kisahomi-lake">
              <Compass className="h-4 w-4" />
              Luoland Heritage Codex
            </div>
            <h2 className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
              1,087 Documented Species of the Lake Victoria Basin
            </h2>
            <p className="mt-2 text-sm text-kisahomi-muted">
              Preserving Dholuo ecological names, traditional uses, and agronomic guides across
              664 Flora, 292 Birds, 70 Mammals, 24 Fish, 22 Snakes, and 15 Reptiles — connecting
              indigenous biodiversity with regenerative agriculture across Siaya, Kisumu, Homa Bay,
              and Migori.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-white px-4 py-3 shadow-xs">
              <p className="font-serif text-xl font-bold text-kisahomi-forest">664</p>
              <p className="text-[11px] font-medium text-kisahomi-muted">Flora</p>
            </div>
            <div className="rounded-xl bg-white px-4 py-3 shadow-xs">
              <p className="font-serif text-xl font-bold text-kisahomi-forest">292</p>
              <p className="text-[11px] font-medium text-kisahomi-muted">Birds</p>
            </div>
            <div className="rounded-xl bg-white px-4 py-3 shadow-xs">
              <p className="font-serif text-xl font-bold text-kisahomi-forest">131</p>
              <p className="text-[11px] font-medium text-kisahomi-muted">Fauna</p>
            </div>
          </div>
        </div>
      </section>

      {/* Open-Access Resource Library */}
      <section className="mt-14">
        <h2 className="font-serif text-3xl font-bold text-kisahomi-forest">
          Open-Access Field Manuals, Research &amp; Videos
        </h2>
        <p className="mt-2 text-sm text-kisahomi-muted">
          Verified free resources for farmers, extension officers, students, and researchers.
        </p>

        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {resources.map((res) => {
            const Icon =
              res.resource_type === 'video'
                ? PlayCircle
                : res.resource_type === 'research_paper'
                ? FileText
                : BookOpen;

            return (
              <a
                key={res.slug}
                href={res.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="kisahomi-card group flex flex-col justify-between p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-kisahomi-sand px-2.5 py-0.5 text-[11px] font-semibold capitalize text-kisahomi-forest">
                      <Icon className="h-3.5 w-3.5" />
                      {res.resource_type.replace('_', ' ')}
                    </span>
                    <span className="text-[11px] font-medium text-kisahomi-muted">{res.topic}</span>
                  </div>
                  <h3 className="mt-3 font-serif text-lg font-bold text-kisahomi-forest group-hover:text-kisahomi-leaf">
                    {res.title}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-kisahomi-leaf">{res.author_org}</p>
                  <p className="mt-2 text-sm leading-relaxed text-kisahomi-muted">{res.summary}</p>
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-kisahomi-forest group-hover:text-kisahomi-leaf">
                  Open Resource <ExternalLink className="h-3.5 w-3.5" />
                </span>
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}
