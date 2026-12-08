'use client';

import { useEffect, useState } from 'react';
import { Boxes, AlertTriangle, CheckCircle2, PlusCircle } from 'lucide-react';

interface StockBalance {
  site_code: string;
  site_name: string;
  sku: string;
  product_name: string;
  unit: string;
  on_hand: number;
}

interface ProductOption {
  id: string;
  sku: string;
  name: string;
  unit: string;
}

interface MovementRow {
  id: string;
  movement_type: string;
  qty_delta: number;
  created_at: string;
  sites?: { name?: string } | null;
  products?: { name?: string; sku?: string } | null;
}

const HUB_OPTIONS = [
  { code: 'KSH-HQ-OGERO', label: 'KISAHOMI HQ & Siaya County Aggregation Centre' },
  { code: 'KSH-HUB-NBO', label: 'Nairobi Hub (Ruai — Packaging & Distribution)' },
  { code: 'KSH-HUB-KSM', label: 'Kisumu County Hub' },
  { code: 'KSH-HUB-HBY', label: 'Homa Bay County Hub' },
];

export default function OpsInventoryPage() {
  const [balances, setBalances] = useState<StockBalance[]>([]);
  const [movements, setMovements] = useState<MovementRow[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [form, setForm] = useState({
    site_code: 'KSH-HQ-OGERO',
    product_sku: 'KSH-PRD-HIB-500',
    movement_type: 'receipt',
    qty_delta: '25',
  });

  async function loadInventory() {
    try {
      const res = await fetch('/api/v1/ops/inventory');
      if (!res.ok) return;
      const data = await res.json();
      setBalances(data.balances || []);
      setMovements(data.movements || []);
      if (data.products && data.products.length > 0) {
        setProducts(data.products);
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadInventory();
  }, []);

  async function handleLogMovement(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/v1/ops/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        site_code: form.site_code,
        product_sku: form.product_sku,
        movement_type: form.movement_type,
        qty_delta: Number(form.qty_delta),
      }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice('Stock movement recorded in live inventory ledger.');
      loadInventory();
    }
  }

  const lowStockCount = balances.filter((b) => b.on_hand <= 10).length;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          County Hubs &harr; KISAHOMI HQ (Siaya) &harr; Nairobi Distribution
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Live Inventory Ledger
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Track finished produce, organic farm inputs, and seedlings across KISAHOMI HQ &amp; Siaya County Aggregation Centre and
          Nairobi Ruai distribution.
        </p>
      </div>

      <div className="rounded-2xl border border-kisahomi-forest/15 bg-white p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-kisahomi-muted">
          <p className="font-bold text-kisahomi-forest">Live GPS Movement &amp; Open Processing Tickets</p>
          <p className="mt-0.5">
            Track farm-to-hub collections with quality photos &amp; live driver GPS in <strong>GPS Transport &amp; Dispatch</strong>, and log raw intake that closes once final processed output is entered in <strong>HQ Processing</strong>.
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/ops/dispatch" className="rounded-full bg-kisahomi-forest px-3.5 py-1.5 text-xs font-bold text-white hover:bg-kisahomi-forest-light">
            Open Live GPS Dispatch
          </a>
          <a href="/ops/processing" className="rounded-full border border-kisahomi-forest/25 bg-white px-3.5 py-1.5 text-xs font-bold text-kisahomi-forest hover:bg-kisahomi-cream">
            Open Processing Tickets
          </a>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" />
          {notice}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="kisahomi-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
            Tracked SKU-Hub Lines
          </p>
          <p className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
            {balances.length}
          </p>
        </div>
        <div className="kisahomi-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
            Low-Stock Alerts (&le; 10 units)
          </p>
          <p className="mt-1 font-serif text-3xl font-bold text-amber-600">{lowStockCount}</p>
        </div>
        <div className="kisahomi-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
            Recent Movements Logged
          </p>
          <p className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
            {movements.length}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Log Stock Movement */}
        <form onSubmit={handleLogMovement} className="kisahomi-card space-y-4 p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <PlusCircle className="h-5 w-5 text-kisahomi-leaf" />
            Record Stock Movement
          </h2>

          <div>
            <label className="block text-xs font-semibold text-kisahomi-ink">Hub / Store</label>
            <select
              value={form.site_code}
              onChange={(e) => setForm({ ...form, site_code: e.target.value })}
              className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
            >
              {HUB_OPTIONS.map((h) => (
                <option key={h.code} value={h.code}>
                  {h.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-kisahomi-ink">Product</label>
            <select
              value={form.product_sku}
              onChange={(e) => setForm({ ...form, product_sku: e.target.value })}
              className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
            >
              {products.length > 0 ? (
                products.map((p) => (
                  <option key={p.sku} value={p.sku}>
                    {p.name} ({p.unit})
                  </option>
                ))
              ) : (
                <option value="KSH-PRD-HIB-500">Organic Dried Hibiscus (500g Pack)</option>
              )}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">Movement Type</label>
              <select
                value={form.movement_type}
                onChange={(e) => setForm({ ...form, movement_type: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
              >
                <option value="receipt">Stock Receipt (+)</option>
                <option value="processing_out">Processing Output (+)</option>
                <option value="order_dispatch">Order Dispatch (-)</option>
                <option value="issue">Internal Issue (-)</option>
                <option value="count_adjustment">Stock Count (+/-)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-kisahomi-ink">Quantity</label>
              <input
                type="number"
                required
                step="0.5"
                value={form.qty_delta}
                onChange={(e) => setForm({ ...form, qty_delta: e.target.value })}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button type="submit" disabled={saving} className="kisahomi-btn-primary w-full">
            {saving ? 'Saving...' : 'Post to Inventory Ledger'}
          </button>
        </form>

        {/* Live On-Hand Balances */}
        <div className="kisahomi-card p-6 lg:col-span-7">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <Boxes className="h-5 w-5 text-kisahomi-forest" />
            Live On-Hand Balances by Hub
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-kisahomi-forest/10 text-left text-sm">
              <thead className="bg-kisahomi-sand/60 text-xs font-semibold uppercase text-kisahomi-forest">
                <tr>
                  <th className="px-3 py-2.5">Product</th>
                  <th className="px-3 py-2.5">Hub</th>
                  <th className="px-3 py-2.5 text-right">On Hand</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kisahomi-forest/10">
                {balances.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-3 py-8 text-center text-xs text-kisahomi-muted">
                      No stock movements posted yet. Record your opening stock on the left.
                    </td>
                  </tr>
                ) : (
                  balances.map((b) => (
                    <tr key={`${b.site_code}-${b.sku}`}>
                      <td className="px-3 py-2.5">
                        <p className="font-semibold text-kisahomi-forest">{b.product_name}</p>
                        <p className="font-mono text-[11px] text-kisahomi-muted">{b.sku}</p>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-kisahomi-muted">{b.site_name}</td>
                      <td className="px-3 py-2.5 text-right">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            b.on_hand <= 10
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-kisahomi-leaf/15 text-kisahomi-forest'
                          }`}
                        >
                          {b.on_hand <= 10 && <AlertTriangle className="h-3 w-3" />}
                          {b.on_hand} {b.unit}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
