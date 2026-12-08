'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { proxiedImage } from '@/lib/shop-media';
import SafeMediaImage from '@/components/SafeMediaImage';
import {
  Globe,
  Map as MapIcon,
  Table as TableIcon,
  Search,
  Layers,
  X,
  Sprout,
  Compass,
  MapPin,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface CodexItem {
  i: number;
  c: string;
  en: string;
  nk?: string[];
  s: string;
  u: string;
  p: string;
  cs: string[];
  b: string;
  jx: number;
  jz: number;
  d: string;
  t: string;
  ph: string;
  ag: string;
  mk: string;
  ec: string;
  sd: string;
  img?: string;
  img_src?: string;
  img_match?: string;
}

interface HoveredSite {
  name: string;
  role: string;
  manager: string;
}

type ViewMode = '3d' | '2d' | 'table';

const COUNTY_CENTERS: Record<string, { lng: number; lat: number; zoom: number; label: string }> = {
  Basin: { lng: 34.48, lat: -0.35, zoom: 8.6, label: 'Four-County Basin' },
  'KISAHOMI HQ': { lng: 34.405, lat: 0.088, zoom: 13.4, label: 'KISAHOMI HQ' },
  Siaya: { lng: 34.2894, lat: 0.0606, zoom: 10.6, label: 'Siaya' },
  Kisumu: { lng: 34.75, lat: -0.1, zoom: 10.6, label: 'Kisumu' },
  'Homa Bay': { lng: 34.45, lat: -0.5167, zoom: 10.4, label: 'Homa Bay' },
  Migori: { lng: 34.4711, lat: -1.0667, zoom: 10.4, label: 'Migori' },
};

const KISAHOMI_GPS_SITES = [
  {
    name: 'KISAHOMI HQ',
    role: 'Central Processing, Soil & Leaf Lab, Demonstration & Training HQ',
    manager: 'KISAHOMI Central Operations',
    lng: 34.405,
    lat: 0.088,
    kind: 'hq',
  },
  {
    name: 'KISAHOMI FARM SITE',
    role: '0.250 Acres — Siaya County Regenerative Block',
    manager: 'Verified KISAHOMI Network Site',
    lng: 34.432,
    lat: 0.068,
    kind: 'outgrower',
  },
  {
    name: 'KISAHOMI FARM SITE',
    role: '0.125 Acres — Siaya County Regenerative Block',
    manager: 'Verified KISAHOMI Network Site',
    lng: 34.382,
    lat: 0.072,
    kind: 'outgrower',
  },
  {
    name: 'KISAHOMI FARM SITE',
    role: '0.250 Acres — Siaya County Regenerative Block',
    manager: 'Verified KISAHOMI Network Site',
    lng: 34.374,
    lat: 0.064,
    kind: 'outgrower',
  },
  {
    name: 'KISAHOMI FARM SITE',
    role: '0.250 Acres — Buzzing Safari Institutional School Pilot (Siaya)',
    manager: 'KISAHOMI School Farming Program',
    lng: 34.536,
    lat: 0.094,
    kind: 'school',
  },
  {
    name: 'KISAHOMI FARM SITE',
    role: '2.870 Acres — Siaya County Outgrower Partner',
    manager: 'Verified KISAHOMI Outgrower',
    lng: 34.252,
    lat: -0.078,
    kind: 'outgrower',
  },
  {
    name: 'KISAHOMI FARM SITE',
    role: '1.730 Acres — Siaya County Outgrower Partner',
    manager: 'Verified KISAHOMI Outgrower',
    lng: 34.298,
    lat: -0.115,
    kind: 'outgrower',
  },
  {
    name: 'KISAHOMI FARM SITE',
    role: '1.000 Acres — Migori County Outgrower Partner',
    manager: 'Verified KISAHOMI Outgrower',
    lng: 34.482,
    lat: -0.962,
    kind: 'outgrower',
  },
  {
    name: 'KISAHOMI FARM SITE',
    role: '0.500 Acres — Migori County Outgrower Partner',
    manager: 'Verified KISAHOMI Outgrower',
    lng: 34.462,
    lat: -0.985,
    kind: 'outgrower',
  },
  {
    name: 'Migori County Aggregation Centre (Uriri)',
    role: 'Active Receiving, QC, Weighing, Storage & Dispatch Hub -> KISAHOMI HQ',
    manager: 'Migori County Aggregation Desk',
    lng: 34.482,
    lat: -0.9462,
    kind: 'aggregation',
  },
  {
    name: 'Kisumu County Aggregation Centre (Planned)',
    role: 'Planned County Aggregation Hub — Onboarding Kisumu Outgrowers',
    manager: 'KISAHOMI Expansion Network',
    lng: 34.768,
    lat: -0.0917,
    kind: 'aggregation_planned',
  },
  {
    name: 'Homa Bay County Aggregation Centre (Planned)',
    role: 'Planned County Aggregation Hub — Onboarding Homa Bay Outgrowers',
    manager: 'KISAHOMI Expansion Network',
    lng: 34.4571,
    lat: -0.5273,
    kind: 'aggregation_planned',
  },
];

const KINGDOM_COLORS: Record<string, string> = {
  Flora: '#22c55e',
  Birds: '#38bdf8',
  Mammals: '#f59e0b',
  Fish: '#06b6d4',
  Snakes: '#f43f5e',
  Reptiles: '#a3e635',
};

function computeCoords(item: CodexItem): [number, number] {
  const anchor = COUNTY_CENTERS[item.p] || COUNTY_CENTERS.Siaya;
  const lng = anchor.lng + (item.jx || 0) * 0.22;
  const lat = anchor.lat + (item.jz || 0) * 0.18;
  return [lng, lat];
}

export default function CodexAtlasClient() {
  const [items, setItems] = useState<CodexItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<ViewMode>('3d');
  const [kingdom, setKingdom] = useState<string>('All');
  const [county, setCounty] = useState<string>('All');
  const [biome, setBiome] = useState<string>('All');
  const [showSites, setShowSites] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<CodexItem | null>(null);
  const [hoveredSpecies, setHoveredSpecies] = useState<CodexItem | null>(null);
  const [hoveredSite, setHoveredSite] = useState<HoveredSite | null>(null);
  const [page, setPage] = useState(1);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const itemsByIdRef = useRef<Map<number, CodexItem>>(new Map());

  useEffect(() => {
    let active = true;
    fetch('/data/codex.json')
      .then((r) => r.json())
      .then((data: CodexItem[]) => {
        if (!active) return;
        setItems(data);
        const lookup = new Map<number, CodexItem>();
        data.forEach((d) => lookup.set(d.i, d));
        itemsByIdRef.current = lookup;
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const kingdoms = useMemo(() => {
    const counts: Record<string, number> = {};
    items.forEach((x) => {
      counts[x.c] = (counts[x.c] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [items]);

  const biomes = useMemo(() => {
    const set = new Set<string>();
    items.forEach((x) => {
      if (x.b) set.add(x.b);
    });
    return Array.from(set).sort();
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (kingdom !== 'All' && item.c !== kingdom) return false;
      if (county !== 'All' && item.p !== county && !(item.cs || []).includes(county)) return false;
      if (biome !== 'All' && item.b !== biome) return false;
      if (q) {
        return (
          item.en.toLowerCase().includes(q) ||
          (item.nk || []).some((a) => a.toLowerCase().includes(q)) ||
          item.s.toLowerCase().includes(q) ||
          (item.u || '').toLowerCase().includes(q) ||
          (item.t || '').toLowerCase().includes(q) ||
          (item.ag || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, kingdom, county, biome, search]);

  useEffect(() => {
    setPage(1);
  }, [kingdom, county, biome, search]);

  const speciesGeoJson = useMemo(() => {
    return {
      type: 'FeatureCollection' as const,
      features: filtered.map((item) => {
        const [lng, lat] = computeCoords(item);
        return {
          type: 'Feature' as const,
          properties: {
            id: item.i,
            common: item.en,
            sci: item.s,
            kingdom: item.c,
            county: item.p,
            color: KINGDOM_COLORS[item.c] || '#22c55e',
          },
          geometry: {
            type: 'Point' as const,
            coordinates: [lng, lat],
          },
        };
      }),
    };
  }, [filtered]);

  const sitesGeoJson = useMemo(() => {
    return {
      type: 'FeatureCollection' as const,
      features: showSites
        ? KISAHOMI_GPS_SITES.map((s) => ({
            type: 'Feature' as const,
            properties: {
              name: s.name,
              role: s.role,
              manager: s.manager,
              kind: s.kind,
            },
            geometry: {
              type: 'Point' as const,
              coordinates: [s.lng, s.lat],
            },
          }))
        : [],
    };
  }, [showSites]);

  // Initialize MapLibre Realistic Satellite + 3D Terrain Map
  useEffect(() => {
    if (loading || mode === 'table' || !mapContainerRef.current) return;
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
          {
            id: 'satellite-base',
            type: 'raster',
            source: 'esriSatellite',
          },
          {
            id: 'hillshade-relief',
            type: 'hillshade',
            source: 'terrainDem',
            paint: {
              'hillshade-exaggeration': 0.35,
              'hillshade-shadow-color': '#0b1f17',
            },
          },
          {
            id: 'place-labels',
            type: 'raster',
            source: 'esriLabels',
            paint: { 'raster-opacity': 0.85 },
          },
        ],
      },
      center: [34.48, -0.35],
      zoom: 8.6,
      pitch: mode === '3d' ? 58 : 0,
      bearing: mode === '3d' ? -18 : 0,
      maxPitch: 75,
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

    map.on('load', () => {
      if (mode === '3d') {
        map.setTerrain({ source: 'terrainDem', exaggeration: 1.8 });
      }

      map.addSource('codex-species', {
        type: 'geojson',
        data: speciesGeoJson,
        cluster: true,
        clusterMaxZoom: 11,
        clusterRadius: 42,
      });

      map.addLayer({
        id: 'clusters',
        type: 'circle',
        source: 'codex-species',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': [
            'step',
            ['get', 'point_count'],
            '#3b7241',
            20,
            '#133f2f',
            80,
            '#c89b32',
          ],
          'circle-radius': ['step', ['get', 'point_count'], 15, 20, 21, 80, 27],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#f7f3e9',
          'circle-opacity': 0.92,
        },
      });

      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'codex-species',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-size': 12,
        },
        paint: {
          'text-color': '#ffffff',
        },
      });

      map.addLayer({
        id: 'species-points',
        type: 'circle',
        source: 'codex-species',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': ['get', 'color'],
          'circle-radius': 7.5,
          'circle-stroke-width': 1.8,
          'circle-stroke-color': '#ffffff',
        },
      });

      map.addSource('kisahomi-sites', {
        type: 'geojson',
        data: sitesGeoJson,
      });

      map.addLayer({
        id: 'kisahomi-sites-glow',
        type: 'circle',
        source: 'kisahomi-sites',
        paint: {
          'circle-radius': 13,
          'circle-color': '#c89b32',
          'circle-opacity': 0.35,
        },
      });

      // Glowing halo exclusively for KISAHOMI HQ
      map.addLayer({
        id: 'kisahomi-hq-glow-outer',
        type: 'circle',
        source: 'kisahomi-sites',
        filter: ['==', ['get', 'kind'], 'hq'],
        paint: {
          'circle-radius': 28,
          'circle-color': '#facc15',
          'circle-opacity': 0.35,
          'circle-blur': 0.85,
        },
      });

      map.addLayer({
        id: 'kisahomi-hq-glow-inner',
        type: 'circle',
        source: 'kisahomi-sites',
        filter: ['==', ['get', 'kind'], 'hq'],
        paint: {
          'circle-radius': 15,
          'circle-color': '#22c55e',
          'circle-opacity': 0.55,
          'circle-blur': 0.4,
        },
      });

      map.addLayer({
        id: 'kisahomi-sites-dot',
        type: 'circle',
        source: 'kisahomi-sites',
        paint: {
          'circle-radius': [
            'match',
            ['get', 'kind'],
            'hq', 10,
            'aggregation', 8.5,
            'aggregation_planned', 7,
            7,
          ],
          'circle-color': [
            'match',
            ['get', 'kind'],
            'hq', '#facc15',
            'aggregation', '#0ea5e9',
            'aggregation_planned', '#94a3b8',
            '#133f2f',
          ],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ffffff',
        },
      });

      map.addLayer({
        id: 'kisahomi-hq-label',
        type: 'symbol',
        source: 'kisahomi-sites',
        filter: ['==', ['get', 'kind'], 'hq'],
        layout: {
          'text-field': 'KISAHOMI HQ',
          'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
          'text-size': 12,
          'text-offset': [0, 1.8],
          'text-anchor': 'top',
        },
        paint: {
          'text-color': '#fef08a',
          'text-halo-color': '#0b1f17',
          'text-halo-width': 2,
        },
      });

      // Mouseover updates clean docked Preview Card (never clipped by map edges or footer!)
      map.on('mouseenter', 'species-points', (e) => {
        map.getCanvas().style.cursor = 'pointer';
        const feat = e.features?.[0];
        if (!feat) return;
        const found = itemsByIdRef.current.get(Number(feat.properties?.id));
        if (found) {
          setHoveredSite(null);
          setHoveredSpecies(found);
        }
      });

      map.on('mouseleave', 'species-points', () => {
        map.getCanvas().style.cursor = '';
        setHoveredSpecies(null);
      });

      map.on('mouseenter', 'kisahomi-sites-dot', (e) => {
        map.getCanvas().style.cursor = 'pointer';
        const feat = e.features?.[0];
        if (!feat) return;
        const props = feat.properties;
        setHoveredSpecies(null);
        setHoveredSite({
          name: String(props.name || ''),
          manager: String(props.manager || ''),
          role: String(props.role || ''),
        });
      });

      map.on('mouseleave', 'kisahomi-sites-dot', () => {
        map.getCanvas().style.cursor = '';
        setHoveredSite(null);
      });

      map.on('mouseenter', 'clusters', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'clusters', () => {
        map.getCanvas().style.cursor = '';
      });

      map.on('click', 'clusters', async (e) => {
        const features = map.queryRenderedFeatures(e.point, { layers: ['clusters'] });
        const clusterId = features[0]?.properties?.cluster_id;
        const source = map.getSource('codex-species') as maplibregl.GeoJSONSource | undefined;
        if (!source || clusterId === undefined) return;
        const zoom = await source.getClusterExpansionZoom(clusterId);
        const geom = features[0].geometry as { type: 'Point'; coordinates: [number, number] };
        map.easeTo({
          center: geom.coordinates,
          zoom: zoom + 0.6,
        });
      });

      map.on('click', 'species-points', (e) => {
        const props = e.features?.[0]?.properties;
        if (!props?.id) return;
        const found = itemsByIdRef.current.get(Number(props.id));
        if (found) setSelected(found);
      });
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, mode === 'table']);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || mode === 'table') return;
    if (map.isStyleLoaded()) {
      if (mode === '3d') {
        map.setTerrain({ source: 'terrainDem', exaggeration: 1.8 });
        map.easeTo({ pitch: 58, bearing: -18, duration: 900 });
      } else {
        map.setTerrain(null);
        map.easeTo({ pitch: 0, bearing: 0, duration: 900 });
      }
    }
  }, [mode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const src = map.getSource('codex-species') as maplibregl.GeoJSONSource | undefined;
    if (src) src.setData(speciesGeoJson);
  }, [speciesGeoJson]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const src = map.getSource('kisahomi-sites') as maplibregl.GeoJSONSource | undefined;
    if (src) src.setData(sitesGeoJson);
  }, [sitesGeoJson]);

  function flyToRegion(key: string) {
    const target = COUNTY_CENTERS[key];
    if (!target) return;
    if (mode === 'table') setMode('3d');
    setTimeout(() => {
      mapRef.current?.flyTo({
        center: [target.lng, target.lat],
        zoom: target.zoom,
        pitch: mode === '2d' ? 0 : 60,
        bearing: mode === '2d' ? 0 : -15,
        duration: 1400,
      });
    }, 80);
  }

  function flyToSpecies(item: CodexItem) {
    setSelected(item);
    if (mode !== 'table' && mapRef.current) {
      const [lng, lat] = computeCoords(item);
      mapRef.current.flyTo({
        center: [lng, lat],
        zoom: 12.2,
        pitch: mode === '3d' ? 62 : 0,
        duration: 1200,
      });
    }
  }

  const pageSize = 24;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pagedItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <Link
            href="/academy"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-kisahomi-muted hover:text-kisahomi-forest"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to KISAHOMI Academy
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-bold text-kisahomi-forest sm:text-4xl">
            Luoland Heritage Codex — Realistic 3D &amp; 2D Nyanza Atlas
          </h1>
          <p className="mt-1 text-sm text-kisahomi-muted">
            Hover over any pinned species on the satellite map to view its uncropped photo and full
            description in the preview card, or click to open the complete dossier.
          </p>
        </div>

        <div className="inline-flex rounded-2xl border border-kisahomi-forest/15 bg-white p-1 shadow-sm">
          {(
            [
              { id: '3d', label: '3D Satellite', icon: Globe },
              { id: '2d', label: '2D Satellite', icon: MapIcon },
              { id: 'table', label: 'Table View', icon: TableIcon },
            ] as { id: ViewMode; label: string; icon: typeof Globe }[]
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  mode === tab.id
                    ? 'bg-kisahomi-forest text-kisahomi-cream'
                    : 'text-kisahomi-muted hover:text-kisahomi-forest'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Controls */}
      <div className="mt-6 space-y-3 rounded-2xl border border-kisahomi-forest/10 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-kisahomi-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search English name, nickname, scientific name, or use..."
              className="w-full rounded-xl border border-kisahomi-forest/20 py-2 pl-9 pr-3 text-sm outline-none focus:border-kisahomi-forest"
            />
          </div>

          <select
            value={kingdom}
            onChange={(e) => setKingdom(e.target.value)}
            className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold text-kisahomi-forest md:col-span-2"
          >
            <option value="All">All Kingdoms ({items.length})</option>
            {kingdoms.map(([k, count]) => (
              <option key={k} value={k}>
                {k} ({count})
              </option>
            ))}
          </select>

          <select
            value={county}
            onChange={(e) => setCounty(e.target.value)}
            className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold text-kisahomi-forest md:col-span-2"
          >
            <option value="All">All 4 Counties</option>
            <option value="Siaya">Siaya</option>
            <option value="Kisumu">Kisumu</option>
            <option value="Homa Bay">Homa Bay</option>
            <option value="Migori">Migori</option>
          </select>

          <select
            value={biome}
            onChange={(e) => setBiome(e.target.value)}
            className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold text-kisahomi-forest md:col-span-3"
          >
            <option value="All">All Habitats / Biomes</option>
            {biomes.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-kisahomi-forest/10 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-kisahomi-muted">
              <Compass className="h-3.5 w-3.5" />
              Fly To:
            </span>
            {Object.entries(COUNTY_CENTERS).map(([key, cfg]) => (
              <button
                key={key}
                type="button"
                onClick={() => flyToRegion(key)}
                className="rounded-lg bg-kisahomi-sand/80 px-2.5 py-1 text-xs font-semibold text-kisahomi-forest transition hover:bg-kisahomi-forest hover:text-kisahomi-cream"
              >
                {cfg.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-kisahomi-forest">
              <input
                type="checkbox"
                checked={showSites}
                onChange={(e) => setShowSites(e.target.checked)}
                className="accent-kisahomi-forest"
              />
              <Layers className="h-3.5 w-3.5 text-kisahomi-gold" />
              KISAHOMI Farm Sites
            </label>
            <span className="rounded-full bg-kisahomi-forest/10 px-2.5 py-0.5 text-xs font-bold text-kisahomi-forest">
              {filtered.length.toLocaleString()} shown
            </span>
          </div>
        </div>
      </div>

      {/* Main Viewport */}
      {loading ? (
        <div className="mt-6 flex h-[540px] items-center justify-center rounded-3xl border border-kisahomi-forest/15 bg-white text-sm text-kisahomi-muted">
          Loading verified species &amp; open-source photography...
        </div>
      ) : mode === 'table' ? (
        <div className="mt-6 overflow-hidden rounded-2xl border border-kisahomi-forest/15 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-kisahomi-forest/10 text-left text-sm">
              <thead className="bg-kisahomi-sand/70 text-xs font-semibold uppercase tracking-wider text-kisahomi-forest">
                <tr>
                  <th className="px-4 py-3">Photo</th>
                  <th className="px-4 py-3">Common Name &amp; Nicknames</th>
                  <th className="px-4 py-3">Scientific Name</th>
                  <th className="px-4 py-3">Kingdom</th>
                  <th className="px-4 py-3">County &amp; Habitat</th>
                  <th className="px-4 py-3 text-right">Dossier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kisahomi-forest/10">
                {pagedItems.map((item) => (
                  <tr key={item.i} className="hover:bg-kisahomi-cream/50">
                    <td className="px-4 py-2">
                      <SafeMediaImage
                        src={proxiedImage(item.img)}
                        alt={item.en}
                        className="h-14 w-16 rounded-lg border border-kisahomi-forest/10 bg-[#f7f3e9] object-contain p-0.5"
                      />
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-kisahomi-forest">
                      {item.en}
                      {item.nk && item.nk.length > 0 && (
                        <span className="block text-[11px] font-normal text-kisahomi-leaf">
                          Nicknames: {item.nk.join(', ')}
                        </span>
                      )}
                      <span className="block font-mono text-[10px] font-normal text-kisahomi-muted">
                        #{item.i}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 italic text-[#111f18]">{item.s}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold text-[#111f18]"
                        style={{ backgroundColor: `${KINGDOM_COLORS[item.c] || '#22c55e'}25` }}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: KINGDOM_COLORS[item.c] || '#22c55e' }}
                        />
                        {item.c}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-kisahomi-muted">
                      {item.p} &bull; {item.b}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => flyToSpecies(item)}
                        className="text-xs font-bold text-kisahomi-leaf hover:text-kisahomi-forest"
                      >
                        Inspect &rarr;
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-kisahomi-forest/10 px-4 py-3 text-xs text-kisahomi-muted">
            <span>
              Page {page} of {totalPages} ({filtered.length.toLocaleString()} records)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-kisahomi-forest/20 px-3 py-1 font-semibold text-kisahomi-forest disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-kisahomi-forest/20 px-3 py-1 font-semibold text-kisahomi-forest disabled:opacity-40"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {/* Map Container with Docked Top-Left Hover Preview Card (Zero Clipping, Zero Overlap) */}
          <div className="relative overflow-hidden rounded-3xl border border-kisahomi-forest/20 shadow-lg">
            <div ref={mapContainerRef} className="h-[600px] w-full bg-[#0c241b]" />

            {/* Docked Species Hover Card */}
            {hoveredSpecies && (
              <div className="pointer-events-none absolute left-4 top-4 z-30 flex max-h-[560px] w-80 max-w-[calc(100%-2rem)] flex-col overflow-hidden rounded-2xl border border-kisahomi-forest/20 bg-white shadow-2xl">
                <div className="relative flex h-44 w-full shrink-0 items-center justify-center bg-[#f7f3e9] p-2.5">
                  <SafeMediaImage
                    src={proxiedImage(hoveredSpecies.img)}
                    alt={hoveredSpecies.en}
                    className="max-h-full max-w-full rounded-lg object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setHoveredSpecies(null)}
                    aria-label="Close preview"
                    className="absolute right-2 top-2 rounded-full bg-kisahomi-forest/80 p-1 text-white hover:bg-kisahomi-forest"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-kisahomi-leaf">
                    {hoveredSpecies.c} &bull; {hoveredSpecies.p}
                  </p>
                  <h3 className="mt-0.5 font-serif text-base font-bold text-kisahomi-forest">
                    {hoveredSpecies.en}
                  </h3>
                  <p className="text-xs italic text-kisahomi-muted">{hoveredSpecies.s}</p>
                  {hoveredSpecies.nk && hoveredSpecies.nk.length > 0 && (
                    <p className="mt-0.5 text-[11px] font-medium text-kisahomi-leaf">
                      Also known as: {hoveredSpecies.nk.join(', ')}
                    </p>
                  )}
                  <p className="mt-2.5 text-xs leading-relaxed text-[#111f18]">
                    {hoveredSpecies.d || hoveredSpecies.t || hoveredSpecies.ec || hoveredSpecies.b}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelected(hoveredSpecies)}
                    className="mt-3 text-xs font-bold text-kisahomi-lake hover:text-kisahomi-forest"
                  >
                    Open Full Dossier &rarr;
                  </button>
                </div>
              </div>
            )}

            {/* Docked KISAHOMI Site Hover Card */}
            {hoveredSite && !hoveredSpecies && (
              <div className="pointer-events-none absolute left-4 top-4 z-30 w-72 rounded-2xl border border-kisahomi-gold/50 bg-white p-4 shadow-2xl">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-kisahomi-gold">
                      KISAHOMI Active Site
                    </p>
                    <h3 className="mt-0.5 font-serif text-base font-bold text-kisahomi-forest">
                      {hoveredSite.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHoveredSite(null)}
                    aria-label="Close site preview"
                    className="rounded-full p-1 text-kisahomi-muted hover:bg-kisahomi-sand"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-2 text-xs font-semibold text-kisahomi-leaf">
                  {hoveredSite.manager}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-kisahomi-muted">
                  {hoveredSite.role}
                </p>
              </div>
            )}
          </div>

          {/* Clean Legend Bar Below the Map (Never Covers Map or Popups) */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-kisahomi-forest px-5 py-3 text-xs text-kisahomi-cream shadow-sm">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="font-bold uppercase tracking-wider text-kisahomi-gold">
                {mode === '3d' ? '3D Satellite Terrain Active' : '2D Satellite Map Active'}
              </span>
              {Object.entries(KINGDOM_COLORS).map(([k, color]) => (
                <span key={k} className="inline-flex items-center gap-1.5 text-[11px]">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                  {k}
                </span>
              ))}
              <span className="inline-flex items-center gap-1.5 text-[11px]">
                <span className="h-2.5 w-2.5 rounded-full border-2 border-yellow-400 bg-kisahomi-forest" />
                KISAHOMI Sites
              </span>
            </div>
            <span className="text-[11px] text-kisahomi-cream/80">
              Click clusters to zoom &bull; Hover dots to preview &bull; Click dot for full dossier
            </span>
          </div>
        </div>
      )}

      {/* Species Dossier Slide-Over Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-lg flex-col bg-kisahomi-cream shadow-2xl">
            <div className="relative flex h-64 w-full shrink-0 items-center justify-center bg-[#f7f3e9] p-3">
              <SafeMediaImage
                src={proxiedImage(selected.img)}
                alt={selected.en}
                className="max-h-full max-w-full rounded-xl object-contain"
              />
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="absolute right-3 top-3 rounded-full bg-kisahomi-forest/85 p-2 text-white shadow hover:bg-kisahomi-forest"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="shrink-0 bg-kisahomi-forest px-5 py-4 text-kisahomi-cream">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-kisahomi-gold/90 px-2.5 py-0.5 text-[11px] font-bold text-[#111f18]">
                Codex #{selected.i} &bull; {selected.c}
              </span>
              <h2 className="mt-1.5 font-serif text-2xl font-bold">{selected.en}</h2>
              <p className="text-sm italic text-kisahomi-cream/90">{selected.s}</p>
              {selected.nk && selected.nk.length > 0 && (
                <p className="mt-0.5 text-xs text-kisahomi-gold">
                  Known nicknames: {selected.nk.join(', ')}
                </p>
              )}
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-sm">
              {selected.img_src && (
                <p className="text-[11px] text-kisahomi-muted">Photo credit: {selected.img_src}</p>
              )}

              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-kisahomi-forest shadow-sm">
                  <MapPin className="h-3.5 w-3.5 text-kisahomi-leaf" />
                  {(selected.cs || [selected.p]).join(', ')}
                </span>
                {selected.b && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-kisahomi-lake shadow-sm">
                    <Sprout className="h-3.5 w-3.5" />
                    {selected.b}
                  </span>
                )}
              </div>

              {selected.d && (
                <div className="rounded-2xl bg-white p-4 shadow-sm">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                    Botanical / Ecological Description
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-[#111f18]">{selected.d}</p>
                </div>
              )}

              {selected.t && (
                <div className="rounded-2xl bg-white p-4 shadow-sm">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                    Traditional Use &amp; Local Heritage
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-[#111f18]">{selected.t}</p>
                </div>
              )}

              {selected.ag && (
                <div className="rounded-2xl bg-white p-4 shadow-sm">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                    Agronomic &amp; Cultivation Guide
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-[#111f18]">{selected.ag}</p>
                </div>
              )}

              {selected.ph && (
                <div className="rounded-2xl bg-white p-4 shadow-sm">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                    Phytochemical Profile
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-[#111f18]">{selected.ph}</p>
                </div>
              )}

              {selected.ec && (
                <div className="rounded-2xl bg-white p-4 shadow-sm">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                    Ecological Role
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-[#111f18]">{selected.ec}</p>
                </div>
              )}

              {selected.sd && (
                <div className="rounded-2xl bg-white p-4 shadow-sm">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                    Seed &amp; Propagation Notes
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-[#111f18]">{selected.sd}</p>
                </div>
              )}

              {selected.mk && (
                <div className="rounded-2xl bg-white p-4 shadow-sm">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                    Market Intelligence
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-[#111f18]">{selected.mk}</p>
                </div>
              )}

              <div className="pt-2">
                <Link href="/shop" className="kisahomi-btn-primary w-full">
                  Explore Seedlings &amp; Produce in KISAHOMI Shop
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
