'use client';

import { useEffect, useState } from 'react';
import { Bug, PlusCircle, CheckCircle2, Info } from 'lucide-react';
import { KISAHOMI_CODE_PREFIX_GUIDE } from '@/lib/kisahomi-codes';

interface LivestockUnit {
  id: string;
  unit_code: string;
  unit_type: string;
  site_name?: string;
  count_or_quantity?: number;
  unit_label?: string;
  health_status?: string;
  notes?: string;
  created_at?: string;
}

const CIRCULAR_UNIT_TYPES = [
  { codePrefix: 'KSH-CIR-PLT', label: 'Pure Kienyeji Poultry & Hatchery (Hens, Cocks, Egg Trays, Chicks)' },
  { codePrefix: 'KSH-CIR-API', label: 'Apiary & Pollinator Hives (Langstroth / KTBH)' },
  { codePrefix: 'KSH-CIR-VRM', label: 'Red-Worm Vermiculture Beds (Vermicompost & Vermitea)' },
  { codePrefix: 'KSH-CIR-BSF', label: 'Black Soldier Fly (BSF) Bioconversion Unit' },
  { codePrefix: 'KSH-CIR-RBT', label: 'Rabbitry & Liquid Manure Unit' },
  { codePrefix: 'KSH-CIR-GOT', label: 'Dairy Goats / Zero-Grazing Livestock Unit' },
];

export default function OpsLivestockPage() {
  const [units, setUnits] = useState<LivestockUnit[]>([]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [form, setForm] = useState({
    codePrefix: 'KSH-CIR-PLT',
    unit_code: `KSH-CIR-PLT-${Math.floor(100 + Math.random() * 900)}`,
    unit_type: 'Pure Kienyeji Poultry & Hatchery',
    site_name: 'KISAHOMI HQ & Siaya County Aggregation Centre',
    count_or_quantity: '',
    unit_label: 'birds (e.g. 10 hens + 1 cock)',
    health_status: 'Healthy / Active',
    notes: '',
  });

  async function loadUnits() {
    try {
      const res = await fetch('/api/v1/ops/livestock');
      if (!res.ok) return;
      const d = await res.json();
      setUnits(d.units || []);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadUnits();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/v1/ops/livestock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        unit_code: form.unit_code.toUpperCase(),
        unit_type: form.unit_type,
        site_name: form.site_name,
        count_or_quantity: Number(form.count_or_quantity || 0),
        unit_label: form.unit_label,
        health_status: form.health_status,
        notes: form.notes,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice(`Circular farming unit ${form.unit_code.toUpperCase()} recorded!`);
      setForm({
        ...form,
        unit_code: `${form.codePrefix}-${Math.floor(100 + Math.random() * 900)}`,
        count_or_quantity: '',
        notes: '',
      });
      loadUnits();
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Regenerative Circular Farming &amp; Livestock
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Livestock, Apiary &amp; Vermicompost Registry
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Track Pure Kienyeji Poultry &amp; Hatchery flocks (hens, cocks, eggs, chicks), Apiary hives,
          Red-Worm Vermiculture, BSF, Rabbitry, and Dairy Goats — with zero sample data.
        </p>
      </div>

      {/* Code Explanation Box */}
      <div className="rounded-2xl border border-kisahomi-forest/15 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 font-serif text-base font-bold text-kisahomi-forest">
          <Info className="h-4 w-4 text-kisahomi-leaf" /> KISAHOMI Coding System Legend (What does KSH-CIR-181 mean?)
        </h2>
        <p className="mt-1 text-xs text-kisahomi-muted">
          Previously, <code className="rounded bg-kisahomi-cream px-1.5 py-0.5 font-mono font-bold text-kisahomi-forest">KSH-CIR-181</code> meant{' '}
          <strong>KSH</strong> (KISAHOMI) + <strong>CIR</strong> (Circular Farming Unit) + <strong>181</strong> (random log number).
          We have now standardized every item and unit into clear, self-explanatory codes:
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {KISAHOMI_CODE_PREFIX_GUIDE.map((g) => (
            <div key={g.prefix} className="rounded-xl border border-kisahomi-forest/10 bg-kisahomi-cream/40 p-3">
              <p className="font-mono text-xs font-bold text-kisahomi-forest">{g.prefix}</p>
              <p className="text-[11px] font-semibold text-kisahomi-leaf">{g.label}</p>
              <p className="mt-1 text-[11px] text-kisahomi-muted">{g.explanation}</p>
            </div>
          ))}
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" /> {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSave} className="kisahomi-card space-y-3 p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <PlusCircle className="h-5 w-5 text-kisahomi-leaf" /> Register Real Circular / Livestock Unit
          </h2>

          <select
            value={form.codePrefix}
            onChange={(e) => {
              const found = CIRCULAR_UNIT_TYPES.find((c) => c.codePrefix === e.target.value);
              setForm({
                ...form,
                codePrefix: e.target.value,
                unit_code: `${e.target.value}-${Math.floor(100 + Math.random() * 900)}`,
                unit_type: found ? found.label : form.unit_type,
              });
            }}
            className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
          >
            {CIRCULAR_UNIT_TYPES.map((c) => (
              <option key={c.codePrefix} value={c.codePrefix}>
                {c.codePrefix} — {c.label}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              value={form.unit_code}
              onChange={(e) => setForm({ ...form, unit_code: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 font-mono text-xs"
            />
            <input
              type="text"
              required
              placeholder="Site / Farm Name"
              value={form.site_name}
              onChange={(e) => setForm({ ...form, site_name: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              required
              placeholder="Count / Quantity"
              value={form.count_or_quantity}
              onChange={(e) => setForm({ ...form, count_or_quantity: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Unit (birds, hives, kg, trays)"
              value={form.unit_label}
              onChange={(e) => setForm({ ...form, unit_label: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
          </div>

          <input
            type="text"
            placeholder="Health / Production Status (e.g. Laying, Brooding, Harvesting)"
            value={form.health_status}
            onChange={(e) => setForm({ ...form, health_status: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
          />

          <textarea
            rows={2}
            placeholder="Vaccination, feed, egg trays, honey yield, or vermicompost output notes..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
          />

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-full bg-kisahomi-forest py-2.5 text-xs font-bold text-white hover:bg-kisahomi-forest-light disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Circular / Livestock Unit'}
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <Bug className="h-5 w-5 text-kisahomi-leaf" /> Live Registered Units ({units.length})
          </h2>

          {units.length === 0 ? (
            <div className="kisahomi-card p-6 text-sm text-kisahomi-muted">
              No livestock or circular units recorded yet. All sample data has been removed — log your real Pure Kienyeji Poultry flocks, Apiary hives, or Vermicompost beds on the left.
            </div>
          ) : (
            units.map((u) => (
              <div key={u.id} className="kisahomi-card p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="rounded bg-kisahomi-forest/10 px-2 py-0.5 font-mono font-bold text-kisahomi-forest">
                    {u.unit_code}
                  </span>
                  <span className="font-semibold text-kisahomi-leaf">{u.health_status || 'Active'}</span>
                </div>
                <p className="mt-1.5 text-sm font-bold text-kisahomi-forest">{u.unit_type}</p>
                <p className="text-kisahomi-muted">
                  Site: {u.site_name || 'KISAHOMI Network'} &bull; Qty: {u.count_or_quantity ?? 0} {u.unit_label || ''}
                </p>
                {u.notes && <p className="mt-1 text-kisahomi-muted">{u.notes}</p>}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
