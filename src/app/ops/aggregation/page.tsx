'use client';

import { useEffect, useState } from 'react';
import { Truck, Scale, CheckCircle2, MapPin, ArrowRight, ShieldCheck } from 'lucide-react';

interface AggregationCenter {
  code: string;
  county_name: string;
  sub_county: string | null;
  public_label: string;
  private_host_note: string | null;
  status: string;
}

interface MovementRow {
  id: string;
  movement_code: string;
  stage: string;
  aggregation_center_code: string;
  source_county: string;
  crop_or_product: string;
  gross_weight_kg: number;
  net_weight_kg: number;
  qc_grade: string;
  moisture_pct: number | null;
  brix_reading: number | null;
  storage_bay: string | null;
  destination: string;
  status: string;
  logged_by_email: string;
  logged_by_role: string;
  created_at: string;
}

const STAGE_LABELS: Record<string, string> = {
  farm_to_aggregation: '1. Farm -> County Aggregation',
  aggregation_qc_storage: '2. Aggregation QC, Weighing & Storage',
  aggregation_to_hq: '3. Aggregation -> KISAHOMI HQ',
  hq_to_nairobi_distribution: '4. HQ -> Nairobi Distribution Hub',
  nairobi_export_dispatch: '5. Nairobi -> Export Dispatch',
  kenya_online_fulfilment: '6. Kenya Online Order Fulfilment',
};

export default function OpsAggregationPage() {
  const [centers, setCenters] = useState<AggregationCenter[]>([]);
  const [movements, setMovements] = useState<MovementRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    stage: 'farm_to_aggregation',
    aggregation_center_code: 'KSH-AGG-SYA',
    source_county: 'Migori',
    source_site_code: '',
    crop_or_product: 'Organic Dried Hibiscus (Roselle)',
    gross_weight_kg: '',
    net_weight_kg: '',
    qc_grade: 'A',
    moisture_pct: '',
    brix_reading: '',
    storage_bay: 'Bay A1',
    destination: 'KISAHOMI HQ',
    status: 'qc_passed',
    notes: '',
  });

  async function refresh() {
    const res = await fetch('/api/v1/ops/aggregation');
    if (res.ok) {
      const d = await res.json();
      setCenters(d.centers || []);
      setMovements(d.movements || []);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleLogMovement(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);

    const res = await fetch('/api/v1/ops/aggregation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        gross_weight_kg: Number(form.gross_weight_kg || 0),
        net_weight_kg: Number(form.net_weight_kg || 0),
        moisture_pct: form.moisture_pct ? Number(form.moisture_pct) : null,
        brix_reading: form.brix_reading ? Number(form.brix_reading) : null,
      }),
    });
    const d = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(d.error || 'Could not log aggregation movement.');
      return;
    }
    setNotice(`Logged supply-chain batch ${d.movementCode} with immutable audit trail.`);
    setForm({ ...form, gross_weight_kg: '', net_weight_kg: '', moisture_pct: '', brix_reading: '', notes: '' });
    refresh();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          End-to-End Supply Chain &amp; County Aggregation
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          County Aggregation Centres &amp; Dispatch Ledger
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Track every kilogram from member farms &rarr; County Aggregation Centres (receiving, QC,
          weighing, storage) &rarr; KISAHOMI HQ &rarr; Nairobi distribution, export &amp; Kenya
          online fulfilment.
        </p>
      </div>

      {/* Supply Chain Pipeline Strip */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-kisahomi-forest px-5 py-3.5 text-xs font-semibold text-kisahomi-cream">
        <span>Member Farms</span>
        <ArrowRight className="h-3.5 w-3.5 text-kisahomi-gold" />
        <span>County Aggregation (Receiving, QC, Weighing, Storage)</span>
        <ArrowRight className="h-3.5 w-3.5 text-kisahomi-gold" />
        <span>KISAHOMI HQ</span>
        <ArrowRight className="h-3.5 w-3.5 text-kisahomi-gold" />
        <span>Nairobi Hub (Distribution, Export &amp; Kenya Online Fulfilment)</span>
      </div>

      {/* County Aggregation Centres */}
      <div className="grid gap-4 md:grid-cols-3">
        {centers.map((c) => (
          <div key={c.code} className="kisahomi-card p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-kisahomi-forest">
                <MapPin className="h-3.5 w-3.5 text-kisahomi-leaf" />
                {c.county_name} County
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                  c.status === 'active'
                    ? 'bg-kisahomi-leaf/15 text-kisahomi-forest'
                    : 'bg-kisahomi-gold/25 text-kisahomi-forest'
                }`}
              >
                {c.status}
              </span>
            </div>
            <h2 className="mt-2 font-serif text-base font-bold text-kisahomi-forest">
              {c.public_label}
            </h2>
            <p className="mt-1 text-xs text-kisahomi-muted">
              Code: <span className="font-mono font-semibold">{c.code}</span>
            </p>
            {c.private_host_note && (
              <p className="mt-2 rounded-lg border border-kisahomi-gold/40 bg-kisahomi-gold/10 px-2.5 py-1.5 text-[11px] font-medium text-kisahomi-forest">
                <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-kisahomi-leaf" />
                {c.private_host_note}
              </p>
            )}
          </div>
        ))}
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" />
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Aggregation Admin Intake & Dispatch Form */}
        <form onSubmit={handleLogMovement} className="kisahomi-card space-y-3 p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <Scale className="h-5 w-5 text-kisahomi-leaf" /> Log Receiving, QC, Weighing &amp; Dispatch
          </h2>

          <div>
            <label className="text-xs font-semibold text-kisahomi-forest">Supply-Chain Stage</label>
            <select
              value={form.stage}
              onChange={(e) => setForm({ ...form, stage: e.target.value })}
              className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold"
            >
              {Object.entries(STAGE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-kisahomi-forest">Aggregation Hub</label>
              <select
                value={form.aggregation_center_code}
                onChange={(e) => setForm({ ...form, aggregation_center_code: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold"
              >
                <option value="KSH-AGG-SYA">KSH-AGG-SYA — KISAHOMI HQ &amp; Siaya County Aggregation Centre</option>
              <option value="KSH-AGG-MGR">Migori (Uriri — Active)</option>
                <option value="KSH-AGG-KSM">Kisumu (Planned)</option>
                <option value="KSH-AGG-HMB">Homa Bay (Planned)</option>
                <option value="KSH-HQ">KISAHOMI HQ Direct</option>
                <option value="KSH-NBO">Nairobi Hub</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-kisahomi-forest">Origin County</label>
              <select
                value={form.source_county}
                onChange={(e) => setForm({ ...form, source_county: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold"
              >
                <option value="Migori">Migori</option>
                <option value="Siaya">Siaya</option>
                <option value="Kisumu">Kisumu</option>
                <option value="Homa Bay">Homa Bay</option>
              </select>
            </div>
          </div>

          <input
            type="text"
            required
            placeholder="Crop / Product (e.g. Organic Dried Hibiscus, Moringa, Indigenous Greens)"
            value={form.crop_or_product}
            onChange={(e) => setForm({ ...form, crop_or_product: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
          />

          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              step="0.1"
              required
              placeholder="Gross Weight (kg)"
              value={form.gross_weight_kg}
              onChange={(e) => setForm({ ...form, gross_weight_kg: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
            />
            <input
              type="number"
              step="0.1"
              required
              placeholder="Net Weight (kg)"
              value={form.net_weight_kg}
              onChange={(e) => setForm({ ...form, net_weight_kg: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <select
              value={form.qc_grade}
              onChange={(e) => setForm({ ...form, qc_grade: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 bg-white px-2.5 py-2 text-xs font-semibold"
            >
              <option value="A">QC Grade A</option>
              <option value="B">QC Grade B</option>
              <option value="C">QC Grade C</option>
              <option value="Rejected">Rejected</option>
            </select>
            <input
              type="number"
              step="0.1"
              placeholder="Moisture %"
              value={form.moisture_pct}
              onChange={(e) => setForm({ ...form, moisture_pct: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-2.5 py-2 text-xs"
            />
            <input
              type="number"
              step="0.1"
              placeholder="Brix"
              value={form.brix_reading}
              onChange={(e) => setForm({ ...form, brix_reading: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-2.5 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Storage Bay (e.g. Bay A1)"
              value={form.storage_bay}
              onChange={(e) => setForm({ ...form, storage_bay: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <select
              value={form.destination}
              onChange={(e) => setForm({ ...form, destination: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 bg-white px-2.5 py-2 text-xs font-semibold"
            >
              <option value="KISAHOMI HQ">Dispatch &rarr; KISAHOMI HQ</option>
              <option value="Nairobi Distribution Hub">Dispatch &rarr; Nairobi Hub</option>
              <option value="Export Dispatch (JKIA/Mombasa)">Export Dispatch</option>
              <option value="Kenya Online Fulfilment">Kenya Online Fulfilment</option>
              <option value="Aggregation Storage">Hold in Aggregation Storage</option>
            </select>
          </div>

          <textarea
            rows={2}
            placeholder="QC notes, seal number, transport vehicle or dispatch remarks..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
          />

          <button type="submit" disabled={saving} className="kisahomi-btn-primary w-full">
            {saving ? 'Logging Movement...' : 'Save Aggregation & Dispatch Log'}
          </button>
        </form>

        {/* Live Movement Ledger */}
        <div className="kisahomi-card p-6 lg:col-span-7">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <Truck className="h-5 w-5 text-kisahomi-forest" /> Live Farm-to-Market Movement Ledger ({movements.length})
          </h2>
          <div className="mt-4 space-y-2.5">
            {movements.length === 0 ? (
              <p className="rounded-xl bg-kisahomi-cream p-6 text-center text-xs text-kisahomi-muted">
                No aggregation movements logged yet. Record your first farm intake or dispatch on
                the left.
              </p>
            ) : (
              movements.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-kisahomi-forest/10 bg-kisahomi-cream p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-kisahomi-forest">
                      {m.movement_code}
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-kisahomi-leaf">
                      {STAGE_LABELS[m.stage] || m.stage}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-kisahomi-forest">
                    {m.crop_or_product} — {Number(m.net_weight_kg).toFixed(1)} kg Net (Grade {m.qc_grade})
                  </p>
                  <p className="mt-1 text-kisahomi-muted">
                    Origin: {m.source_county} &bull; Hub: {m.aggregation_center_code} &bull;
                    Destination: <strong>{m.destination}</strong>
                    {m.storage_bay ? ` • ${m.storage_bay}` : ''}
                  </p>
                  <p className="mt-1 text-[11px] text-kisahomi-muted">
                    Logged by {m.logged_by_email} ({m.logged_by_role.replaceAll('_', ' ')}) &bull;{' '}
                    {new Date(m.created_at).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
