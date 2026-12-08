'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { proxiedImage } from '@/lib/shop-media';
import {
  Globe,
  List,
  Search,
  RotateCw,
  Pause,
  Home,
  ArrowRight,
  MapPin,
  Sparkles,
  BookOpen,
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
  communities_count: number;
  local_names: Record<string, string[]>;
  img: string;
  img_credit: string;
}

const KENYA_REGIONS: Record<string, { lng: number; lat: number; zoom: number; label: string }> = {
  All: { lng: 37.8, lat: 0.2, zoom: 5.5, label: 'All Kenya' },
  'Coast & Eastern': { lng: 39.6, lat: -3.5, zoom: 7.4, label: 'Coast' },
  'Central Highlands': { lng: 37.2, lat: -0.5, zoom: 7.8, label: 'Central & Mt. Kenya' },
  'Rift Valley': { lng: 36.1, lat: -0.4, zoom: 7.0, label: 'Rift Valley' },
  'Western & Nyanza': { lng: 34.6, lat: 0.1, zoom: 7.9, label: 'Western & Nyanza' },
  'Eastern & Ukambani': { lng: 37.9, lat: -1.5, zoom: 7.6, label: 'Ukambani & Eastern' },
  'Northern & Arid Lands': { lng: 37.8, lat: 1.9, zoom: 6.4, label: 'Northern Kenya' },
};

const REGION_COLORS: Record<string, string> = {
  'Coast & Eastern': '#0ea5e9',
  'Central Highlands': '#16a34a',
  'Rift Valley': '#dc2626',
  'Western & Nyanza': '#eab308',
  'Eastern & Ukambani': '#f97316',
  'Northern & Arid Lands': '#a855f7',
};

export default function MiziziAtlasClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialView = searchParams.get('view') === 'list' ? 'list' : '3d';

  const [trees, setTrees] = useState<MiziziTree[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'3d' | 'list'>(initialView);
  const [region, setRegion] = useState<string>('All');
  const [community, setCommunity] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [hovered, setHovered] = useState<MiziziTree | null>(null);
  const [autoRotate, setAutoRotate] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const rotateFrameRef = useRef<number | null>(null);
  const treesBySlugRef = useRef<Map<string, MiziziTree>>(new Map());

  useEffect(() => {
    let active = true;
    fetch('/data/mizizi-kenya.json')
      .then((r) => r.json())
      .then((data: MiziziTree[]) => {
        if (!active) return;
        setTrees(data);
        const m = new Map<string, MiziziTree>();
        data.forEach((t) => m.set(t.slug, t));
        treesBySlugRef.current = m;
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
        t.traditional.toLowerCase().includes(q) ||
        t.value.toLowerCase().includes(q) ||
        t.counties.some((c) => c.toLowerCase().includes(q))
      ) {
        return true;
      }
      // Search across ALL 42 Kenyan local community names!
      for (const [lang, names] of Object.entries(t.local_names || {})) {
        if (lang.toLowerCase().includes(q)) return true;
        if (names.some((n) => n.toLowerCase().includes(q))) return true;
      }
      return false;
    });
  }, [trees, region, community, search]);

  const geoJson = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: filtered.map((t) => ({
        type: 'Feature' as const,
        properties: {
          slug: t.slug,
          en: t.en,
          region: t.region,
          color: REGION_COLORS[t.region] || '#16a34a',
        },
        geometry: {
          type: 'Point' as const,
          coordinates: [t.lng, t.lat],
        },
      })),
    }),
    [filtered]
  );

  // Initialize 360° Rotatable 3D Kenya Satellite Map
  useEffect(() => {
    if (loading || view !== '3d' || !mapContainerRef.current) return;
    if (mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
        sources: {
          esriSatellite: {
            type: 'raster',
            tiles: [
              'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            ],
            tileSize: 256,
            attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
          },
          esriLabels: {
            type: 'raster',
            tiles: [
              'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
            ],
            tileSize: 256,
          },
          terrainDem: {
            type: 'raster-dem',
            tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
            encoding: 'terrarium',
            tileSize: 256,
            maxzoom: 14,
          },
        },
        layers: [
          { id: 'satellite-base', type: 'raster', source: 'esriSatellite' },
          {
            id: 'hillshade',
            type: 'hillshade',
            source: 'terrainDem',
            paint: { 'hillshade-exaggeration': 0.35, 'hillshade-shadow-color': '#0b1f17' },
          },
          { id: 'place-labels', type: 'raster', source: 'esriLabels', paint: { 'raster-opacity': 0.85 } },
        ],
      },
      center: [37.8, 0.2],
      zoom: 5.5,
      pitch: 52,
      bearing: -15,
      maxPitch: 75,
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

    map.on('load', () => {
      map.setTerrain({ source: 'terrainDem', exaggeration: 2.0 });

      map.addSource('mizizi-trees', {
        type: 'geojson',
        data: geoJson,
      });

      map.addLayer({
        id: 'mizizi-pins-halo',
        type: 'circle',
        source: 'mizizi-trees',
        paint: {
          'circle-radius': 13,
          'circle-color': ['get', 'color'],
          'circle-opacity': 0.32,
          'circle-blur': 0.5,
        },
      });

      map.addLayer({
        id: 'mizizi-pins',
        type: 'circle',
        source: 'mizizi-trees',
        paint: {
          'circle-radius': 7.5,
          'circle-color': ['get', 'color'],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ffffff',
        },
      });

      map.addLayer({
        id: 'mizizi-labels',
        type: 'symbol',
        source: 'mizizi-trees',
        layout: {
          'text-field': ['get', 'en'],
          'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
          'text-size': 11,
          'text-offset': [0, 1.35],
          'text-anchor': 'top',
          'text-optional': true,
        },
        paint: {
          'text-color': '#ffffff',
          'text-halo-color': '#0b1f17',
          'text-halo-width': 1.8,
        },
      });

      map.on('mouseenter', 'mizizi-pins', (e) => {
        map.getCanvas().style.cursor = 'pointer';
        const slug = String(e.features?.[0]?.properties?.slug || '');
        const found = treesBySlugRef.current.get(slug);
        if (found) setHovered(found);
      });

      map.on('mouseleave', 'mizizi-pins', () => {
        map.getCanvas().style.cursor = '';
      });

      map.on('click', 'mizizi-pins', (e) => {
        const slug = String(e.features?.[0]?.properties?.slug || '');
        if (slug) router.push(`/academy/mizizi/${slug}`);
      });
    });

    mapRef.current = map;

    return () => {
      if (rotateFrameRef.current) cancelAnimationFrame(rotateFrameRef.current);
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, view === '3d']);

  // Keep GeoJSON synced with filters
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    const src = map.getSource('mizizi-trees') as maplibregl.GeoJSONSource | undefined;
    if (src) src.setData(geoJson);
  }, [geoJson]);

  // Smooth 360-degree camera orbit toggle
  useEffect(() => {
    if (!autoRotate || view !== '3d') {
      if (rotateFrameRef.current) cancelAnimationFrame(rotateFrameRef.current);
      return;
    }
    function step() {
      const map = mapRef.current;
      if (map) {
        map.rotateTo((map.getBearing() + 0.18) % 360, { duration: 0 });
      }
      rotateFrameRef.current = requestAnimationFrame(step);
    }
    rotateFrameRef.current = requestAnimationFrame(step);
    return () => {
      if (rotateFrameRef.current) cancelAnimationFrame(rotateFrameRef.current);
    };
  }, [autoRotate, view]);

  function flyToRegion(regKey: string) {
    setRegion(regKey);
    const target = KENYA_REGIONS[regKey] || KENYA_REGIONS.All;
    mapRef.current?.flyTo({
      center: [target.lng, target.lat],
      zoom: target.zoom,
      pitch: 55,
      duration: 1200,
    });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Kenyan Unity Top Ribbon & Back to Home */}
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

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setView('3d')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              view === '3d'
                ? 'bg-kisahomi-forest text-kisahomi-cream'
                : 'border border-kisahomi-forest/20 bg-white text-kisahomi-forest'
            }`}
          >
            <Globe className="h-3.5 w-3.5" /> 3D 360&deg; Kenya Map
          </button>
          <button
            type="button"
            onClick={() => setView('list')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              view === 'list'
                ? 'bg-kisahomi-forest text-kisahomi-cream'
                : 'border border-kisahomi-forest/20 bg-white text-kisahomi-forest'
            }`}
          >
            <List className="h-3.5 w-3.5" /> Open Full List ({filtered.length})
          </button>
        </div>
      </div>

      {/* Hero Banner with Kenyan Flag Unity Accent Bar */}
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
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-kisahomi-cream/85 sm:text-base">
              Kenya&apos;s Living 3D Ethnobotanical Atlas — uniting <strong>42 Kenyan communities</strong>{' '}
              through our shared indigenous trees and shrubs. Rotate Kenya in 360&deg;, search any
              local plant name across every Kenyan language, and explore traditional wisdom alongside
              modern commercial value potential.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2.5 text-center lg:col-span-4">
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="font-serif text-2xl font-bold text-kisahomi-gold">{trees.length}</p>
              <p className="text-[11px] text-kisahomi-cream/80">Iconic Trees &amp; Shrubs</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="font-serif text-2xl font-bold text-kisahomi-gold">
                {allCommunities.length}
              </p>
              <p className="text-[11px] text-kisahomi-cream/80">Kenyan Languages</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="font-serif text-2xl font-bold text-kisahomi-gold">360&deg;</p>
              <p className="text-[11px] text-kisahomi-cream/80">3D Satellite Kenya</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Language Filter Bar */}
      <div className="mt-5 grid gap-3 rounded-2xl border border-kisahomi-forest/15 bg-white p-4 shadow-sm md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-kisahomi-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ANY Kenyan name (e.g. Muratina, Siala, Ochuoga, Mswaki, Muthaiga, Ukwaju...)"
            className="w-full rounded-xl border border-kisahomi-forest/20 py-2 pl-9 pr-3 text-xs outline-none focus:border-kisahomi-leaf"
          />
        </div>
        <select
          value={community}
          onChange={(e) => setCommunity(e.target.value)}
          className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold text-kisahomi-forest md:col-span-3"
        >
          <option value="All">All {allCommunities.length} Kenyan Languages</option>
          {allCommunities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={region}
          onChange={(e) => flyToRegion(e.target.value)}
          className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold text-kisahomi-forest md:col-span-2"
        >
          {Object.entries(KENYA_REGIONS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
        {view === '3d' && (
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold md:col-span-2 ${
              autoRotate
                ? 'bg-kisahomi-gold text-kisahomi-ink'
                : 'border border-kisahomi-forest/20 bg-kisahomi-cream text-kisahomi-forest'
            }`}
          >
            {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <RotateCw className="h-3.5 w-3.5" />}
            {autoRotate ? 'Stop 360°' : 'Rotate 360°'}
          </button>
        )}
      </div>

      {view === '3d' ? (
        <div className="mt-5 space-y-3">
          {/* Regional Fly-To Buttons */}
          <div className="flex flex-wrap gap-2">
            {Object.entries(KENYA_REGIONS).map(([k, v]) => (
              <button
                key={k}
                type="button"
                onClick={() => flyToRegion(k)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  region === k
                    ? 'bg-kisahomi-forest text-kisahomi-gold'
                    : 'border border-kisahomi-forest/15 bg-white text-kisahomi-forest hover:bg-kisahomi-sand'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          {/* 3D Satellite Map Container */}
          <div className="relative h-[600px] w-full overflow-hidden rounded-3xl border border-kisahomi-forest/20 bg-[#0b1f17] shadow-xl">
            <div ref={mapContainerRef} className="h-full w-full" />

            {/* Docked Hover Preview Card (Image + Local Names + Click to Open Full Page) */}
            {hovered && (
              <div className="absolute left-4 top-4 z-30 w-80 overflow-hidden rounded-2xl border border-kisahomi-gold/50 bg-white shadow-2xl">
                <div className="relative aspect-video w-full bg-kisahomi-sand">
                  <img
                    src={proxiedImage(hovered.img)}
                    alt={hovered.en}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-kisahomi-forest/90 px-2.5 py-0.5 text-[10px] font-bold text-kisahomi-gold">
                    {hovered.region}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="font-serif text-lg font-bold text-kisahomi-forest">
                    {hovered.en}
                  </h3>
                  <p className="text-xs italic text-kisahomi-muted">{hovered.sci}</p>
                  <p className="mt-2 line-clamp-2 text-xs text-kisahomi-ink">
                    {hovered.traditional}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {Object.entries(hovered.local_names)
                      .slice(0, 4)
                      .map(([lang, vals]) => (
                        <span
                          key={lang}
                          className="rounded-md bg-kisahomi-cream px-2 py-0.5 text-[10px] font-semibold text-kisahomi-forest"
                        >
                          {lang}: {vals[0]}
                        </span>
                      ))}
                  </div>
                  <Link
                    href={`/academy/mizizi/${hovered.slug}`}
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-kisahomi-forest px-3 py-2 text-xs font-bold text-kisahomi-cream hover:bg-kisahomi-leaf"
                  >
                    Open Full Tree Dossier ({hovered.communities_count} Languages){' '}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}

            <div className="pointer-events-none absolute bottom-3 left-3 rounded-xl bg-black/70 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-xs">
              Right-click + drag (or use top-right compass / Rotate 360&deg;) to spin Kenya in 3D &bull;
              Click any pin to open its full page
            </div>
          </div>
        </div>
      ) : (
        /* Full Searchable Visual Library List */
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => (
            <Link
              key={t.slug}
              href={`/academy/mizizi/${t.slug}`}
              className="kisahomi-card group flex flex-col overflow-hidden transition hover:-translate-y-0.5"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-kisahomi-sand">
                <img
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
                  <h2 className="font-serif text-xl font-bold text-kisahomi-forest">{t.en}</h2>
                  <p className="text-xs italic text-kisahomi-muted">{t.sci}</p>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-kisahomi-ink">
                    {t.traditional}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {Object.entries(t.local_names)
                      .slice(0, 4)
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
                <div className="mt-4 flex items-center justify-between border-t border-kisahomi-forest/10 pt-3 text-xs font-bold text-kisahomi-leaf">
                  <span className="inline-flex items-center gap-1 text-kisahomi-muted font-normal">
                    <MapPin className="h-3 w-3" /> {t.counties.slice(0, 2).join(', ')}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    View Full Entry <ArrowRight className="h-3.5 w-3.5" />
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
