'use client';

import { useEffect, useState } from 'react';
import { FALLBACK_SITES } from '@/lib/fallback-data';
import { Wallet, Printer, CheckCircle2 } from 'lucide-react';

interface PayoutRow {
  id: string;
  amount_kes: number;
  mpesa_receipt_code: string | null;
  status: 'pending' | 'confirmed' | 'reconciled' | 'reversed';
  created_at: string;
  raw_callback?: {
    site_code?: string;
    farm_name?: string;
    manager_name?: string;
    crop?: string;
    qty_kg?: number;
    rate_per_kg_kes?: number;
    gross_kes?: number;
    input_deduction_kes?: number;
    notes?: string;
  };
}

export default function OpsPayoutsPage() {
  const farmSites = FALLBACK_SITES.filter((s) => s.include_in_cultivated_totals);
  const [payouts, setPayouts] = useState<PayoutRow[]>([]);
  const [selectedReceipt, setSelectedReceipt] = useState<PayoutRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [form, setForm] = useState({
    site_code: farmSites[0]?.code || 'KSH-OUT-ECHO',
    crop: 'Dried Hibiscus (Roselle)',
    qty_kg: '45',
    rate_per_kg_kes: '420',
    input_deduction_kes: '2500',
    mpesa_receipt_code: '',
    notes: '',
  });

  const activeSite = farmSites.find((s) => s.code === form.site_code) || farmSites[0];
  const grossPreview = Math.round(Number(form.qty_kg || 0) * Number(form.rate_per_kg_kes || 0));
  const netPreview = Math.max(0, grossPreview - Number(form.input_deduction_kes || 0));

  async function loadPayouts() {
    try {
      const res = await fetch('/api/v1/ops/payouts');
      if (!res.ok) return;
      const data = await res.json();
      const rows: PayoutRow[] = data.payouts || [];
      setPayouts(rows);
      if (rows.length > 0 && !selectedReceipt) {
        setSelectedReceipt(rows[0]);
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadPayouts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createPayout(e: React.FormEvent) {
    e.preventDefault();
    if (!activeSite) return;
    setSaving(true);
    setNotice(null);

    const res = await fetch('/api/v1/ops/payouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        site_code: activeSite.code,
        farm_name: activeSite.name,
        manager_name: activeSite.farm_manager_name,
        crop: form.crop,
        qty_kg: Number(form.qty_kg),
        rate_per_kg_kes: Number(form.rate_per_kg_kes),
        input_deduction_kes: Number(form.input_deduction_kes || 0),
        mpesa_receipt_code: form.mpesa_receipt_code,
        notes: form.notes,
      }),
    });
    setSaving(false);
    if (res.ok) {
      const data = await res.json();
      setNotice(`Outgrower payout statement saved for ${activeSite.name}.`);
      setForm({ ...form, mpesa_receipt_code: '', notes: '' });
      if (data.payout) setSelectedReceipt(data.payout);
      loadPayouts();
    }
  }

  async function markConfirmed(id: string) {
    const res = await fetch('/api/v1/ops/payouts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: 'confirmed' }),
    });
    if (res.ok) {
      setPayouts((prev) => prev.map((p) => (p.id === id ? { ...p, status: 'confirmed' } : p)));
      if (selectedReceipt?.id === id) {
        setSelectedReceipt({ ...selectedReceipt, status: 'confirmed' });
      }
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Farmer Transparency &amp; Harvest Settlements
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Outgrower Payouts &amp; Printable Statements
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Calculate net farmer payouts after input advances for Echo-Fruits, Regina&apos;s,
          Dorcas&apos;s, Dorothy&apos;s, and Akachi Block sub-outgrowers, and print official
          KISAHOMI payout receipts.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" />
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Create Statement Form */}
        <form onSubmit={createPayout} className="kisahomi-card space-y-4 p-6 lg:col-span-7 print:hidden">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <Wallet className="h-5 w-5 text-kisahomi-leaf" />
            Generate Outgrower Payout Statement
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-kisahomi-ink">
                Farm / Outgrower Site
              </label>
              <select
                value={form.site_code}
                onChange={(e) => setForm({ ...form, site_code: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
              >
                {farmSites.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} — Manager: {s.farm_manager_name} ({s.county})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">Crop Delivered</label>
              <input
                type="text"
                required
                value={form.crop}
                onChange={(e) => setForm({ ...form, crop: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">
                Delivered Weight (kg)
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                required
                value={form.qty_kg}
                onChange={(e) => setForm({ ...form, qty_kg: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">
                Farmgate Rate (KES / kg)
              </label>
              <input
                type="number"
                min="1"
                required
                value={form.rate_per_kg_kes}
                onChange={(e) => setForm({ ...form, rate_per_kg_kes: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">
                Input Advance Deduction (KES)
              </label>
              <input
                type="number"
                min="0"
                value={form.input_deduction_kes}
                onChange={(e) => setForm({ ...form, input_deduction_kes: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-kisahomi-ink">
                M-Pesa Reference Code (Optional — marks Paid immediately)
              </label>
              <input
                type="text"
                placeholder="e.g. SL74K9P2Q1"
                value={form.mpesa_receipt_code}
                onChange={(e) => setForm({ ...form, mpesa_receipt_code: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 font-mono text-sm uppercase"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-kisahomi-forest px-5 py-3.5 text-kisahomi-cream">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-kisahomi-gold">
                Net Farmer Payout
              </p>
              <p className="text-xs text-kisahomi-cream/80">
                Gross KES {grossPreview.toLocaleString()} &minus; KES{' '}
                {Number(form.input_deduction_kes || 0).toLocaleString()} inputs
              </p>
            </div>
            <p className="font-serif text-2xl font-bold">KES {netPreview.toLocaleString()}</p>
          </div>

          <button type="submit" disabled={saving} className="kisahomi-btn-primary">
            {saving ? 'Saving...' : 'Save & Generate Printable Receipt'}
          </button>
        </form>

        {/* Printable Farmer Payout Receipt */}
        <div className="kisahomi-card p-6 lg:col-span-5">
          <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
            Official Farmer Payout Receipt
          </p>
          {selectedReceipt ? (
            <div className="mt-4 rounded-2xl border border-kisahomi-forest/20 bg-white p-5">
              <div className="flex items-center justify-between border-b border-kisahomi-forest/10 pb-3">
                <div className="flex items-center gap-2">
                  <img
                    src="/brand/kisahomi-logo.webp"
                    alt="KISAHOMI"
                    className="h-10 w-10 object-contain"
                  />
                  <div>
                    <p className="font-serif text-sm font-bold text-kisahomi-forest">KISAHOMI</p>
                    <p className="text-[10px] text-kisahomi-muted">Outgrower Harvest Statement</p>
                  </div>
                </div>
                <span className="rounded-full bg-kisahomi-sand px-2.5 py-0.5 text-[11px] font-bold uppercase text-kisahomi-forest">
                  {selectedReceipt.status}
                </span>
              </div>

              <div className="mt-4 space-y-2 text-xs text-kisahomi-ink">
                <div className="flex justify-between">
                  <span className="text-kisahomi-muted">Farm / Site</span>
                  <span className="font-semibold">{selectedReceipt.raw_callback?.farm_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-kisahomi-muted">Manager / Farmer</span>
                  <span className="font-semibold">
                    {selectedReceipt.raw_callback?.manager_name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-kisahomi-muted">Crop &amp; Weight</span>
                  <span className="font-semibold">
                    {selectedReceipt.raw_callback?.crop} ({selectedReceipt.raw_callback?.qty_kg} kg)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-kisahomi-muted">Gross Harvest Value</span>
                  <span>
                    KES {Number(selectedReceipt.raw_callback?.gross_kes || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-kisahomi-muted">Input Advance Deduction</span>
                  <span>
                    &minus; KES{' '}
                    {Number(
                      selectedReceipt.raw_callback?.input_deduction_kes || 0
                    ).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between border-t border-kisahomi-forest/15 pt-2 text-sm font-bold text-kisahomi-forest">
                  <span>Net Payout</span>
                  <span>KES {Number(selectedReceipt.amount_kes).toLocaleString()}</span>
                </div>
                {selectedReceipt.mpesa_receipt_code && (
                  <div className="flex justify-between text-[11px] text-kisahomi-leaf">
                    <span>M-Pesa Receipt</span>
                    <span className="font-mono font-bold">
                      {selectedReceipt.mpesa_receipt_code}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="kisahomi-btn-primary px-3.5 py-2 text-xs"
                >
                  <Printer className="h-3.5 w-3.5" /> Print Receipt
                </button>
                {selectedReceipt.status === 'pending' && (
                  <button
                    type="button"
                    onClick={() => markConfirmed(selectedReceipt.id)}
                    className="kisahomi-btn-secondary px-3.5 py-2 text-xs"
                  >
                    Mark Paid
                  </button>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-6 text-xs text-kisahomi-muted">
              Save a payout statement on the left to preview and print the receipt.
            </p>
          )}
        </div>
      </div>

      {/* Payout History */}
      <section className="overflow-hidden rounded-2xl border border-kisahomi-forest/15 bg-white print:hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-kisahomi-forest/10 text-left text-sm">
            <thead className="bg-kisahomi-sand/70 text-xs font-semibold uppercase text-kisahomi-forest">
              <tr>
                <th className="px-4 py-3">Date &amp; Farm</th>
                <th className="px-4 py-3">Crop &amp; Weight</th>
                <th className="px-4 py-3 text-right">Net Payout</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kisahomi-forest/10">
              {payouts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-kisahomi-muted">
                    No outgrower payouts logged yet.
                  </td>
                </tr>
              ) : (
                payouts.map((p) => (
                  <tr key={p.id} className="hover:bg-kisahomi-cream/40">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-kisahomi-forest">
                        {p.raw_callback?.farm_name || 'Outgrower'}
                      </p>
                      <p className="text-xs text-kisahomi-muted">
                        {p.raw_callback?.manager_name} &bull;{' '}
                        {new Date(p.created_at).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {p.raw_callback?.crop} ({p.raw_callback?.qty_kg} kg)
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-kisahomi-forest">
                      KES {Number(p.amount_kes).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-kisahomi-sand px-2.5 py-0.5 text-xs font-semibold capitalize text-kisahomi-forest">
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedReceipt(p)}
                        className="text-xs font-bold text-kisahomi-leaf hover:text-kisahomi-forest"
                      >
                        View Receipt
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
