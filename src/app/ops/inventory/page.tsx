'use client';

import { useEffect, useState } from 'react';
import {
  Boxes,
  Sprout,
  AlertTriangle,
  Plus,
  Minus,
  Truck,
  Trash2,
  ShieldCheck,
  TrendingUp,
  CheckCircle2,
  Building2,
  ClipboardCheck,
  Camera,
  Lock,
} from 'lucide-react';
import { compressImageToWebP } from '@/lib/compress-image';

interface SiteOption {
  code: string;
  name: string;
  isSeedCentre: boolean;
  managerName?: string;
}

interface InventoryItem {
  id: string;
  site_code: string;
  site_name: string;
  item_code: string;
  item_name: string;
  item_category: string;
  quantity: number;
  unit: string;
  min_threshold: number;
  notes: string | null;
  updated_by_email: string;
  updated_at: string;
}

interface InventoryLog {
  id: string;
  site_code: string;
  item_name: string;
  action_type: string;
  qty_delta: number;
  destination: string | null;
  reason: string | null;
  actor_email: string;
  actor_role: string;
  created_at: string;
}

interface OtherCrop {
  id: string;
  site_code: string;
  site_name: string;
  crop_name: string;
  variety_or_notes: string | null;
  estimated_qty: number;
  unit: string;
  acreage: number | null;
  expected_harvest_date: string | null;
  logged_by_email: string;
  created_at: string;
}

interface CropCluster {
  crop_name: string;
  total_qty: number;
  unit: string;
  site_count: number;
  sites: string[];
  total_acreage: number;
}

interface DailyActivityLog {
  id: string;
  site_code: string;
  site_name: string;
  log_date: string;
  worker_name: string;
  activities_summary: string;
  notes: string | null;
  status: 'open' | 'closed';
  evidence_image_url: string | null;
  evidence_caption: string | null;
  opened_by_email: string;
  closed_by_email: string | null;
  closed_at: string | null;
  created_at: string;
}

interface FarmIssue {
  id: string;
  site_code: string;
  site_name: string;
  category: string;
  severity: string;
  title: string;
  description: string;
  status: string;
  reported_by_email: string;
  resolved_by_email: string | null;
  created_at: string;
}

export default function OpsInventoryPage() {
  const [tab, setTab] = useState<'inventory' | 'other_crops' | 'daily_logs' | 'issues'>('inventory');
  const [loading, setLoading] = useState(true);
  const [isManagement, setIsManagement] = useState(false);
  const [appRole, setAppRole] = useState('');
  const [sites, setSites] = useState<SiteOption[]>([]);
  const [selectedSite, setSelectedSite] = useState<string>('ALL');

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [logs, setLogs] = useState<InventoryLog[]>([]);
  const [otherCrops, setOtherCrops] = useState<OtherCrop[]>([]);
  const [cropClusters, setCropClusters] = useState<CropCluster[]>([]);
  const [issues, setIssues] = useState<FarmIssue[]>([]);
  const [dailyLogs, setDailyLogs] = useState<DailyActivityLog[]>([]);

  // Daily Activity Log Form
  const [dlSite, setDlSite] = useState('KSH-AK-WPF');
  const [dlDate, setDlDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dlWorker, setDlWorker] = useState('');
  const [dlSummary, setDlSummary] = useState('');
  const [dlNotes, setDlNotes] = useState('');
  const [dlPhoto, setDlPhoto] = useState<{ dataUrl: string; sizeKb: number; caption: string } | null>(null);
  const [evidenceMap, setEvidenceMap] = useState<Record<string, { dataUrl: string; sizeKb: number; caption: string }>>({});

  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Add Inventory Item Form
  const [invSite, setInvSite] = useState('KSH-AK-WPF');
  const [invCategory, setInvCategory] = useState('seedling');
  const [invName, setInvName] = useState('');
  const [invCode, setInvCode] = useState('');
  const [invQty, setInvQty] = useState('');
  const [invUnit, setInvUnit] = useState('seedlings');
  const [invNotes, setInvNotes] = useState('');

  // Inline Movement Modal / Panel
  const [activeMove, setActiveMove] = useState<{
    item: InventoryItem;
    action: 'add_in' | 'farm_dispatch' | 'deduct';
  } | null>(null);
  const [moveQty, setMoveQty] = useState('');
  const [moveDest, setMoveDest] = useState('');
  const [moveReason, setMoveReason] = useState('');

  // Other Crop Form
  const [ocSite, setOcSite] = useState('KSH-AK-WPF');
  const [ocName, setOcName] = useState('');
  const [ocVariety, setOcVariety] = useState('');
  const [ocQty, setOcQty] = useState('');
  const [ocUnit, setOcUnit] = useState('kg');
  const [ocAcreage, setOcAcreage] = useState('');
  const [ocHarvest, setOcHarvest] = useState('');

  // Farm Issue Form
  const [isSite, setIsSite] = useState('KSH-AK-WPF');
  const [isCategory, setIsCategory] = useState('pest_disease');
  const [isSeverity, setIsSeverity] = useState('medium');
  const [isTitle, setIsTitle] = useState('');
  const [isDesc, setIsDesc] = useState('');

  async function loadAll() {
    try {
      const res = await fetch('/api/v1/ops/site-inventory');
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setErr(d.error || 'Could not load site inventory.');
        return;
      }
      const d = await res.json();
      setItems(d.items || []);
      setLogs(d.logs || []);
      setOtherCrops(d.otherCrops || []);
      setCropClusters(d.cropClusters || []);
      setIssues(d.issues || []);
      setDailyLogs(d.dailyLogs || []);
      const loadedSites: SiteOption[] = d.sites || [];
      const defaultSite = loadedSites.find((s) => s.code === dlSite) || loadedSites[0];
      if (defaultSite?.managerName) {
        setDlWorker(defaultSite.managerName);
      } else if (d.displayName && !dlWorker) {
        setDlWorker(d.displayName);
      }
      setIsManagement(Boolean(d.isManagement));
      setAppRole(d.appRole || '');
      setSites(d.sites || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function getSiteName(code: string) {
    return sites.find((s) => s.code === code)?.name || code;
  }

  async function handleAddInventory(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const autoCode =
        invCode.trim().toUpperCase() ||
        `KSH-${invCategory.slice(0, 3).toUpperCase()}-${invName
          .replace(/[^a-zA-Z0-9]/g, '')
          .slice(0, 5)
          .toUpperCase()}`;

      const res = await fetch('/api/v1/ops/site-inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'inventory_item',
          site_code: invSite,
          site_name: getSiteName(invSite),
          item_code: autoCode,
          item_name: invName,
          item_category: invCategory,
          quantity: Number(invQty || 0),
          unit: invUnit,
          notes: invNotes || null,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || 'Failed to add item.');
        return;
      }
      setInvName('');
      setInvCode('');
      setInvQty('');
      setInvNotes('');
      setMsg(`Logged ${d.item.item_name} into ${d.item.site_name}.`);
      await loadAll();
    } finally {
      setBusy(false);
    }
  }

  async function handleMovementSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeMove) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch('/api/v1/ops/site-inventory', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: activeMove.item.id,
          action: activeMove.action,
          qty: Number(moveQty || 0),
          destination: moveDest || null,
          reason: moveReason || null,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || 'Movement failed.');
        return;
      }
      setActiveMove(null);
      setMoveQty('');
      setMoveDest('');
      setMoveReason('');
      setMsg(`Inventory updated. New balance: ${d.quantity} ${activeMove.item.unit}.`);
      await loadAll();
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteItem(id: string, kind: 'inventory_item' | 'other_crop') {
    if (!confirm('Permanently delete this entry?')) return;
    const res = await fetch(`/api/v1/ops/site-inventory?kind=${kind}&id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setMsg('Entry deleted.');
      await loadAll();
    } else {
      const d = await res.json().catch(() => ({}));
      setErr(d.error || 'Delete failed.');
    }
  }

  async function handleAddOtherCrop(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch('/api/v1/ops/site-inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'other_crop',
          site_code: ocSite,
          site_name: getSiteName(ocSite),
          crop_name: ocName,
          variety_or_notes: ocVariety || null,
          estimated_qty: Number(ocQty || 0),
          unit: ocUnit,
          acreage: ocAcreage ? Number(ocAcreage) : null,
          expected_harvest_date: ocHarvest || null,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || 'Could not log crop.');
        return;
      }
      setOcName('');
      setOcVariety('');
      setOcQty('');
      setOcAcreage('');
      setOcHarvest('');
      setMsg(`Logged ${d.crop.crop_name} for Market Demand Cluster tracking.`);
      await loadAll();
    } finally {
      setBusy(false);
    }
  }

  async function handleReportIssue(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch('/api/v1/ops/site-inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'farm_issue',
          site_code: isSite,
          site_name: getSiteName(isSite),
          category: isCategory,
          severity: isSeverity,
          title: isTitle,
          description: isDesc,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || 'Could not report issue.');
        return;
      }
      setIsTitle('');
      setIsDesc('');
      setMsg('Farm issue reported and live notification sent to KISAHOMI Management.');
      await loadAll();
    } finally {
      setBusy(false);
    }
  }

  async function handleOpenDailyLog(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch('/api/v1/ops/site-inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'daily_activity_log',
          site_code: dlSite,
          site_name: getSiteName(dlSite),
          log_date: dlDate,
          worker_name: dlWorker || 'Farm Hand / Manager',
          activities_summary: dlSummary,
          notes: dlNotes || null,
          evidence_image_data_url: dlPhoto?.dataUrl || null,
          evidence_caption: dlPhoto?.caption || null,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || 'Could not open daily log.');
        return;
      }
      const closedNow = Boolean(dlPhoto?.dataUrl);
      setDlSummary('');
      setDlNotes('');
      setDlPhoto(null);
      setMsg(
        closedNow
          ? 'Daily activity log saved with photo evidence and closed.'
          : 'Daily activity log opened (awaiting farm status photo to close).'
      );
      await loadAll();
    } finally {
      setBusy(false);
    }
  }

  async function handleSelectFormPhoto(file: File | null) {
    if (!file) {
      setDlPhoto(null);
      return;
    }
    setErr(null);
    try {
      const { dataUrl, sizeKb } = await compressImageToWebP(file, 1200, 0.76);
      setDlPhoto({ dataUrl, sizeKb, caption: dlPhoto?.caption || '' });
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Could not process image.');
    }
  }

  async function handleSelectEvidencePhoto(logId: string, file: File | null) {
    if (!file) return;
    setErr(null);
    try {
      const { dataUrl, sizeKb } = await compressImageToWebP(file, 1200, 0.76);
      setEvidenceMap((prev) => ({
        ...prev,
        [logId]: { dataUrl, sizeKb, caption: prev[logId]?.caption || '' },
      }));
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Could not process image.');
    }
  }

  async function handleCloseDailyLog(logId: string) {
    const ev = evidenceMap[logId];
    if (!ev?.dataUrl) {
      setErr('Photo evidence is mandatory: please attach a current farm status photo first.');
      return;
    }
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch('/api/v1/ops/site-inventory', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'close_daily_activity_log',
          id: logId,
          evidence_image_data_url: ev.dataUrl,
          evidence_caption: ev.caption || null,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || 'Could not close daily log.');
        return;
      }
      setEvidenceMap((prev) => {
        const next = { ...prev };
        delete next[logId];
        return next;
      });
      setMsg('Farm status photo saved (compressed WebP) and Daily Activity Log closed.');
      await loadAll();
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateIssueStatus(id: string, status: string) {
    const res = await fetch('/api/v1/ops/site-inventory', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'farm_issue', id, status }),
    });
    if (res.ok) {
      setMsg(`Issue marked as ${status.replace('_', ' ')}.`);
      await loadAll();
    }
  }

  const seedCentres = sites.filter((s) => s.isSeedCentre);
  const filteredItems =
    selectedSite === 'ALL' ? items : items.filter((i) => i.site_code === selectedSite);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header & Role Rights Banner */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
            Seed Centres, Site Inventory &amp; Market Demand Hub
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest sm:text-3xl">
            Site Inventory, Other Crops &amp; Farm Issues
          </h1>
          <p className="mt-1 text-xs text-kisahomi-muted">
            Manage crops, seeds, seedlings, livestock, and bio-inputs across WPF, Orango&apos;s Farm, KISAHOMI HQ, and all outgrower sites.
          </p>
        </div>

        <div
          className={`rounded-2xl border px-4 py-2.5 text-xs ${
            isManagement
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
              : 'border-amber-300 bg-amber-50 text-amber-950'
          }`}
        >
          <p className="flex items-center gap-1.5 font-bold">
            <ShieldCheck className="h-4 w-4" />
            {isManagement ? 'Super Admin / Management Full Rights' : 'Farm Manager Access'}
          </p>
          <p className="mt-0.5 text-[11px] opacity-90">
            {isManagement
              ? 'Add, Deduct, Dispatch, Resolve Issues & Delete across every site.'
              : `Role (${appRole.replaceAll('_', ' ')}): Log In stock, Dispatch from farm, Log other crops & Report issues.`}
          </p>
        </div>
      </div>

      {/* 3 Main Seed & Seedling Centres Spotlight */}
      <div className="grid gap-3 sm:grid-cols-3">
        {seedCentres.map((centre) => {
          const count = items.filter((i) => i.site_code === centre.code).length;
          const active = selectedSite === centre.code;
          return (
            <button
              key={centre.code}
              type="button"
              onClick={() => setSelectedSite(active ? 'ALL' : centre.code)}
              className={`rounded-2xl border p-4 text-left transition ${
                active
                  ? 'border-kisahomi-forest bg-kisahomi-forest text-white shadow-md'
                  : 'border-kisahomi-forest/15 bg-white text-kisahomi-forest hover:border-kisahomi-leaf'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    active ? 'bg-kisahomi-gold text-kisahomi-ink' : 'bg-emerald-100 text-emerald-900'
                  }`}
                >
                  <Building2 className="h-3 w-3" /> Main Seed &amp; Seedling Centre
                </span>
                <span className="font-mono text-[10px] opacity-80">{centre.code}</span>
              </div>
              <p className="mt-2 font-serif text-base font-bold">{centre.name}</p>
              <p className={`mt-1 text-xs ${active ? 'text-kisahomi-cream/90' : 'text-kisahomi-muted'}`}>
                {count} active inventory line{count === 1 ? '' : 's'} • Tap to {active ? 'show all sites' : 'filter'}
              </p>
            </button>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-kisahomi-forest/15 pb-3">
        <button
          type="button"
          onClick={() => setTab('inventory')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            tab === 'inventory'
              ? 'bg-kisahomi-forest text-white'
              : 'bg-white text-kisahomi-forest hover:bg-kisahomi-sand'
          }`}
        >
          <Boxes className="h-4 w-4" /> Site Inventory ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('other_crops')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            tab === 'other_crops'
              ? 'bg-kisahomi-forest text-white'
              : 'bg-white text-kisahomi-forest hover:bg-kisahomi-sand'
          }`}
        >
          <Sprout className="h-4 w-4" /> Other Crops &amp; Market Demand ({otherCrops.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('daily_logs')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            tab === 'daily_logs'
              ? 'bg-kisahomi-forest text-white'
              : 'bg-white text-kisahomi-forest hover:bg-kisahomi-sand'
          }`}
        >
          <ClipboardCheck className="h-4 w-4" /> Daily Activity Log (
          {dailyLogs.filter((l) => l.status === 'open').length} open)
        </button>
        <button
          type="button"
          onClick={() => setTab('issues')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            tab === 'issues'
              ? 'bg-kisahomi-forest text-white'
              : 'bg-white text-kisahomi-forest hover:bg-kisahomi-sand'
          }`}
        >
          <AlertTriangle className="h-4 w-4" /> Farm Issue Reports (
          {issues.filter((i) => i.status !== 'resolved').length} open)
        </button>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-900">
          {err}
        </div>
      )}

      {loading ? (
        <div className="kisahomi-card p-8 text-center text-xs text-kisahomi-muted">
          Loading site inventory data...
        </div>
      ) : tab === 'inventory' ? (
        <div className="space-y-6">
          {/* Add New Item Form */}
          <form onSubmit={handleAddInventory} className="kisahomi-card space-y-4 p-5">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Log New Crop, Seedling, Seed, Animal or Bio-Input to a Site
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Site / Seed Centre *</label>
                <select
                  value={invSite}
                  onChange={(e) => setInvSite(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                >
                  {sites.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.isSeedCentre ? '★ ' : ''}
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Category *</label>
                <select
                  value={invCategory}
                  onChange={(e) => setInvCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                >
                  <option value="seedling">Seedlings</option>
                  <option value="seed">Seeds</option>
                  <option value="crop">Harvested Crop / Produce</option>
                  <option value="livestock">Livestock / Animals / Apiary</option>
                  <option value="bio_input">Bio-Input / Vermicompost / Foliar</option>
                  <option value="other">Other Farm Inputs / Potting Bags</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Item Name *</label>
                <input
                  type="text"
                  required
                  value={invName}
                  onChange={(e) => setInvName(e.target.value)}
                  placeholder="e.g., Hibiscus Seedlings / Improved Kienyeji"
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">KSH Code (Optional)</label>
                <input
                  type="text"
                  value={invCode}
                  onChange={(e) => setInvCode(e.target.value)}
                  placeholder="Auto-generated if blank"
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Quantity *</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={invQty}
                  onChange={(e) => setInvQty(e.target.value)}
                  placeholder="e.g., 2000"
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Unit *</label>
                <select
                  value={invUnit}
                  onChange={(e) => setInvUnit(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                >
                  <option value="seedlings">Seedlings</option>
                  <option value="kg">Kilograms (kg)</option>
                  <option value="grams">Grams (g)</option>
                  <option value="litres">Litres (L)</option>
                  <option value="ml">Millilitres (ml)</option>
                  <option value="animals">Animals / Birds</option>
                  <option value="hives">Beehives</option>
                  <option value="bags">Bags / Crates</option>
                  <option value="trays">Trays</option>
                  <option value="units">Units</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-kisahomi-forest">Notes (Optional)</label>
                <input
                  type="text"
                  value={invNotes}
                  onChange={(e) => setInvNotes(e.target.value)}
                  placeholder="Batch quality, nursery bed, age, etc."
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>
            <button type="submit" disabled={busy} className="kisahomi-btn-primary text-xs">
              <Plus className="h-4 w-4" /> {busy ? 'Saving...' : 'Add Item to Site Inventory'}
            </button>
          </form>

          {/* Site Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-xl font-bold text-kisahomi-forest">
              Current Stock by Site ({filteredItems.length})
            </h2>
            <select
              value={selectedSite}
              onChange={(e) => setSelectedSite(e.target.value)}
              className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-1.5 text-xs font-semibold text-kisahomi-forest"
            >
              <option value="ALL">All Sites ({items.length})</option>
              {sites.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Movement Modal */}
          {activeMove && (
            <form
              onSubmit={handleMovementSubmit}
              className="rounded-2xl border-2 border-kisahomi-forest bg-amber-50/60 p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-base font-bold text-kisahomi-forest">
                  {activeMove.action === 'add_in'
                    ? 'Log In Additional Stock'
                    : activeMove.action === 'farm_dispatch'
                    ? 'Dispatch Stock from Farm'
                    : 'Management Stock Deduction'}{' '}
                  — {activeMove.item.item_name} ({activeMove.item.site_name})
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveMove(null)}
                  className="text-xs font-bold text-kisahomi-muted hover:text-kisahomi-forest"
                >
                  Cancel
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold text-kisahomi-forest">
                    Quantity ({activeMove.item.unit}) *
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    value={moveQty}
                    onChange={(e) => setMoveQty(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                  />
                </div>
                {activeMove.action === 'farm_dispatch' && (
                  <div>
                    <label className="block text-xs font-bold text-kisahomi-forest">Destination *</label>
                    <input
                      type="text"
                      required
                      value={moveDest}
                      onChange={(e) => setMoveDest(e.target.value)}
                      placeholder="e.g., KISAHOMI HQ / EchoFruits Farm"
                      className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                )}
                <div className={activeMove.action === 'farm_dispatch' ? '' : 'sm:col-span-2'}>
                  <label className="block text-xs font-bold text-kisahomi-forest">Reason / Reference</label>
                  <input
                    type="text"
                    value={moveReason}
                    onChange={(e) => setMoveReason(e.target.value)}
                    placeholder="e.g., Order fulfilment, germination batch, spoilage adjustment"
                    className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <button type="submit" disabled={busy} className="kisahomi-btn-primary text-xs">
                {busy ? 'Updating...' : 'Confirm Movement'}
              </button>
            </form>
          )}

          {/* Inventory List */}
          {filteredItems.length === 0 ? (
            <div className="kisahomi-card p-6 text-center text-xs text-kisahomi-muted">
              No inventory items logged for this site yet. Use the form above to add crops, seedlings, seeds, or animals.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filteredItems.map((item) => (
                <div key={item.id} className="kisahomi-card flex flex-col justify-between gap-3 p-4">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-kisahomi-sand px-2.5 py-0.5 text-[10px] font-bold uppercase text-kisahomi-forest">
                        {item.item_category.replace('_', ' ')}
                      </span>
                      <span className="font-mono text-[10px] text-kisahomi-muted">{item.item_code}</span>
                    </div>
                    <h3 className="mt-1.5 font-serif text-lg font-bold text-kisahomi-forest">
                      {item.item_name}
                    </h3>
                    <p className="text-xs text-kisahomi-muted">{item.site_name}</p>
                    <p className="mt-2 font-serif text-2xl font-bold text-kisahomi-leaf">
                      {Number(item.quantity).toLocaleString()} <span className="text-sm font-sans">{item.unit}</span>
                    </p>
                    {item.notes && <p className="mt-1 text-xs text-kisahomi-muted">{item.notes}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 border-t border-kisahomi-forest/10 pt-3">
                    <button
                      type="button"
                      onClick={() => setActiveMove({ item, action: 'add_in' })}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1.5 text-[11px] font-bold text-emerald-900 hover:bg-emerald-200"
                    >
                      <Plus className="h-3 w-3" /> Log In
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveMove({ item, action: 'farm_dispatch' })}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-100 px-2.5 py-1.5 text-[11px] font-bold text-blue-900 hover:bg-blue-200"
                    >
                      <Truck className="h-3 w-3" /> Dispatch
                    </button>
                    {isManagement && (
                      <>
                        <button
                          type="button"
                          onClick={() => setActiveMove({ item, action: 'deduct' })}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1.5 text-[11px] font-bold text-amber-900 hover:bg-amber-200"
                        >
                          <Minus className="h-3 w-3" /> Deduct
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item.id, 'inventory_item')}
                          className="ml-auto inline-flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1.5 text-[11px] font-bold text-red-700 hover:bg-red-100"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Recent Movement Audit Log */}
          {logs.length > 0 && (
            <div className="kisahomi-card overflow-x-auto p-5">
              <h3 className="font-serif text-lg font-bold text-kisahomi-forest">
                Recent Site Inventory Movements
              </h3>
              <table className="mt-3 w-full min-w-[600px] text-left text-xs">
                <thead className="border-b border-kisahomi-forest/15 text-[11px] uppercase text-kisahomi-muted">
                  <tr>
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Site</th>
                    <th className="py-2 pr-3">Item</th>
                    <th className="py-2 pr-3">Action</th>
                    <th className="py-2 pr-3">Delta</th>
                    <th className="py-2 pr-3">Destination / Reason</th>
                    <th className="py-2">By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-kisahomi-forest/10">
                  {logs.slice(0, 20).map((l) => (
                    <tr key={l.id}>
                      <td className="py-2 pr-3 text-kisahomi-muted">
                        {new Date(l.created_at).toLocaleDateString('en-KE')}
                      </td>
                      <td className="py-2 pr-3 font-mono">{l.site_code}</td>
                      <td className="py-2 pr-3 font-semibold text-kisahomi-forest">{l.item_name}</td>
                      <td className="py-2 pr-3 capitalize">{l.action_type.replace('_', ' ')}</td>
                      <td
                        className={`py-2 pr-3 font-bold ${
                          Number(l.qty_delta) >= 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {Number(l.qty_delta) >= 0 ? `+${l.qty_delta}` : l.qty_delta}
                      </td>
                      <td className="py-2 pr-3 text-kisahomi-muted">
                        {[l.destination, l.reason].filter(Boolean).join(' — ') || '—'}
                      </td>
                      <td className="py-2 text-kisahomi-muted">{l.actor_email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : tab === 'other_crops' ? (
        <div className="space-y-6">
          {/* Market Demand Cluster Summary */}
          <div className="rounded-2xl border border-kisahomi-forest/20 bg-kisahomi-forest p-5 text-white">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-kisahomi-gold" />
              <h2 className="font-serif text-xl font-bold">
                Cross-Farm Crop Clusters &amp; Market Demand Discovery
              </h2>
            </div>
            <p className="mt-1 text-xs text-kisahomi-cream/85">
              Automatically aggregates other crops grown across all KISAHOMI &amp; outgrower farms so management can verify market supply capacity and spot emerging crop opportunities.
            </p>

            {cropClusters.length === 0 ? (
              <p className="mt-4 rounded-xl bg-white/10 p-4 text-xs text-kisahomi-cream/80">
                No other crops logged yet. Once sites log additional crops below, live cross-farm totals will appear here.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {cropClusters.map((c) => (
                  <div
                    key={`${c.crop_name}-${c.unit}`}
                    className="rounded-xl border border-white/15 bg-white/10 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-serif text-base font-bold text-kisahomi-gold">
                        {c.crop_name}
                      </p>
                      <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">
                        {c.site_count} {c.site_count === 1 ? 'Site' : 'Sites'}
                      </span>
                    </div>
                    <p className="mt-1 text-xl font-bold text-white">
                      {c.total_qty.toLocaleString()} {c.unit}
                    </p>
                    {c.total_acreage > 0 && (
                      <p className="text-[11px] text-kisahomi-cream/85">
                        Total Acreage: {c.total_acreage.toFixed(2)} ac
                      </p>
                    )}
                    <p className="mt-1.5 text-[10px] text-kisahomi-cream/75">
                      Farms: {c.sites.join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Log Other Crop Form */}
          <form onSubmit={handleAddOtherCrop} className="kisahomi-card space-y-4 p-5">
            <h3 className="font-serif text-lg font-bold text-kisahomi-forest">
              Log Other Plants or Crops Grown at a Site
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Farm / Site *</label>
                <select
                  value={ocSite}
                  onChange={(e) => setOcSite(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                >
                  {sites.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Crop / Plant Name *</label>
                <input
                  type="text"
                  required
                  value={ocName}
                  onChange={(e) => setOcName(e.target.value)}
                  placeholder="e.g., Hass Avocado, Ginger, Cassava, Pawpaw"
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Estimated Quantity *</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={ocQty}
                  onChange={(e) => setOcQty(e.target.value)}
                  placeholder="e.g., 500"
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Unit</label>
                <select
                  value={ocUnit}
                  onChange={(e) => setOcUnit(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                >
                  <option value="kg">kg</option>
                  <option value="bags">bags</option>
                  <option value="bunches">bunches</option>
                  <option value="trees">trees / plants</option>
                  <option value="seedlings">seedlings</option>
                  <option value="crates">crates</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Acreage (Optional)</label>
                <input
                  type="number"
                  step="0.01"
                  value={ocAcreage}
                  onChange={(e) => setOcAcreage(e.target.value)}
                  placeholder="e.g., 1.5"
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Expected Harvest Date</label>
                <input
                  type="date"
                  value={ocHarvest}
                  onChange={(e) => setOcHarvest(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-kisahomi-forest">Variety / Notes</label>
                <input
                  type="text"
                  value={ocVariety}
                  onChange={(e) => setOcVariety(e.target.value)}
                  placeholder="Organic status, cultivar, irrigation, etc."
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>
            <button type="submit" disabled={busy} className="kisahomi-btn-primary text-xs">
              <Sprout className="h-4 w-4" /> {busy ? 'Saving...' : 'Log Crop for Market Demand Tracking'}
            </button>
          </form>

          {/* Individual Site Crop Entries */}
          {otherCrops.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {otherCrops.map((c) => (
                <div key={c.id} className="kisahomi-card flex items-start justify-between gap-3 p-4">
                  <div>
                    <p className="font-serif text-base font-bold text-kisahomi-forest">{c.crop_name}</p>
                    <p className="text-xs text-kisahomi-muted">{c.site_name}</p>
                    <p className="mt-1 text-sm font-bold text-kisahomi-leaf">
                      {Number(c.estimated_qty).toLocaleString()} {c.unit}
                      {c.acreage ? ` • ${c.acreage} ac` : ''}
                    </p>
                    {c.expected_harvest_date && (
                      <p className="text-[11px] text-kisahomi-muted">
                        Expected Harvest: {c.expected_harvest_date}
                      </p>
                    )}
                    {c.variety_or_notes && (
                      <p className="mt-1 text-[11px] text-kisahomi-muted">{c.variety_or_notes}</p>
                    )}
                  </div>
                  {isManagement && (
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(c.id, 'other_crop')}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                      aria-label="Delete crop record"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : tab === 'daily_logs' ? (
        <div className="space-y-6">
          <form onSubmit={handleOpenDailyLog} className="kisahomi-card space-y-4 p-5">
            <div>
              <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
                Open Daily Farm Hand / Manager Activity Log
              </h2>
              <p className="mt-0.5 text-xs text-kisahomi-muted">
                Every daily log starts <strong>OPEN</strong> and can only be closed after uploading a current farm status photo (automatically compressed to fast WebP).
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Farm / Site *</label>
                <select
                  value={dlSite}
                  onChange={(e) => {
                    const nextCode = e.target.value;
                    setDlSite(nextCode);
                    const matched = sites.find((s) => s.code === nextCode);
                    if (matched?.managerName) {
                      setDlWorker(matched.managerName);
                    }
                  }}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                >
                  {sites.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Date *</label>
                <input
                  type="date"
                  required
                  value={dlDate}
                  onChange={(e) => setDlDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Farm Manager (Auto-Selected for Site) *</label>
                <input
                  type="text"
                  required
                  value={dlWorker}
                  onChange={(e) => setDlWorker(e.target.value)}
                  placeholder="Name of person on site"
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-kisahomi-forest">
                Daily Activities Performed *
              </label>
              <textarea
                required
                rows={3}
                value={dlSummary}
                onChange={(e) => setDlSummary(e.target.value)}
                placeholder="e.g., Watered hibiscus beds 1–4, potted 400 seedlings, mulched block B, inspected beehives..."
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-kisahomi-forest">Notes (Optional)</label>
              <input
                type="text"
                value={dlNotes}
                onChange={(e) => setDlNotes(e.target.value)}
                placeholder="Weather, labour count, observations..."
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div className="rounded-xl border border-dashed border-kisahomi-forest/30 bg-kisahomi-cream/60 p-4 space-y-2.5">
              <label className="flex items-center gap-1.5 text-xs font-bold text-kisahomi-forest">
                <Camera className="h-4 w-4 text-kisahomi-leaf" />
                Current Farm Status Photo Evidence (Required to Close Log)
              </label>
              <p className="text-[11px] text-kisahomi-muted">
                Attach a photo now to close today&apos;s log immediately, or leave blank to open the log and upload the photo later before closing.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => handleSelectFormPhoto(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-kisahomi-forest file:mr-3 file:rounded-lg file:border-0 file:bg-kisahomi-forest file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
                <input
                  type="text"
                  value={dlPhoto?.caption || ''}
                  onChange={(e) =>
                    setDlPhoto((prev) => (prev ? { ...prev, caption: e.target.value } : null))
                  }
                  disabled={!dlPhoto}
                  placeholder="Photo caption (e.g., Nursery beds at 4pm)"
                  className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs disabled:opacity-50"
                />
              </div>
              {dlPhoto && (
                <div className="flex items-center gap-3 pt-1">
                  <img
                    src={dlPhoto.dataUrl}
                    alt="Farm status preview"
                    className="h-24 w-32 rounded-lg border border-kisahomi-forest/15 object-cover"
                  />
                  <div className="text-[11px]">
                    <p className="font-bold text-emerald-800">
                      Ready: compressed to {dlPhoto.sizeKb} KB WebP
                    </p>
                    <button
                      type="button"
                      onClick={() => setDlPhoto(null)}
                      className="mt-1 font-semibold text-red-700 hover:underline"
                    >
                      Remove photo
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button type="submit" disabled={busy} className="kisahomi-btn-primary text-xs">
              {dlPhoto ? <CheckCircle2 className="h-4 w-4" /> : <ClipboardCheck className="h-4 w-4" />}
              {busy
                ? 'Saving...'
                : dlPhoto
                ? 'Upload Photo & Close Daily Activity Log'
                : 'Open Daily Activity Log (Awaiting Photo)'}
            </button>
          </form>

          {dailyLogs.length === 0 ? (
            <div className="kisahomi-card p-6 text-center text-xs text-kisahomi-muted">
              No daily farm activity logs yet. Open today&apos;s log above.
            </div>
          ) : (
            <div className="space-y-4">
              {dailyLogs.map((log) => {
                const pendingEvidence = evidenceMap[log.id];
                return (
                  <div key={log.id} className="kisahomi-card p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                              log.status === 'closed'
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {log.status === 'closed'
                              ? 'Closed — Photo Verified'
                              : 'Open — Awaiting Farm Status Photo'}
                          </span>
                          <span className="text-xs font-bold text-kisahomi-forest">{log.log_date}</span>
                          <span className="text-xs text-kisahomi-muted">• {log.worker_name}</span>
                        </div>
                        <h3 className="mt-1.5 font-serif text-base font-bold text-kisahomi-forest">
                          {log.site_name}
                        </h3>
                        <p className="mt-1 whitespace-pre-line text-xs text-kisahomi-ink/90">
                          {log.activities_summary}
                        </p>
                        {log.notes && (
                          <p className="mt-1 text-[11px] text-kisahomi-muted">Notes: {log.notes}</p>
                        )}
                      </div>
                    </div>

                    {log.status === 'open' ? (
                      <div className="rounded-xl border border-amber-300 bg-amber-50/60 p-4 space-y-3">
                        <p className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
                          <Camera className="h-4 w-4" />
                          Upload Current Farm Status Photo to Close This Log (Mandatory)
                        </p>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <input
                              type="file"
                              accept="image/*"
                              capture="environment"
                              onChange={(e) =>
                                handleSelectEvidencePhoto(log.id, e.target.files?.[0] || null)
                              }
                              className="block w-full text-xs text-kisahomi-forest file:mr-3 file:rounded-lg file:border-0 file:bg-kisahomi-forest file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                            />
                            {pendingEvidence && (
                              <p className="mt-1 text-[11px] font-semibold text-emerald-800">
                                Ready: compressed to {pendingEvidence.sizeKb} KB WebP
                              </p>
                            )}
                          </div>
                          <input
                            type="text"
                            value={pendingEvidence?.caption || ''}
                            onChange={(e) =>
                              setEvidenceMap((prev) => ({
                                ...prev,
                                [log.id]: {
                                  dataUrl: prev[log.id]?.dataUrl || '',
                                  sizeKb: prev[log.id]?.sizeKb || 0,
                                  caption: e.target.value,
                                },
                              }))
                            }
                            placeholder="Photo caption (e.g., Hibiscus nursery beds at 5pm)"
                            className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                          />
                        </div>
                        {pendingEvidence?.dataUrl && (
                          <img loading="lazy" decoding="async"
                            src={pendingEvidence.dataUrl}
                            alt="Farm status preview"
                            className="h-36 w-auto rounded-xl border border-kisahomi-forest/15 object-cover"
                          />
                        )}
                        <button
                          type="button"
                          disabled={busy || !pendingEvidence?.dataUrl}
                          onClick={() => handleCloseDailyLog(log.id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition ${
                            pendingEvidence?.dataUrl
                              ? 'bg-emerald-700 hover:bg-emerald-800'
                              : 'cursor-not-allowed bg-gray-400'
                          }`}
                        >
                          {pendingEvidence?.dataUrl ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <Lock className="h-4 w-4" />
                          )}
                          {pendingEvidence?.dataUrl
                            ? 'Submit Photo & Close Daily Log'
                            : 'Attach Farm Status Photo to Unlock Close'}
                        </button>
                      </div>
                    ) : (
                      log.evidence_image_url && (
                        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
                          <img
                            src={log.evidence_image_url}
                            alt={log.evidence_caption || 'Farm status evidence'}
                            loading="lazy"
                            decoding="async"
                            className="h-28 w-40 rounded-lg border border-kisahomi-forest/15 object-cover"
                          />
                          <div className="text-xs">
                            <p className="font-bold text-emerald-900">Verified Farm Status Evidence</p>
                            {log.evidence_caption && (
                              <p className="mt-0.5 text-kisahomi-ink">{log.evidence_caption}</p>
                            )}
                            <p className="mt-1 text-[11px] text-kisahomi-muted">
                              Closed by {log.closed_by_email} •{' '}
                              {log.closed_at
                                ? new Date(log.closed_at).toLocaleString('en-KE', {
                                    dateStyle: 'medium',
                                    timeStyle: 'short',
                                  })
                                : ''}
                            </p>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Report Farm Issue Form */}
          <form onSubmit={handleReportIssue} className="kisahomi-card space-y-4 p-5">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Report a Farm or Nursery Issue (Private: Management, Super Admins & Farm Owner Only)
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Site *</label>
                <select
                  value={isSite}
                  onChange={(e) => setIsSite(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                >
                  {sites.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Category</label>
                <select
                  value={isCategory}
                  onChange={(e) => setIsCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                >
                  <option value="pest_disease">Pest / Disease</option>
                  <option value="weather_water">Weather / Water</option>
                  <option value="inputs_shortage">Seedlings / Inputs Shortage</option>
                  <option value="livestock_health">Livestock / Apiary</option>
                  <option value="transport_dispatch">Transport / Dispatch</option>
                  <option value="agronomy">General Agronomy</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-kisahomi-forest">Severity</label>
                <select
                  value={isSeverity}
                  onChange={(e) => setIsSeverity(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical (Urgent)</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-kisahomi-forest">Issue Title *</label>
              <input
                type="text"
                required
                value={isTitle}
                onChange={(e) => setIsTitle(e.target.value)}
                placeholder="e.g., Aphid outbreak in hibiscus nursery bed 3"
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-kisahomi-forest">Details &amp; Action Needed *</label>
              <textarea
                required
                rows={3}
                value={isDesc}
                onChange={(e) => setIsDesc(e.target.value)}
                placeholder="Describe what happened, affected quantity, and immediate support needed..."
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              />
            </div>
            <button type="submit" disabled={busy} className="kisahomi-btn-primary text-xs">
              <AlertTriangle className="h-4 w-4" /> {busy ? 'Sending...' : 'Submit Issue & Alert Management'}
            </button>
          </form>

          {/* Issues List */}
          {issues.length === 0 ? (
            <div className="kisahomi-card p-6 text-center text-xs text-kisahomi-muted">
              No farm issues reported. All sites operating smoothly.
            </div>
          ) : (
            <div className="space-y-3">
              {issues.map((issue) => (
                <div key={issue.id} className="kisahomi-card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            issue.severity === 'critical' || issue.severity === 'high'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {issue.severity}
                        </span>
                        <span className="rounded-full bg-kisahomi-sand px-2 py-0.5 text-[10px] font-semibold uppercase text-kisahomi-forest">
                          {issue.category.replace('_', ' ')}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            issue.status === 'resolved'
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-blue-100 text-blue-900'
                          }`}
                        >
                          {issue.status.replace('_', ' ')}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-serif text-base font-bold text-kisahomi-forest">
                        {issue.title}
                      </h3>
                      <p className="text-xs text-kisahomi-muted">{issue.site_name}</p>
                      <p className="mt-1.5 text-xs text-kisahomi-ink/90">{issue.description}</p>
                      <p className="mt-2 text-[11px] text-kisahomi-muted">
                        Reported by {issue.reported_by_email} •{' '}
                        {new Date(issue.created_at).toLocaleString('en-KE', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </p>
                    </div>

                    {isManagement && issue.status !== 'resolved' && (
                      <div className="flex items-center gap-1.5">
                        {issue.status === 'open' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateIssueStatus(issue.id, 'in_progress')}
                            className="rounded-lg border border-kisahomi-forest/20 bg-white px-2.5 py-1 text-[11px] font-bold text-kisahomi-forest hover:bg-kisahomi-sand"
                          >
                            Mark In Progress
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleUpdateIssueStatus(issue.id, 'resolved')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
