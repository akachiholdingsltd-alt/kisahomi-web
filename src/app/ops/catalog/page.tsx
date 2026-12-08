'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  PackagePlus,
  Tag,
  Trash2,
  Upload,
  QrCode,
  CheckCircle2,
  Eye,
  EyeOff,
  Save,
} from 'lucide-react';

interface ProductRow {
  id: string;
  sku: string;
  name: string;
  catalog_group: string;
  category: string;
  unit: string;
  description: string;
  base_retail_price_kes: number;
  image_url?: string | null;
  member_discount_pct?: number | null;
  qr_batch_code?: string | null;
  is_published: boolean;
}

interface CouponRow {
  id: string;
  code: string;
  description: string | null;
  discount_type: 'percent' | 'fixed_kes';
  discount_value: number;
  min_order_kes: number;
  valid_until: string | null;
  max_uses: number | null;
  used_count: number;
  is_active: boolean;
}

export default function OpsCatalogPage() {
  const [tab, setTab] = useState<'products' | 'coupons'>('products');
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [newProd, setNewProd] = useState({
    sku: '',
    name: '',
    catalog_group: 'produce',
    category: 'Botanicals & Herbs',
    unit: '500g Pack',
    description: '',
    base_retail_price_kes: '',
    member_discount_pct: '',
    qr_batch_code: '',
    image_url: '',
  });

  const [newCoupon, setNewCoupon] = useState({
    code: '',
    description: '',
    discount_type: 'percent',
    discount_value: '10',
    min_order_kes: '0',
    valid_until: '',
    max_uses: '',
  });

  async function refresh() {
    const res = await fetch('/api/v1/ops/catalog');
    if (res.ok) {
      const d = await res.json();
      setProducts(d.products || []);
      setCoupons(d.coupons || []);
    } else if (res.status === 403) {
      setError('Super Admin or Director access required.');
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function uploadImageFile(file: File): Promise<string | null> {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('folder', 'catalog');
    const res = await fetch('/api/v1/ops/evidence', { method: 'POST', body: fd });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || 'Image upload failed.');
      return null;
    }
    return d.url || null;
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);

    const res = await fetch('/api/v1/ops/catalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'product',
        ...newProd,
        base_retail_price_kes: Number(newProd.base_retail_price_kes || 0),
        member_discount_pct: newProd.member_discount_pct ? Number(newProd.member_discount_pct) : null,
        qr_batch_code: newProd.qr_batch_code || null,
        image_url: newProd.image_url || null,
      }),
    });
    const d = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(d.error || 'Could not add product.');
      return;
    }
    setNotice(`Added "${newProd.name}" to CHIRO Marketplace.`);
    setNewProd({
      sku: '',
      name: '',
      catalog_group: 'produce',
      category: 'Botanicals & Herbs',
      unit: '500g Pack',
      description: '',
      base_retail_price_kes: '',
      member_discount_pct: '',
      qr_batch_code: '',
      image_url: '',
    });
    refresh();
  }

  async function handleQuickSaveProduct(p: ProductRow) {
    setNotice(null);
    const res = await fetch('/api/v1/ops/catalog', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'product',
        id: p.id,
        name: p.name,
        description: p.description,
        base_retail_price_kes: Number(p.base_retail_price_kes),
        member_discount_pct: p.member_discount_pct ?? null,
        qr_batch_code: p.qr_batch_code || null,
        image_url: p.image_url || null,
        is_published: p.is_published,
      }),
    });
    if (res.ok) {
      setNotice(`Saved changes for ${p.name}.`);
    } else {
      const d = await res.json();
      setError(d.error || 'Update failed.');
    }
  }

  async function handleDeleteProduct(id: string, name: string) {
    if (!confirm(`Delete "${name}" permanently from CHIRO?`)) return;
    const res = await fetch(`/api/v1/ops/catalog?kind=product&id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      setNotice(`Removed "${name}".`);
      refresh();
    }
  }

  async function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);
    const res = await fetch('/api/v1/ops/catalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'coupon',
        code: newCoupon.code,
        description: newCoupon.description,
        discount_type: newCoupon.discount_type,
        discount_value: Number(newCoupon.discount_value),
        min_order_kes: Number(newCoupon.min_order_kes || 0),
        valid_until: newCoupon.valid_until ? new Date(newCoupon.valid_until).toISOString() : null,
        max_uses: newCoupon.max_uses ? Number(newCoupon.max_uses) : null,
      }),
    });
    const d = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(d.error || 'Could not create coupon.');
      return;
    }
    setNotice(`Seasonal coupon "${newCoupon.code.toUpperCase()}" created.`);
    setNewCoupon({
      code: '',
      description: '',
      discount_type: 'percent',
      discount_value: '10',
      min_order_kes: '0',
      valid_until: '',
      max_uses: '',
    });
    refresh();
  }

  async function handleToggleCoupon(c: CouponRow) {
    const res = await fetch('/api/v1/ops/catalog', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'coupon', id: c.id, is_active: !c.is_active }),
    });
    if (res.ok) refresh();
  }

  async function handleDeleteCoupon(id: string) {
    if (!confirm('Delete this coupon permanently?')) return;
    const res = await fetch(`/api/v1/ops/catalog?kind=coupon&id=${id}`, { method: 'DELETE' });
    if (res.ok) refresh();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
            Super Admin Full Store Control
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
            Catalog, Images, Discounts, QR Codes &amp; Coupons
          </h1>
          <p className="mt-1 text-sm text-kisahomi-muted">
            Add, edit, or delete CHIRO products, upload or remove item images, set discounts &amp;
            seasonal coupon codes, and link Scan-to-Soil product QR batches.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('products')}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${
              tab === 'products'
                ? 'bg-kisahomi-forest text-kisahomi-cream'
                : 'border border-kisahomi-forest/20 bg-white text-kisahomi-forest'
            }`}
          >
            Products &amp; Images ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('coupons')}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${
              tab === 'coupons'
                ? 'bg-kisahomi-forest text-kisahomi-cream'
                : 'border border-kisahomi-forest/20 bg-white text-kisahomi-forest'
            }`}
          >
            Seasonal Coupons ({coupons.length})
          </button>
        </div>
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

      {tab === 'products' ? (
        <div className="space-y-6">
          {/* Add New Product Form */}
          <form onSubmit={handleCreateProduct} className="kisahomi-card space-y-3 p-6">
            <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
              <PackagePlus className="h-5 w-5 text-kisahomi-leaf" /> Add New Product, Seedling or Input
            </h2>
            <div className="grid gap-3 sm:grid-cols-4">
              <input
                type="text"
                required
                placeholder="SKU (e.g. KSH-PRD-NEW)"
                value={newProd.sku}
                onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs font-mono"
              />
              <input
                type="text"
                required
                placeholder="Product Name"
                value={newProd.name}
                onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs sm:col-span-2"
              />
              <select
                value={newProd.catalog_group}
                onChange={(e) => setNewProd({ ...newProd, catalog_group: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold"
              >
                <option value="produce">Produce</option>
                <option value="seedling">Seedling</option>
                <option value="input">Farm Input</option>
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <input
                type="text"
                required
                placeholder="Category"
                value={newProd.category}
                onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Unit (e.g. 500g Pack)"
                value={newProd.unit}
                onChange={(e) => setNewProd({ ...newProd, unit: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
              <input
                type="number"
                required
                placeholder="Retail Price (KES)"
                value={newProd.base_retail_price_kes}
                onChange={(e) => setNewProd({ ...newProd, base_retail_price_kes: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="QR Batch Code (optional)"
                value={newProd.qr_batch_code}
                onChange={(e) => setNewProd({ ...newProd, qr_batch_code: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs font-mono"
              />
            </div>
            <textarea
              rows={2}
              required
              placeholder="Product description..."
              value={newProd.description}
              onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
              className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-kisahomi-forest/20 bg-kisahomi-cream px-3 py-2 text-xs font-semibold text-kisahomi-forest">
                <Upload className="h-3.5 w-3.5" />
                {newProd.image_url ? 'Image Uploaded (Replace)' : 'Upload Product Image'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await uploadImageFile(f);
                    if (url) setNewProd((prev) => ({ ...prev, image_url: url }));
                  }}
                />
              </label>
              <button type="submit" disabled={saving} className="kisahomi-btn-primary">
                {saving ? 'Saving...' : 'Add Product to CHIRO'}
              </button>
            </div>
          </form>

          {/* Existing Products Inline Editor */}
          <div className="space-y-3">
            {products.map((p) => (
              <div key={p.id} className="kisahomi-card p-4">
                <div className="grid gap-3 md:grid-cols-12 md:items-center">
                  <div className="md:col-span-3">
                    <p className="font-mono text-[11px] font-bold text-kisahomi-leaf">{p.sku}</p>
                    <input
                      type="text"
                      value={p.name}
                      onChange={(e) =>
                        setProducts((prev) =>
                          prev.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x))
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-kisahomi-forest/20 px-2.5 py-1.5 text-xs font-semibold text-kisahomi-forest"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <textarea
                      rows={2}
                      value={p.description || ''}
                      onChange={(e) =>
                        setProducts((prev) =>
                          prev.map((x) => (x.id === p.id ? { ...x, description: e.target.value } : x))
                        )
                      }
                      className="w-full rounded-lg border border-kisahomi-forest/20 px-2.5 py-1 text-[11px]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 md:col-span-3">
                    <div>
                      <label className="text-[10px] font-semibold text-kisahomi-muted">Price (KES)</label>
                      <input
                        type="number"
                        value={p.base_retail_price_kes}
                        onChange={(e) =>
                          setProducts((prev) =>
                            prev.map((x) =>
                              x.id === p.id
                                ? { ...x, base_retail_price_kes: Number(e.target.value) }
                                : x
                            )
                          )
                        }
                        className="w-full rounded-lg border border-kisahomi-forest/20 px-2 py-1 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-kisahomi-muted">QR Batch</label>
                      <input
                        type="text"
                        placeholder="KSH-2026-..."
                        value={p.qr_batch_code || ''}
                        onChange={(e) =>
                          setProducts((prev) =>
                            prev.map((x) =>
                              x.id === p.id ? { ...x, qr_batch_code: e.target.value } : x
                            )
                          )
                        }
                        className="w-full rounded-lg border border-kisahomi-forest/20 px-2 py-1 font-mono text-[11px]"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-1.5 md:col-span-3">
                    <label
                      title="Upload custom photo"
                      className="cursor-pointer rounded-lg border border-kisahomi-forest/20 bg-kisahomi-cream p-1.5 text-kisahomi-forest hover:bg-kisahomi-sand"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadImageFile(f);
                          if (url) {
                            const updated = { ...p, image_url: url };
                            setProducts((prev) => prev.map((x) => (x.id === p.id ? updated : x)));
                            await handleQuickSaveProduct(updated);
                          }
                        }}
                      />
                    </label>
                    {p.qr_batch_code && (
                      <Link
                        href={`/trace/${p.qr_batch_code}`}
                        target="_blank"
                        title="Open QR Passport"
                        className="rounded-lg border border-kisahomi-forest/20 bg-white p-1.5 text-kisahomi-forest"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                      </Link>
                    )}
                    <button
                      type="button"
                      title={p.is_published ? 'Hide from CHIRO' : 'Publish to CHIRO'}
                      onClick={() => {
                        const updated = { ...p, is_published: !p.is_published };
                        setProducts((prev) => prev.map((x) => (x.id === p.id ? updated : x)));
                        handleQuickSaveProduct(updated);
                      }}
                      className="rounded-lg border border-kisahomi-forest/20 bg-white p-1.5 text-kisahomi-forest"
                    >
                      {p.is_published ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 text-amber-600" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickSaveProduct(p)}
                      className="inline-flex items-center gap-1 rounded-lg bg-kisahomi-forest px-2.5 py-1.5 text-[11px] font-bold text-white"
                    >
                      <Save className="h-3 w-3" /> Save
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id, p.name)}
                      className="rounded-lg bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleCreateCoupon} className="kisahomi-card space-y-3 p-6 lg:col-span-5">
            <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
              <Tag className="h-5 w-5 text-kisahomi-leaf" /> Create Seasonal Coupon
            </h2>
            <input
              type="text"
              required
              placeholder="Coupon Code (e.g. HARVEST15)"
              value={newCoupon.code}
              onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
              className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 font-mono text-sm uppercase"
            />
            <input
              type="text"
              placeholder="Description (e.g. Long Rains Planting Promo)"
              value={newCoupon.description}
              onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
              className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newCoupon.discount_type}
                onChange={(e) => setNewCoupon({ ...newCoupon, discount_type: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold"
              >
                <option value="percent">% Off Order</option>
                <option value="fixed_kes">Fixed KES Off</option>
              </select>
              <input
                type="number"
                required
                placeholder="Value (e.g. 15)"
                value={newCoupon.discount_value}
                onChange={(e) => setNewCoupon({ ...newCoupon, discount_value: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                value={newCoupon.valid_until}
                onChange={(e) => setNewCoupon({ ...newCoupon, valid_until: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder="Max Uses (optional)"
                value={newCoupon.max_uses}
                onChange={(e) => setNewCoupon({ ...newCoupon, max_uses: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
            </div>
            <button type="submit" disabled={saving} className="kisahomi-btn-primary w-full">
              {saving ? 'Creating...' : 'Activate Seasonal Coupon'}
            </button>
          </form>

          <div className="kisahomi-card p-6 lg:col-span-7">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Active &amp; Paused Coupons ({coupons.length})
            </h2>
            <div className="mt-4 space-y-2.5">
              {coupons.length === 0 ? (
                <p className="rounded-xl bg-kisahomi-cream p-6 text-center text-xs text-kisahomi-muted">
                  No seasonal coupons yet. Create one on the left.
                </p>
              ) : (
                coupons.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-kisahomi-cream px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-mono text-sm font-bold text-kisahomi-forest">{c.code}</p>
                      <p className="text-kisahomi-muted">
                        {c.discount_type === 'percent'
                          ? `${c.discount_value}% Off`
                          : `KES ${c.discount_value} Off`}{' '}
                        &bull; Used {c.used_count}
                        {c.max_uses ? `/${c.max_uses}` : ''}
                        {c.description ? ` • ${c.description}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleCoupon(c)}
                        className={`rounded-lg px-2.5 py-1 font-bold ${
                          c.is_active
                            ? 'bg-kisahomi-leaf/15 text-kisahomi-forest'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {c.is_active ? 'Active (Pause)' : 'Paused (Resume)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCoupon(c.id)}
                        className="rounded-lg bg-red-50 p-1.5 text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
