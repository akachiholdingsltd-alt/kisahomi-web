'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { proxiedImage } from '@/lib/shop-media';
import {
  Search,
  Home,
  ArrowRight,
  MapPin,
  Sparkles,
  BookOpen,
  Languages,
  Sprout,
} from 'lucide-react';

export interface MiziziTree {
  id: number;
  slug: string;
  en: string;
  sci: string;
  form: string;
  region: string;
  counties: string[];
  lat: number;
  lng: number;
  habitat: string;
  traditional: string;
  value: string;
  botanical_description?: string;
  ecological_role?: string;
  propagation_agronomy?: string;
  conservation_status?: string;
  communities_count: number;
  local_names: Record<string, string[]>;
  img: string;
  img_credit: string;
}

const REGIONS = [
  'All',
  'Coast & Eastern',
  'Central Highlands',
  'Rift Valley',
  'Western & Nyanza',
  'Eastern & Ukambani',
  'Northern & Arid Lands',
];

export default function MiziziAtlasClient() {
  const [trees, setTrees] = useState<MiziziTree[]>([]);
  const [loading, setLoading] = useState(true);
  const [region, setRegion] = useState<string>('All');
  const [community, setCommunity] = useState<string>('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/data/mizizi-kenya.json')
      .then((r) => r.json())
      .then((data: MiziziTree[]) => {
        if (!active) return;
        setTrees(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const allCommunities = useMemo(() => {
    const s = new Set<string>();
    trees.forEach((t) => Object.keys(t.local_names || {}).forEach((k) => s.add(k)));
    return Array.from(s).sort();
  }, [trees]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trees.filter((t) => {
      if (region !== 'All' && t.region !== region) return false;
      if (community !== 'All' && !t.local_names?.[community]) return false;
      if (!q) return true;
      if (
        t.en.toLowerCase().includes(q) ||
        t.sci.toLowerCase().includes(q) ||
        t.region.toLowerCase().includes(q) ||
        t.habitat.toLowerCase().includes(q) ||
        t.traditional.toLowerCase().includes(q) ||
        t.value.toLowerCase().includes(q) ||
        (t.botanical_description || '').toLowerCase().includes(q) ||
        t.counties.some((c) => c.toLowerCase().includes(q))
      ) {
        return true;
      }
      for (const [lang, names] of Object.entries(t.local_names || {})) {
        if (lang.toLowerCase().includes(q)) return true;
        if (names.some((n) => n.toLowerCase().includes(q))) return true;
      }
      return false;
    });
  }, [trees, region, community, search]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Navigation: Back to Home & Academy */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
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
        <span className="inline-flex items-center gap-1.5 rounded-full bg-kisahomi-sand px-3.5 py-1.5 text-xs font-bold text-kisahomi-forest">
          <Sprout className="h-3.5 w-3.5 text-kisahomi-leaf" />
          Showing {filtered.length} of {trees.length} Kenyan Trees &amp; Shrubs
        </span>
      </div>

      {/* Kenyan National Unity Header */}
      <div className="overflow-hidden rounded-3xl border border-kisahomi-forest/15 bg-gradient-to-br from-[#0e2a1f] via-[#133f2f] to-[#1f513b] text-kisahomi-cream shadow-lg">
        <div className="flex h-1.5 w-full">
          <span className="w-1/4 bg-[#111111]" />
          <span className="w-1/4 bg-[#b91c1c]" />
          <span className="w-1/4 bg-[#15803d]" />
          <span className="w-1/4 bg-[#eab308]" />
        </div>
        <div className="grid items-center gap-6 p-6 sm:p-9 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-kisahomi-gold/40 bg-kisahomi-gold/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-kisahomi-gold">
              <Sparkles className="h-3.5 w-3.5" />
              One Land &bull; Many Tongues &bull; Shared Roots
            </span>
            <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight sm:text-5xl">
              MIZIZI YA KENYA
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-kisahomi-cream/85 sm:text-base">
              Kenya&apos;s Exhaustive Ethnobotanical Visual Library — uniting{' '}
              <strong>{allCommunities.length} Kenyan communities</strong> through our shared
              indigenous trees and shrubs. Search any local plant name in any Kenyan language to
              explore full botanical descriptions, ecology, propagation, traditional wisdom, and
              commercial value-addition potential.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2.5 text-center lg:col-span-4">
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="font-serif text-2xl font-bold text-kisahomi-gold">{trees.length}</p>
              <p className="text-[11px] text-kisahomi-cream/80">Iconic Species</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="font-serif text-2xl font-bold text-kisahomi-gold">
                {allCommunities.length}
              </p>
              <p className="text-[11px] text-kisahomi-cream/80">Kenyan Languages</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="font-serif text-2xl font-bold text-kisahomi-gold">6</p>
              <p className="text-[11px] text-kisahomi-cream/80">Knowledge Pillars</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="mt-6 space-y-3 rounded-2xl border border-kisahomi-forest/15 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-8">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-kisahomi-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ANY Kenyan local name, English/scientific name, county, or use (e.g. Muratina, Siala, Ochuoga, Mswaki, Muthaiga, Ukwaju, Mukau...)"
              className="w-full rounded-xl border border-kisahomi-forest/20 py-2 pl-9 pr-3 text-xs outline-none focus:border-kisahomi-leaf"
            />
          </div>
          <div className="relative md:col-span-4">
            <Languages className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-kisahomi-leaf" />
            <select
              value={community}
              onChange={(e) => setCommunity(e.target.value)}
              className="w-full rounded-xl border border-kisahomi-forest/20 bg-white py-2 pl-9 pr-3 text-xs font-semibold text-kisahomi-forest"
            >
              <option value="All">Filter by Kenyan Language ({allCommunities.length})</option>
              {allCommunities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Region Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {REGIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRegion(r)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                region === r
                  ? 'bg-kisahomi-forest text-kisahomi-gold'
                  : 'border border-kisahomi-forest/15 bg-kisahomi-cream text-kisahomi-forest hover:bg-kisahomi-sand'
              }`}
            >
              {r === 'All' ? 'All Regions of Kenya' : r}
            </button>
          ))}
        </div>
      </div>

      {/* Rich Visual Library Grid */}
      {loading ? (
        <div className="py-20 text-center text-sm text-kisahomi-muted">
          Loading Mizizi ya Kenya visual library...
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-kisahomi-forest/15 bg-white p-12 text-center">
          <p className="font-serif text-xl font-bold text-kisahomi-forest">No matching species found</p>
          <p className="mt-1 text-xs text-kisahomi-muted">
            Try clearing your search or switching to &ldquo;All Regions of Kenya&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setRegion('All');
              setCommunity('All');
            }}
            className="kisahomi-btn-primary mt-4"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => (
            <Link
              key={t.slug}
              href={`/academy/mizizi/${t.slug}`}
              className="kisahomi-card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-kisahomi-sand">
                <img loading="lazy" decoding="async"
                  src={proxiedImage(t.img)}
                  alt={t.en}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-kisahomi-forest/90 px-2.5 py-0.5 text-[10px] font-bold text-kisahomi-gold">
                  {t.region}
                </span>
                <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-kisahomi-forest shadow-sm">
                  {t.communities_count} Languages
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-kisahomi-leaf">
                    {t.form}
                  </p>
                  <h2 className="mt-0.5 font-serif text-xl font-bold text-kisahomi-forest">
                    {t.en}
                  </h2>
                  <p className="text-xs italic text-kisahomi-muted">{t.sci}</p>

                  <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-kisahomi-ink">
                    {t.botanical_description || t.traditional}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1">
                    {Object.entries(t.local_names)
                      .slice(0, 5)
                      .map(([lang, vals]) => (
                        <span
                          key={lang}
                          className="rounded-md bg-kisahomi-cream px-2 py-0.5 text-[10px] font-semibold text-kisahomi-forest"
                        >
                          {lang}: {vals[0]}
                        </span>
                      ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-kisahomi-forest/10 pt-3 text-xs">
                  <span className="inline-flex items-center gap-1 text-kisahomi-muted">
                    <MapPin className="h-3 w-3 shrink-0" /> {t.counties.slice(0, 2).join(', ')}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-kisahomi-forest group-hover:text-kisahomi-leaf">
                    Full Dossier <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
