'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { QrCode, Printer, Download, ExternalLink, CheckCircle2 } from 'lucide-react';

interface BatchRow {
  id: string;
  batch_code: string;
  product_name: string;
  outgrower_group_label: string;
  avg_leaf_brix: number;
  harvested_from: string;
  harvested_to: string;
  counties?: { name?: string } | null;
}

export default function OpsTraceabilityPage() {
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<BatchRow | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [form, setForm] = useState({
    batch_code: `KSH-2026-HIB-${Math.floor(100 + Math.random() * 900)}`,
    product_name: 'Sun-Dried Organic Hibiscus (Roselle) Calyces',
    county_name: 'Siaya',
    outgrower_group_label: 'Siaya Gem & Bondo Regenerative Cluster',
    harvested_from: '2026-11-25',
    harvested_to: '2026-12-07',
    avg_leaf_brix: '14.6',
    ph: '6.5',
    nitrogen_ppm: '50',
    phosphorus_ppm: '36',
    potassium_ppm: '220',
    ec_ms_cm: '0.40',
    moisture_pct: '28',
    organic_matter_pct: '4.4',
    practices: 'Syntropic Intercropping, Zero Synthetic Pesticides, Vermicompost & Biochar',
  });

  async function loadBatches() {
    try {
      const res = await fetch('/api/v1/ops/traceability');
      if (!res.ok) return;
      const data = await res.json();
      const rows: BatchRow[] = data.batches || [];
      setBatches(rows);
      if (rows.length > 0 && !selectedBatch) {
        setSelectedBatch(rows[0]);
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadBatches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedBatch) return;
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : process.env.NEXT_PUBLIC_SITE_URL || 'https://kisahomi.com';
    const url = `${origin}/trace/${selectedBatch.batch_code}`;
    QRCode.toDataURL(url, {
      width: 320,
      margin: 2,
      color: { dark: '#133f2f', light: '#ffffff' },
    })
      .then((dataUrl) => setQrDataUrl(dataUrl))
      .catch(() => setQrDataUrl(''));
  }, [selectedBatch]);

  async function createBatch(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/v1/ops/traceability', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        batch_code: form.batch_code,
        product_name: form.product_name,
        county_name: form.county_name,
        outgrower_group_label: form.outgrower_group_label,
        harvested_from: form.harvested_from,
        harvested_to: form.harvested_to,
        avg_leaf_brix: Number(form.avg_leaf_brix),
        ph: Number(form.ph),
        nitrogen_ppm: Number(form.nitrogen_ppm),
        phosphorus_ppm: Number(form.phosphorus_ppm),
        potassium_ppm: Number(form.potassium_ppm),
        ec_ms_cm: Number(form.ec_ms_cm),
        moisture_pct: Number(form.moisture_pct),
        organic_matter_pct: Number(form.organic_matter_pct),
        regenerative_practices: form.practices
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice(`Batch ${form.batch_code.toUpperCase()} published with live QR passport!`);
      setForm({
        ...form,
        batch_code: `KSH-2026-HIB-${Math.floor(100 + Math.random() * 900)}`,
      });
      loadBatches();
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-forest p-5 text-white shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wider text-kisahomi-gold">
          How the PNG Image Works with Your QR Code Sticker
        </p>
        <p className="mt-1 text-xs leading-relaxed text-white/95">
          Every batch generates a high-resolution <strong>PNG QR Sticker</strong> pointing directly to its live
          Scan-to-Soil Passport (<code className="rounded bg-white/15 px-1">/trace/BATCH-CODE</code>). You can
          (1) download the PNG to send straight to your packaging/label printer, or (2) upload a transparent PNG
          logo/product label in <strong>Catalog &amp; Coupons</strong> so your printed packaging and digital passport
          carry identical KISAHOMI branding and batch verification.
        </p>
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Scan-to-Soil &amp; Packaging Labels
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          QR Traceability Batch &amp; Sticker Generator
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Create verified Scan-to-Soil batches with soil pH, NPK, organic matter, and leaf Brix,
          then print or download ready-to-stick QR labels for KISAHOMI packaging.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" />
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Create Batch Form */}
        <form onSubmit={createBatch} className="kisahomi-card space-y-4 p-6 lg:col-span-7">
          <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
            Publish New Scan-to-Soil Batch
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">Batch Code</label>
              <input
                type="text"
                required
                value={form.batch_code}
                onChange={(e) => setForm({ ...form, batch_code: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">Source County</label>
              <select
                value={form.county_name}
                onChange={(e) => setForm({ ...form, county_name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
              >
                <option value="Siaya">Siaya</option>
                <option value="Kisumu">Kisumu</option>
                <option value="Homa Bay">Homa Bay</option>
                <option value="Migori">Migori</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-kisahomi-ink">Product Name</label>
              <input
                type="text"
                required
                value={form.product_name}
                onChange={(e) => setForm({ ...form, product_name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-kisahomi-ink">
                Outgrower / Farm Cluster Label
              </label>
              <input
                type="text"
                required
                value={form.outgrower_group_label}
                onChange={(e) => setForm({ ...form, outgrower_group_label: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">Soil pH</label>
              <input
                type="number"
                step="0.1"
                value={form.ph}
                onChange={(e) => setForm({ ...form, ph: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">
                Avg Leaf Brix (&deg;Bx)
              </label>
              <input
                type="number"
                step="0.1"
                value={form.avg_leaf_brix}
                onChange={(e) => setForm({ ...form, avg_leaf_brix: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">Harvest From</label>
              <input
                type="date"
                value={form.harvested_from}
                onChange={(e) => setForm({ ...form, harvested_from: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">Harvest To</label>
              <input
                type="date"
                value={form.harvested_to}
                onChange={(e) => setForm({ ...form, harvested_to: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-kisahomi-ink">
                Regenerative Practices (comma separated)
              </label>
              <input
                type="text"
                value={form.practices}
                onChange={(e) => setForm({ ...form, practices: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button type="submit" disabled={saving} className="kisahomi-btn-primary">
            <QrCode className="h-4 w-4" />
            {saving ? 'Publishing...' : 'Publish Batch & Generate QR'}
          </button>
        </form>

        {/* Printable QR Sticker Preview */}
        <div className="space-y-4 lg:col-span-5">
          <div className="kisahomi-card p-6 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
              Printable Packaging Sticker
            </p>
            {selectedBatch ? (
              <div className="mt-4 rounded-2xl border-2 border-dashed border-kisahomi-forest/30 bg-white p-5">
                <div className="flex items-center justify-center gap-2">
                  <img loading="lazy" decoding="async"
                    src="/brand/kisahomi-logo.webp"
                    alt="KISAHOMI"
                    className="h-9 w-9 object-contain"
                  />
                  <div className="text-left">
                    <p className="font-serif text-sm font-bold text-kisahomi-forest">KISAHOMI</p>
                    <p className="text-[10px] text-kisahomi-muted">Scan-to-Soil Verified</p>
                  </div>
                </div>

                {qrDataUrl && (
                  <img loading="lazy" decoding="async"
                    src={qrDataUrl}
                    alt={`QR for ${selectedBatch.batch_code}`}
                    className="mx-auto my-3 h-44 w-44 rounded-xl border border-kisahomi-forest/10"
                  />
                )}

                <p className="font-serif text-sm font-bold text-kisahomi-forest">
                  {selectedBatch.product_name}
                </p>
                <p className="mt-0.5 font-mono text-xs font-bold text-kisahomi-leaf">
                  {selectedBatch.batch_code}
                </p>
                <p className="mt-1 text-[11px] text-kisahomi-muted">
                  Origin: {selectedBatch.counties?.name || 'Siaya'} County &bull; Leaf Brix:{' '}
                  {selectedBatch.avg_leaf_brix}&deg;Bx
                </p>

                <div className="mt-4 flex flex-wrap justify-center gap-2 print:hidden">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="kisahomi-btn-primary px-3.5 py-2 text-xs"
                  >
                    <Printer className="h-3.5 w-3.5" /> Print Label
                  </button>
                  {qrDataUrl && (
                    <a
                      href={qrDataUrl}
                      download={`${selectedBatch.batch_code}-qr.png`}
                      className="kisahomi-btn-secondary px-3.5 py-2 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" /> PNG
                    </a>
                  )}
                  <Link
                    href={`/trace/${selectedBatch.batch_code}`}
                    target="_blank"
                    className="kisahomi-btn-secondary px-3.5 py-2 text-xs"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Open Passport
                  </Link>
                </div>
              </div>
            ) : (
              <p className="mt-6 text-xs text-kisahomi-muted">
                Select or publish a batch to generate its QR sticker.
              </p>
            )}
          </div>

          <div className="kisahomi-card p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-kisahomi-muted">
              Published Batches ({batches.length})
            </h3>
            <div className="mt-3 space-y-2">
              {batches.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedBatch(b)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                    selectedBatch?.id === b.id
                      ? 'bg-kisahomi-forest text-kisahomi-cream'
                      : 'bg-kisahomi-cream text-kisahomi-forest hover:bg-kisahomi-sand'
                  }`}
                >
                  <span className="font-mono font-bold">{b.batch_code}</span>
                  <span className="truncate pl-2 opacity-85">{b.product_name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
