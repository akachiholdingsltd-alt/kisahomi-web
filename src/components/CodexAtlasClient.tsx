'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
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
  c: string; // Flora, Birds, Mammals, Fish, Snakes, Reptiles
  l: string; // Luo name
  s: string; // Scientific name
  u: string; // Family / subtitle
  p: string; // Primary county
  cs: string[]; // Counties
  b: string; // Biome
  jx: number;
  jz: number;
  d: string; // Description
  t: string; // Traditional use
  ph: string; // Phytochemical profile
  ag: string; // Agronomic guide
  mk: string; // Market intelligence
  ec: string; // Ecological role
  sd: string; // Seed propagation
}

type ViewMode = '3d' | '2d' | 'table';

const COUNTY_CENTERS: Record<string, { lng: number; lat: number; zoom: number; label: string }> = {
  Basin: { lng: 34.48, lat: -0.35, zoom: 8.6, label: 'Four-County Basin' },
  Ogero: { lng: 34.405, lat: 0.088, zoom: 13.4, label: 'KISAHOMI HQ (Ogero)' },
  Siaya: { lng: 34.2894, lat: 0.0606, zoom: 10.6, label: 'Siaya' },
  Kisumu: { lng: 34.75, lat: -0.1, zoom: 10.6, label: 'Kisumu' },
  'Homa Bay': { lng: 34.45, lat: -0.5167, zoom: 10.4, label: 'Homa Bay' },
  Migori: { lng: 34.4711, lat: -1.0667, zoom: 10.4, label: 'Migori' },
};

const KISAHOMI_GPS_SITES = [
  {
    name: 'KISAHOMI HQ (OGERO)',
    role: '30 ac — Processing, Demo & Training HQ (Excluded from cultivated totals)',
    manager: 'Mr. Audi',
    lng: 34.405,
    lat: 0.088,
    kind: 'hq',
  },
  {
    name: 'WPF Farm (Mutumbu)',
    role: '0.250 ac — Akachi Block',
    manager: 'Ezekiel',
    lng: 34.432,
    lat: 0.068,
    kind: 'akachi',
  },
  {
    name: "Orango's Farm (Ahono)",
    role: '0.125 ac — Akachi Block',
    manager: 'Victor',
    lng: 34.382,
    lat: 0.072,
    kind: 'akachi',
  },
  {
    name: 'Nyar-Kisii Farm (Ahono)',
    role: '0.250 ac — Akachi Block',
    manager: 'Moraa',
    lng: 34.374,
    lat: 0.064,
    kind: 'akachi',
  },
  {
    name: 'Yala Township Primary School',
    role: '0.250 ac — Buzzing Safari 2026 Pilot',
    manager: 'Mr. Odinga',
    lng: 34.536,
    lat: 0.094,
    kind: 'school',
  },
  {
    name: 'Echo-Fruits Farm (Abom, Bondo)',
    role: '2.870 ac — Outgrower Partner',
    manager: 'Hilary',
    lng: 34.252,
    lat: -0.078,
    kind: 'outgrower',
  },
  {
    name: "Regina's Farm (Gombe, Bondo)",
    role: '1.730 ac — Outgrower Partner',
    manager: 'Grivine',
    lng: 34.298,
    lat: -0.115,
    kind: 'outgrower',
  },
  {
    name: "Dorcas's Farm (Uriri, Migori)",
    role: '1.000 ac — Outgrower Partner',
    manager: 'Dorcas',
    lng: 34.482,
    lat: -0.962,
    kind: 'outgrower',
  },
  {
    name: "Dorothy's Farm (Uriri, Migori)",
    role: '0.500 ac — Outgrower Partner',
    manager: 'Dorothy',
    lng: 34.462,
    lat: -0.985,
    kind: 'outgrower',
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
          item.l.toLowerCase().includes(q) ||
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

  // Build GeoJSON for species pins
  const speciesGeoJson = useMemo(() => {
    return {
      type: 'FeatureCollection' as const,
      features: filtered.map((item) => {
        const [lng, lat] = computeCoords(item);
        return {
          type: 'Feature' as const,
          properties: {
            id: item.i,
            luo: item.l,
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
    if (mode === 'table' || !mapContainerRef.current) return;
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
          'circle-radius': 6.5,
          'circle-stroke-width': 1.8,
          'circle-stroke-color': '#ffffff',
        },
      });

      // KISAHOMI active farm sites layer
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

      map.addLayer({
        id: 'kisahomi-sites-dot',
        type: 'circle',
        source: 'kisahomi-sites',
        paint: {
          'circle-radius': 7.5,
          'circle-color': '#133f2f',
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#facc15',
        },
      });

      map.on('click', 'clusters', async (e) => {
        const features = map.queryRenderedFeatures(e.point, { layers: ['clusters'] });
        const clusterId = features[0]?.properties?.cluster_id;
        const source = map.getSource('codex-species') as maplibregl.GeoJSONSource | undefined;
        if (!source || clusterId === undefined) return;
        const zoom = await source.getClusterExpansionZoom(clusterId);
        const geom = features[0].geometry as { type: 'Point'; coordinates: [number, number] };
        map.easeTo({
          center: geom.coordinates as [number, number],
          zoom: zoom + 0.5,
        });
      });

      map.on('click', 'species-points', (e) => {
        const props = e.features?.[0]?.properties;
        if (!props?.id) return;
        const found = itemsByIdRef.current.get(Number(props.id));
        if (found) setSelected(found);
      });

      map.on('click', 'kisahomi-sites-dot', (e) => {
        const feat = e.features?.[0];
        if (!feat) return;
        const props = feat.properties;
        const geom = feat.geometry as { type: 'Point'; coordinates: [number, number] };
        new maplibregl.Popup({ offset: 14 })
          .setLngLat(geom.coordinates as [number, number])
          .setHTML(
            `<div style="font-family:sans-serif;padding:4px 2px;max-width:220px">
              <strong style="color:#133f2f;font-size:13px">${props.name}</strong>
              <p style="margin:4px 0 2px;font-size:11px;color:#3b7241;font-weight:600">Lead: ${props.manager}</p>
              <p style="margin:0;font-size:11px;color:#4d6157">${props.role}</p>
            </div>`
          )
          .addTo(map);
      });

      ['clusters', 'species-points', 'kisahomi-sites-dot'].forEach((layerId) => {
        map.on('mouseenter', layerId, () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', layerId, () => {
          map.getCanvas().style.cursor = '';
        });
      });
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, mode === 'table']);

  // Smoothly toggle 3D terrain pitch vs 2D top-down satellite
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

  // Sync filtered GeoJSON onto live map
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
      {/* Header */}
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
            Explore {items.length.toLocaleString()} documented Lake Victoria Basin species and active
            KISAHOMI regenerative farm sites over real satellite terrain.
          </p>
        </div>

        {/* Tri-Mode Switcher */}
        <div className="inline-flex rounded-2xl border border-kisahomi-forest/15 bg-white p-1 shadow-xs">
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

      {/* Controls Bar */}
      <div className="mt-6 space-y-3 rounded-2xl border border-kisahomi-forest/10 bg-white p-4 shadow-xs">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-kisahomi-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Dholuo name, scientific name, use, crop..."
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

        {/* Camera Quick-Fly + Layer Toggle */}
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
          Loading 1,087 species from the Luoland Heritage Codex...
        </div>
      ) : mode === 'table' ? (
        <div className="mt-6 overflow-hidden rounded-2xl border border-kisahomi-forest/15 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-kisahomi-forest/10 text-left text-sm">
              <thead className="bg-kisahomi-sand/70 text-xs font-semibold uppercase tracking-wider text-kisahomi-forest">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Dholuo Name</th>
                  <th className="px-4 py-3">Scientific Name</th>
                  <th className="px-4 py-3">Kingdom</th>
                  <th className="px-4 py-3">Primary County</th>
                  <th className="px-4 py-3">Habitat</th>
                  <th className="px-4 py-3 text-right">Dossier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kisahomi-forest/10">
                {pagedItems.map((item) => (
                  <tr key={item.i} className="hover:bg-kisahomi-cream/50">
                    <td className="px-4 py-2.5 font-mono text-xs text-kisahomi-muted">{item.i}</td>
                    <td className="px-4 py-2.5 font-semibold text-kisahomi-forest">{item.l}</td>
                    <td className="px-4 py-2.5 italic text-kisahomi-ink">{item.s}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold text-kisahomi-ink"
                        style={{ backgroundColor: `${KINGDOM_COLORS[item.c] || '#22c55e'}25` }}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: KINGDOM_COLORS[item.c] || '#22c55e' }}
                        />
                        {item.c}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-kisahomi-muted">{item.p}</td>
                    <td className="px-4 py-2.5 text-xs text-kisahomi-muted">{item.b}</td>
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
        <div className="relative mt-6 overflow-hidden rounded-3xl border border-kisahomi-forest/20 shadow-lg">
          <div ref={mapContainerRef} className="h-[580px] w-full bg-[#0c241b]" />

          {/* Legend overlay */}
          <div className="pointer-events-none absolute bottom-4 left-4 rounded-2xl bg-kisahomi-forest/90 px-4 py-3 text-xs text-kisahomi-cream shadow-lg backdrop-blur">
            <p className="font-bold uppercase tracking-wider text-kisahomi-gold">
              {mode === '3d' ? '3D Satellite Terrain Active' : '2D Satellite Map Active'}
            </p>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
              {Object.entries(KINGDOM_COLORS).map(([k, color]) => (
                <span key={k} className="inline-flex items-center gap-1 text-[11px]">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                  {k}
                </span>
              ))}
              <span className="inline-flex items-center gap-1 text-[11px]">
                <span className="h-2.5 w-2.5 rounded-full border-2 border-yellow-400 bg-kisahomi-forest" />
                KISAHOMI Sites
              </span>
            </div>
            <p className="mt-1.5 text-[10px] text-kisahomi-cream/75">
              Drag to pan &bull; Right-drag (or Ctrl+drag) to rotate/tilt &bull; Click any dot for
              full species dossier
            </p>
          </div>
        </div>
      )}

      {/* Species Dossier Slide-Over Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-lg flex-col bg-kisahomi-cream shadow-2xl">
            <div className="flex items-start justify-between border-b border-kisahomi-forest/15 bg-kisahomi-forest p-5 text-kisahomi-cream">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-kisahomi-gold/20 px-2.5 py-0.5 text-[11px] font-bold text-kisahomi-gold">
                  Codex #{selected.i} &bull; {selected.c}
                </span>
                <h2 className="mt-2 font-serif text-2xl font-bold">{selected.l}</h2>
                <p className="text-sm italic text-kisahomi-cream/85">{selected.s}</p>
                {selected.u && (
                  <p className="mt-0.5 text-xs text-kisahomi-cream/70">{selected.u}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-kisahomi-cream/80 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-sm">
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-kisahomi-forest shadow-xs">
                  <MapPin className="h-3.5 w-3.5 text-kisahomi-leaf" />
                  {(selected.cs || [selected.p]).join(', ')}
                </span>
                {selected.b && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-kisahomi-lake shadow-xs">
                    <Sprout className="h-3.5 w-3.5" />
                    {selected.b}
                  </span>
                )}
              </div>

              {selected.d && (
                <div className="rounded-2xl bg-white p-4 shadow-xs">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                    Botanical / Ecological Description
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-kisahomi-ink">{selected.d}</p>
                </div>
              )}

              {selected.t && (
                <div className="rounded-2xl bg-white p-4 shadow-xs">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                    Traditional Luo Use &amp; Heritage
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-kisahomi-ink">{selected.t}</p>
                </div>
              )}

              {selected.ag && (
                <div className="rounded-2xl bg-white p-4 shadow-xs">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                    Agronomic &amp; Cultivation Guide
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-kisahomi-ink">{selected.ag}</p>
                </div>
              )}

              {selected.ph && (
                <div className="rounded-2xl bg-white p-4 shadow-xs">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                    Phytochemical Profile
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-kisahomi-ink">{selected.ph}</p>
                </div>
              )}

              {selected.ec && (
                <div className="rounded-2xl bg-white p-4 shadow-xs">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                    Ecological Role
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-kisahomi-ink">{selected.ec}</p>
                </div>
              )}

              {selected.sd && (
                <div className="rounded-2xl bg-white p-4 shadow-xs">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                    Seed &amp; Propagation Notes
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-kisahomi-ink">{selected.sd}</p>
                </div>
              )}

              {selected.mk && (
                <div className="rounded-2xl bg-white p-4 shadow-xs">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                    Market Intelligence
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-kisahomi-ink">{selected.mk}</p>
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
