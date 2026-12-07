'use client';

import { useEffect, useState } from 'react';
import { Factory, CheckCircle2 } from 'lucide-react';

interface ProcessingRun {
  id: string;
  batch_code: string;
  input_crop: string;
  output_product_name: string;
  input_kg: number;
  output_kg: number;
  status: string;
  processed_at: string;
  sites?: { name?: string } | null;
}

export default function OpsProcessingPage() {
  const [runs, setRuns] = useState<ProcessingRun[]>([]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [form, setForm] = useState({
    site_code: 'KSH-HQ-OGERO',
    batch_code: `PRC-2026-${Math.floor(100 + Math.random() * 900)}`,
    input_crop: 'Fresh Hibiscus Calyces',
    output_product_name: 'Sun-Dried Organic Hibiscus (Roselle)',
    input_kg: '120',
    output_kg: '22',
  });

  async function refresh() {
    const res = await fetch('/api/v1/ops/processing');
    if (res.ok) {
      const d = await res.json();
      setRuns(d.runs || []);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/v1/ops/processing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        input_kg: Number(form.input_kg),
        output_kg: Number(form.output_kg),
      }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice(`Processing run ${form.batch_code.toUpperCase()} recorded at Ogero HQ.`);
      setForm({ ...form, batch_code: `PRC-2026-${Math.floor(100 + Math.random() * 900)}` });
      refresh();
    }
  }

  const yieldPct =
    Number(form.input_kg) > 0
      ? ((Number(form.output_kg) / Number(form.input_kg)) * 100).toFixed(1)
      : '0.0';

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          KISAHOMI HQ (Ogero) — Mr. Audi
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Processing &amp; Value-Addition Runs
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Track raw harvest input kg to finished dried botanicals, artisanal flours, and honey
          conversion yields.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" />
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleCreate} className="kisahomi-card space-y-3 p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <Factory className="h-5 w-5 text-kisahomi-leaf" /> Log Processing Run
          </h2>
          <input
            type="text"
            required
            placeholder="Batch Code"
            value={form.batch_code}
            onChange={(e) => setForm({ ...form, batch_code: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 font-mono text-sm"
          />
          <input
            type="text"
            required
            placeholder="Raw Input Crop (e.g. Fresh Green Bananas)"
            value={form.input_crop}
            onChange={(e) => setForm({ ...form, input_crop: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Finished Output Product (e.g. Green Banana Flour)"
            value={form.output_product_name}
            onChange={(e) => setForm({ ...form, output_product_name: e.target.value })}
            className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">Input (kg)</label>
              <input
                type="number"
                step="0.5"
                required
                value={form.input_kg}
                onChange={(e) => setForm({ ...form, input_kg: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">Output (kg)</label>
              <input
                type="number"
                step="0.5"
                required
                value={form.output_kg}
                onChange={(e) => setForm({ ...form, output_kg: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="rounded-xl bg-kisahomi-sand/70 px-4 py-2.5 text-xs font-semibold text-kisahomi-forest">
            Conversion Yield: <span className="font-serif text-base">{yieldPct}%</span>
          </div>
          <button type="submit" disabled={saving} className="kisahomi-btn-primary w-full">
            {saving ? 'Saving...' : 'Record Processing Run'}
          </button>
        </form>

        <div className="kisahomi-card p-6 lg:col-span-7">
          <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
            Processing History ({runs.length})
          </h2>
          <div className="mt-4 space-y-2.5">
            {runs.length === 0 ? (
              <p className="text-xs text-kisahomi-muted">No processing runs recorded yet.</p>
            ) : (
              runs.map((r) => {
                const pct =
                  Number(r.input_kg) > 0
                    ? ((Number(r.output_kg) / Number(r.input_kg)) * 100).toFixed(1)
                    : '0';
                return (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-xl bg-kisahomi-cream px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-kisahomi-forest">
                        {r.output_product_name}{' '}
                        <span className="font-mono text-xs text-kisahomi-leaf">
                          ({r.batch_code})
                        </span>
                      </p>
                      <p className="text-xs text-kisahomi-muted">
                        {r.input_crop}: {r.input_kg} kg &rarr; {r.output_kg} kg ({pct}% yield)
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold capitalize text-kisahomi-forest">
                      {r.status.replace('_', ' ')}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
