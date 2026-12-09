import Link from 'next/link';
import BuzzingSponsorForm from '@/components/BuzzingSponsorForm';
import { School, Sprout, MapPin, CheckCircle2, ArrowRight, Users } from 'lucide-react';

export const metadata = {
  title: "Buzzing Safari — Africa's Tiny Wonders | KISAHOMI School Farming",
  description:
    'Institutional school farming across Siaya, Kisumu, Homa Bay, and Migori Counties — equipping students with hands-on agroecology, beekeeping, soil stewardship, and school nutrition harvests.',
};

const PHASES = [
  {
    phase: 'Phase 1',
    title: 'Foundation, Living Soil & Garden Setup',
    image: '/buzzing/phase-1-soil.webp',
    detail:
      'Demarcate a 0.25-acre school plot, run baseline soil pH/NPK tests, establish compost & vermiculture pits, and plant fast-growing indigenous leafy vegetables (Kunde, Apoth, Mrenda, Osuga) alongside pollinator strips.',
  },
  {
    phase: 'Phase 2',
    title: 'Pollinator Integration, Apiculture & Syntropic Trees',
    image: '/buzzing/phase-2-pollinators.webp',
    detail:
      'Introduce safe school-perimeter Langstroth beehives, hibiscus and moringa agroforestry rows, and student-led biodiversity observation journals studying Africa’s pollinators and tiny wonders.',
  },
  {
    phase: 'Phase 3',
    title: 'Student-Led Harvest, School Nutrition & Micro-Enterprise',
    image: '/buzzing/phase-3-harvest.webp',
    detail:
      'Students harvest nutrient-dense produce for school feeding programs, record yields and Leaf Brix, and aggregate surplus botanicals and honey through KISAHOMI to fund ongoing school farm operations.',
  },
];

const MODULES = [
  {
    num: '01',
    title: 'Sustainable Vegetable Production & Indigenous Greens',
    image: '/buzzing/mod-1-greens.webp',
    desc: 'Hands-on bed preparation, mulching, and organic cultivation of Kunde, Apoth, Mrenda, Osuga, and hibiscus.',
  },
  {
    num: '02',
    title: 'Apiculture, Pollination Ecology & Safe Hive Stewardship',
    image: '/buzzing/mod-2-apiculture.webp',
    desc: 'Understanding bees, butterflies, and pollinators — how Africa’s tiny wonders multiply crop yields and biodiversity.',
  },
  {
    num: '03',
    title: 'Living Soils, Composting & Biochar Making',
    image: '/buzzing/mod-3-compost.webp',
    desc: 'Turning school kitchen and garden waste into rich organic vermicompost and biochar soil amendments.',
  },
  {
    num: '04',
    title: 'Water Harvesting & Syntropic School Food Forests',
    image: '/buzzing/mod-4-water.webp',
    desc: 'Contour swales, rainwater retention, and multi-strata fruit and medicinal tree planting around school compounds.',
  },
  {
    num: '05',
    title: 'Youth Agribusiness, Record-Keeping & Nutrition',
    image: '/buzzing/mod-5-agribusiness.webp',
    desc: 'Harvest weighing, Brix nutrient testing, transparent record-keeping, and connecting school farms to community nutrition.',
  },
];

export default function BuzzingSafariPage() {
  return (
    <div>
      {/* Branded Buzzing Safari Hero */}
      <section className="border-b border-kisahomi-forest/15 bg-gradient-to-br from-[#133f2f] via-[#1c543c] to-[#2e6b44] text-kisahomi-cream">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-kisahomi-gold/40 bg-kisahomi-gold/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-kisahomi-gold">
              <School className="h-3.5 w-3.5" />
              Institutional School Farming Program
            </span>
            <h1 className="mt-4 font-serif text-4xl font-bold leading-tight sm:text-5xl">
              Buzzing Safari — Africa&apos;s Tiny Wonders
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-kisahomi-cream/90">
              Transforming primary and secondary school compounds across Siaya, Kisumu, Homa Bay,
              and Migori Counties into living regenerative classrooms—uniting pollinator ecology,
              organic vegetable farming, living soils, and student nutrition.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/services#book-service"
                className="inline-flex items-center gap-2 rounded-xl bg-kisahomi-gold px-6 py-3 text-sm font-bold text-kisahomi-ink transition hover:bg-[#d8aa3e]"
              >
                Enroll a School <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="#sponsor"
                className="inline-flex items-center gap-2 rounded-xl border border-kisahomi-cream/30 bg-white/10 px-6 py-3 text-sm font-semibold text-kisahomi-cream transition hover:bg-white/20"
              >
                Sponsor a School Cohort
              </Link>
            </div>
          </div>

          <div className="flex justify-center lg:col-span-5">
            <div className="rounded-3xl border border-white/20 bg-white p-8 text-center shadow-2xl">
              <img loading="lazy" decoding="async"
                src="/brand/buzzing-safari-logo.webp"
                alt="Buzzing Safari — Africa's Tiny Wonders"
                className="mx-auto h-56 w-auto object-contain sm:h-64"
              />
              <p className="mt-4 border-t border-kisahomi-forest/10 pt-3 text-xs font-semibold uppercase tracking-widest text-kisahomi-forest">
                An Akachi &times; KISAHOMI Institutional Program
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Flagship Pilot Highlight */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 rounded-3xl border border-kisahomi-forest/15 bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-kisahomi-leaf/15 px-3 py-1 text-xs font-bold text-kisahomi-forest">
              <MapPin className="h-3.5 w-3.5" />
              2026 Flagship Pilot Site
            </span>
            <h2 className="mt-3 font-serif text-3xl font-bold text-kisahomi-forest">
              Yala Township Primary School (Gem, Siaya County)
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-kisahomi-muted">
              Supervised on-site with partner school educators and KISAHOMI Production Specialists,
              our 0.25-acre pilot plot at Yala Township Primary School serves as the replicable
              blueprint for institutional school farming across all four counties.
            </p>
            <div className="mt-5 flex flex-wrap gap-4 text-xs font-semibold text-kisahomi-forest">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-kisahomi-cream px-3 py-2">
                <Sprout className="h-4 w-4 text-kisahomi-leaf" /> 0.25-Acre Active School Block
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-kisahomi-cream px-3 py-2">
                <Users className="h-4 w-4 text-kisahomi-leaf" /> 120+ Student Cohort
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-kisahomi-cream px-3 py-2">
                <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" /> Replicable Across 4 Counties
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-kisahomi-sand/65 p-6 lg:col-span-5">
            <h3 className="font-serif text-lg font-bold text-kisahomi-forest">
              Four-County Replication Roadmap
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-kisahomi-ink">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-kisahomi-leaf" />
                <span><strong>Siaya County:</strong> Yala Township Primary (Live Pilot) + Gem &amp; Bondo expansion schools.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-kisahomi-leaf" />
                <span><strong>Kisumu County:</strong> Peri-urban school nutrition &amp; pollinator hubs.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-kisahomi-leaf" />
                <span><strong>Homa Bay County:</strong> Lake-basin agroforestry &amp; moringa school plots.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-kisahomi-leaf" />
                <span><strong>Migori County:</strong> Uriri &amp; Rongo partner school gardens linked to local farms.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Real Flagship Pilot Field & Classroom Gallery */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              img: '/buzzing/pilot-classroom-teach.webp',
              cap: 'Interactive Agribusiness & Record-Keeping Lesson',
            },
            {
              img: '/buzzing/pilot-classroom-group.webp',
              cap: 'Student Group Work — Farm Management & Finance',
            },
            {
              img: '/buzzing/pilot-compound.webp',
              cap: 'Active School Plot & Expansion Beds',
            },
            {
              img: '/buzzing/pilot-classrooms.webp',
              cap: 'Living Classroom & Crop Rows',
            },
            {
              img: '/buzzing/pilot-rows.webp',
              cap: 'Thriving Indigenous Vegetable Lines',
            },
            {
              img: '/buzzing/pilot-sacks.webp',
              cap: 'Harvested Produce',
            },
          ].map((g) => (
            <div key={g.img} className="kisahomi-card overflow-hidden">
              <img loading="lazy" decoding="async"
                src={g.img}
                alt={g.cap}
                className="aspect-video w-full object-cover"
              />
              <p className="px-3 py-2 text-xs font-semibold text-kisahomi-forest">{g.cap}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3-Phase Rollout with Realistic Photos */}
      <section className="border-y border-kisahomi-forest/10 bg-kisahomi-sand/50 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
            Structured Implementation
          </p>
          <h2 className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
            Three-Phase School Transformation Model
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {PHASES.map((p) => (
              <div key={p.phase} className="kisahomi-card group flex flex-col overflow-hidden">
                <div className="relative aspect-video w-full overflow-hidden bg-kisahomi-sand">
                  <img loading="lazy" decoding="async"
                    src={p.image}
                    alt={`${p.phase} — ${p.title}`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-kisahomi-forest/95 px-3 py-1 text-xs font-bold text-kisahomi-gold shadow-sm">
                    {p.phase}
                  </span>
                </div>
                <div className="p-6">
                  <h3 className="font-serif text-xl font-bold text-kisahomi-forest">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-kisahomi-muted">{p.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5 Core Curriculum Modules with Realistic Photos */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Practical Learning
        </p>
        <h2 className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest">
          Five Core Buzzing Safari Curriculum Modules
        </h2>
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m) => (
            <div key={m.num} className="kisahomi-card group flex flex-col overflow-hidden">
              <div className="relative aspect-video w-full overflow-hidden bg-kisahomi-sand">
                <img loading="lazy" decoding="async"
                  src={m.image}
                  alt={`Module ${m.num} — ${m.title}`}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-kisahomi-gold px-2.5 py-0.5 text-xs font-bold text-kisahomi-ink shadow-sm">
                  Module {m.num}
                </span>
              </div>
              <div className="p-6">
                <h3 className="font-serif text-lg font-bold text-kisahomi-forest">{m.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-kisahomi-muted">{m.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <BuzzingSponsorForm />
    </div>
  );
}
