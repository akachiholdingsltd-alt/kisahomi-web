import fs from 'fs';
import path from 'path';
import Link from 'next/link';
import { proxiedImage } from '@/lib/shop-media';
import type { MiziziTree } from '@/components/MiziziAtlasClient';
import {
  Home,
  List,
  MapPin,
  Sprout,
  TrendingUp,
  Languages,
  Sparkles,
  Leaf,
  TreePine,
  ShieldAlert,
  BookOpen,
} from 'lucide-react';

function loadAllTrees(): MiziziTree[] {
  const filePath = path.join(process.cwd(), 'public', 'data', 'mizizi-kenya.json');
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as MiziziTree[];
  } catch {
    return [];
  }
}

export default async function MiziziEntryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const allTrees = loadAllTrees();
  const tree = allTrees.find((t) => t.slug === slug);

  if (!tree) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-bold text-kisahomi-forest">
          Tree or Shrub Entry Not Found
        </h1>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/" className="kisahomi-btn-secondary">
            Back to Home
          </Link>
          <Link href="/academy/mizizi" className="kisahomi-btn-primary">
            Open Full List
          </Link>
        </div>
      </div>
    );
  }

  const related = allTrees.filter((t) => t.slug !== tree.slug && t.region === tree.region).slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Top Navigation: Back to Home + Academy + Open Full List */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-kisahomi-forest/20 bg-white px-3.5 py-2 text-xs font-bold text-kisahomi-forest hover:bg-kisahomi-sand"
          >
            <Home className="h-3.5 w-3.5" /> Back to Home
          </Link>
          <Link
            href="/academy"
            className="inline-flex items-center gap-1.5 rounded-xl border border-kisahomi-forest/15 bg-kisahomi-cream px-3.5 py-2 text-xs font-semibold text-kisahomi-forest hover:bg-kisahomi-sand"
          >
            <BookOpen className="h-3.5 w-3.5" /> KISAHOMI Academy
          </Link>
        </div>
        <Link
          href="/academy/mizizi"
          className="inline-flex items-center gap-1.5 rounded-xl bg-kisahomi-forest px-4 py-2 text-xs font-bold text-kisahomi-cream hover:bg-kisahomi-leaf"
        >
          <List className="h-3.5 w-3.5" /> Open Full List ({allTrees.length} Trees &amp; Shrubs)
        </Link>
      </div>

      {/* Hero Entry Card */}
      <div className="mt-5 overflow-hidden rounded-3xl border border-kisahomi-forest/15 bg-gradient-to-br from-[#0e2a1f] via-[#133f2f] to-[#1f513b] text-kisahomi-cream shadow-xl">
        <div className="flex h-1.5 w-full">
          <span className="w-1/4 bg-[#111111]" />
          <span className="w-1/4 bg-[#b91c1c]" />
          <span className="w-1/4 bg-[#15803d]" />
          <span className="w-1/4 bg-[#eab308]" />
        </div>
        <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-kisahomi-gold/20 px-3 py-1 text-xs font-bold text-kisahomi-gold">
              <Sparkles className="h-3.5 w-3.5" />
              MIZIZI YA KENYA &bull; {tree.form}
            </span>
            <h1 className="mt-3 font-serif text-4xl font-bold leading-tight">{tree.en}</h1>
            <p className="mt-1 text-lg italic text-kisahomi-gold">{tree.sci}</p>

            <div className="mt-5 space-y-2 text-sm text-kisahomi-cream/90">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-kisahomi-gold" />
                <span>
                  <strong>Region &amp; Counties:</strong> {tree.region} ({tree.counties.join(', ')})
                </span>
              </p>
              <p className="flex items-start gap-2">
                <Sprout className="mt-0.5 h-4 w-4 shrink-0 text-kisahomi-gold" />
                <span>
                  <strong>Natural Habitat:</strong> {tree.habitat}
                </span>
              </p>
              <p className="flex items-start gap-2">
                <Languages className="mt-0.5 h-4 w-4 shrink-0 text-kisahomi-gold" />
                <span>
                  <strong>Documented Across:</strong> {tree.communities_count} Kenyan Languages
                </span>
              </p>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/10 shadow-2xl">
              <img loading="lazy" decoding="async"
                src={proxiedImage(tree.img)}
                alt={tree.en}
                className="aspect-video w-full object-cover"
              />
            </div>
            <p className="mt-2 text-right text-[11px] text-kisahomi-cream/70">
              Source: {tree.img_credit}
            </p>
          </div>
        </div>
      </div>

      {/* Exhaustive 6-Pillar Botanical & Commercial Knowledge Grid */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {/* 1. Botanical & Morphological Profile */}
        {tree.botanical_description && (
          <div className="kisahomi-card p-6 sm:p-7">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
              <TreePine className="h-4 w-4" />
              Botanical &amp; Morphological Profile
            </div>
            <h2 className="mt-2 font-serif text-xl font-bold text-kisahomi-forest">
              Identification, Bark, Leaves, Flowers &amp; Climate
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-kisahomi-ink">
              {tree.botanical_description}
            </p>
          </div>
        )}

        {/* 2. Ecology & Agroforestry Role */}
        {tree.ecological_role && (
          <div className="kisahomi-card p-6 sm:p-7">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
              <Leaf className="h-4 w-4" />
              Ecology &amp; Regenerative Agroforestry Role
            </div>
            <h2 className="mt-2 font-serif text-xl font-bold text-kisahomi-forest">
              Soil Health, Pollinators &amp; Watershed Impact
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-kisahomi-ink">{tree.ecological_role}</p>
          </div>
        )}

        {/* 3. Traditional Uses & Cultural Heritage */}
        <div className="kisahomi-card p-6 sm:p-7">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
            <Sprout className="h-4 w-4" />
            Traditional Uses &amp; Kenyan Cultural Heritage
          </div>
          <h2 className="mt-2 font-serif text-xl font-bold text-kisahomi-forest">
            Food, Ethnomedicine, Craft &amp; Community Wisdom
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-kisahomi-ink">{tree.traditional}</p>
        </div>

        {/* 4. Commercial & Value-Addition Potential */}
        <div className="kisahomi-card border-kisahomi-gold/40 bg-kisahomi-sand/45 p-6 sm:p-7">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-kisahomi-forest">
            <TrendingUp className="h-4 w-4 text-kisahomi-leaf" />
            Commercial &amp; Value-Addition Potential
          </div>
          <h2 className="mt-2 font-serif text-xl font-bold text-kisahomi-forest">
            Enterprise, Export, Oils &amp; Carbon Opportunity
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-kisahomi-ink">{tree.value}</p>
        </div>

        {/* 5. Propagation & Field Agronomy */}
        {tree.propagation_agronomy && (
          <div className="kisahomi-card p-6 sm:p-7">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
              <Sprout className="h-4 w-4" />
              Propagation &amp; Field Agronomy
            </div>
            <h2 className="mt-2 font-serif text-xl font-bold text-kisahomi-forest">
              Seed Pre-Treatment, Nursery &amp; Spacing Guide
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-kisahomi-ink">
              {tree.propagation_agronomy}
            </p>
          </div>
        )}

        {/* 6. Conservation & Sustainable Harvesting */}
        {tree.conservation_status && (
          <div className="kisahomi-card p-6 sm:p-7">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-800">
              <ShieldAlert className="h-4 w-4" />
              Conservation &amp; Sustainable Harvesting
            </div>
            <h2 className="mt-2 font-serif text-xl font-bold text-kisahomi-forest">
              Protection Status &amp; Ethical Sourcing Notes
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-kisahomi-ink">
              {tree.conservation_status}
            </p>
          </div>
        )}
      </div>

      {/* Multi-Tribe / Multi-Language Kenyan Names Matrix */}
      <section className="mt-10 rounded-3xl border border-kisahomi-forest/15 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          <Languages className="h-4 w-4" />
          One Tree, Many Tongues ({tree.communities_count} Kenyan Communities)
        </div>
        <h2 className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
          Local Kenyan Names for {tree.en} ({tree.sci})
        </h2>
        <p className="mt-1 text-xs text-kisahomi-muted">
          Verified vernacular names across Kenya&apos;s diverse linguistic communities.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {Object.entries(tree.local_names).map(([lang, names]) => (
            <div
              key={lang}
              className="rounded-xl border border-kisahomi-forest/10 bg-kisahomi-cream px-4 py-3"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-kisahomi-leaf">
                {lang}
              </p>
              <p className="mt-1 font-serif text-sm font-bold text-kisahomi-forest">
                {names.join(', ')}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Related Regional Trees */}
      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="font-serif text-2xl font-bold text-kisahomi-forest">
            More Trees &amp; Shrubs from {tree.region}
          </h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-3">
            {related.map((r) => (
              <Link
                key={r.slug}
                href={`/academy/mizizi/${r.slug}`}
                className="kisahomi-card group overflow-hidden"
              >
                <img loading="lazy" decoding="async"
                  src={proxiedImage(r.img)}
                  alt={r.en}
                  className="aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="p-4">
                  <h3 className="font-serif text-base font-bold text-kisahomi-forest">{r.en}</h3>
                  <p className="text-xs italic text-kisahomi-muted">{r.sci}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
