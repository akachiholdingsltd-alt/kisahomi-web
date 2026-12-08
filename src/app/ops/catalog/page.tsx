'use client';

import { useEffect, useState } from 'react';
import { Tag, PlusCircle, Trash2, Edit3, CheckCircle2, Image as ImageIcon, X } from 'lucide-react';

interface ProductRow {
  id: string;
  sku: string;
  name: string;
  catalog_group: 'produce' | 'input' | 'seedling';
  category: string;
  unit: string;
  description: string;
  base_retail_price_kes: number;
  image_url: string | null;
  member_discount_pct: number | null;
  qr_batch_code: string | null;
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
  is_active: boolean;
}

export default function OpsCatalogPage() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [tab, setTab] = useState<'products' | 'coupons'>('products');
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editingCouponId, setEditingCouponId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const emptyProduct = {
    sku: '',
    name: '',
    catalog_group: 'produce' as 'produce' | 'input' | 'seedling',
    category: 'Botanicals',
    unit: 'kg',
    description: '',
    base_retail_price_kes: '',
    image_url: '',
    member_discount_pct: '25',
    qr_batch_code: '',
    is_published: true,
  };
  const [prodForm, setProdForm] = useState(emptyProduct);

  const emptyCoupon = {
    code: '',
    description: '',
    discount_type: 'percent' as 'percent' | 'fixed_kes',
    discount_value: '10',
    min_order_kes: '0',
    valid_until: '',
    max_uses: '',
    is_active: true,
  };
  const [coupForm, setCoupForm] = useState(emptyCoupon);

  async function loadCatalog() {
    const res = await fetch('/api/v1/ops/catalog');
    if (!res.ok) return;
    const d = await res.json();
    setProducts(d.products || []);
    setCoupons(d.coupons || []);
  }

  useEffect(() => {
    loadCatalog();
  }, []);

  function startEditProduct(p: ProductRow) {
    setEditingProductId(p.id);
    setProdForm({
      sku: p.sku,
      name: p.name,
      catalog_group: p.catalog_group,
      category: p.category,
      unit: p.unit,
      description: p.description,
      base_retail_price_kes: String(p.base_retail_price_kes),
      image_url: p.image_url || '',
      member_discount_pct: p.member_discount_pct !== null ? String(p.member_discount_pct) : '',
      qr_batch_code: p.qr_batch_code || '',
      is_published: p.is_published,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startEditCoupon(c: CouponRow) {
    setEditingCouponId(c.id);
    setCoupForm({
      code: c.code,
      description: c.description || '',
      discount_type: c.discount_type,
      discount_value: String(c.discount_value),
      min_order_kes: String(c.min_order_kes || 0),
      valid_until: c.valid_until ? c.valid_until.slice(0, 10) : '',
      max_uses: c.max_uses ? String(c.max_uses) : '',
      is_active: c.is_active,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);
    const payload = {
      kind: 'product',
      id: editingProductId || undefined,
      sku: prodForm.sku,
      name: prodForm.name,
      catalog_group: prodForm.catalog_group,
      category: prodForm.category,
      unit: prodForm.unit,
      description: prodForm.description,
      base_retail_price_kes: Number(prodForm.base_retail_price_kes || 0),
      image_url: prodForm.image_url.trim() || null,
      member_discount_pct: prodForm.member_discount_pct ? Number(prodForm.member_discount_pct) : null,
      qr_batch_code: prodForm.qr_batch_code.trim() || null,
      is_published: prodForm.is_published,
    };

    const res = await fetch('/api/v1/ops/catalog', {
      method: editingProductId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(d.error || 'Could not save product.');
      return;
    }
    setNotice(editingProductId ? `Updated "${prodForm.name}" across the storefront!` : `Added "${prodForm.name}" to catalog!`);
    setEditingProductId(null);
    setProdForm(emptyProduct);
    loadCatalog();
  }

  async function handleSaveCoupon(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);
    const payload = {
      kind: 'coupon',
      id: editingCouponId || undefined,
      code: coupForm.code,
      description: coupForm.description,
      discount_type: coupForm.discount_type,
      discount_value: Number(coupForm.discount_value),
      min_order_kes: Number(coupForm.min_order_kes || 0),
      valid_until: coupForm.valid_until || null,
      max_uses: coupForm.max_uses ? Number(coupForm.max_uses) : null,
      is_active: coupForm.is_active,
    };

    const res = await fetch('/api/v1/ops/catalog', {
      method: editingCouponId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(d.error || 'Could not save coupon.');
      return;
    }
    setNotice(editingCouponId ? `Updated coupon ${coupForm.code.toUpperCase()}!` : `Created coupon ${coupForm.code.toUpperCase()}!`);
    setEditingCouponId(null);
    setCoupForm(emptyCoupon);
    loadCatalog();
  }

  async function handleDelete(kind: 'product' | 'coupon', id: string) {
    if (!window.confirm(`Permanently delete this ${kind}?`)) return;
    const res = await fetch(`/api/v1/ops/catalog?kind=${kind}&id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      setNotice(`Deleted ${kind}.`);
      loadCatalog();
    }
  }

  async function handleImageFile(file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setProdForm((prev) => ({ ...prev, image_url: String(reader.result || '') }));
    reader.readAsDataURL(file);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Super Admin Storefront CMS
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Catalog, Images, Discounts, QR Codes &amp; Coupons
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Full Super Admin control: add or edit EVERY field on existing products (SKU, price,
          category, unit, member discount, QR batch, image) and edit existing coupons.
        </p>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('products')}
          className={`rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'products' ? 'bg-kisahomi-forest text-white' : 'border border-kisahomi-forest/15 bg-white text-kisahomi-forest'
          }`}
        >
          Products, Seedlings &amp; Inputs ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('coupons')}
          className={`rounded-xl px-4 py-2 text-xs font-bold ${
            tab === 'coupons' ? 'bg-kisahomi-forest text-white' : 'border border-kisahomi-forest/15 bg-white text-kisahomi-forest'
          }`}
        >
          Discount Coupons ({coupons.length})
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" /> {notice}
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {tab === 'products' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveProduct} className="kisahomi-card space-y-3 p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
                {editingProductId ? <Edit3 className="h-5 w-5 text-kisahomi-leaf" /> : <PlusCircle className="h-5 w-5 text-kisahomi-leaf" />}
                {editingProductId ? 'Edit Existing Product' : 'Add New Product'}
              </h2>
              {editingProductId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingProductId(null);
                    setProdForm(emptyProduct);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-600"
                >
                  <X className="h-3.5 w-3.5" /> Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="SKU / Code (e.g. KSH-PRD-HIB)"
                value={prodForm.sku}
                onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 font-mono text-xs"
              />
              <select
                value={prodForm.catalog_group}
                onChange={(e) =>
                  setProdForm({ ...prodForm, catalog_group: e.target.value as 'produce' | 'input' | 'seedling' })
                }
                className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              >
                <option value="produce">Farm Produce</option>
                <option value="seedling">Nursery Seedlings</option>
                <option value="input">Regenerative Bio-Inputs</option>
              </select>
            </div>

            <input
              type="text"
              required
              placeholder="Product Name"
              value={prodForm.name}
              onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
              className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Category"
                value={prodForm.category}
                onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Unit (kg, g, ml, L, seedling)"
                value={prodForm.unit}
                onChange={(e) => setProdForm({ ...prodForm, unit: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                required
                placeholder="Price (KES)"
                value={prodForm.base_retail_price_kes}
                onChange={(e) => setProdForm({ ...prodForm, base_retail_price_kes: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder="Member Disc %"
                value={prodForm.member_discount_pct}
                onChange={(e) => setProdForm({ ...prodForm, member_discount_pct: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="QR Batch Code"
                value={prodForm.qr_batch_code}
                onChange={(e) => setProdForm({ ...prodForm, qr_batch_code: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 font-mono text-xs"
              />
            </div>

            <textarea
              rows={2}
              required
              placeholder="Product Description"
              value={prodForm.description}
              onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
              className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />

            <div className="space-y-1.5 rounded-xl border border-kisahomi-forest/15 bg-kisahomi-cream/40 p-3">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1 text-xs font-semibold text-kisahomi-forest">
                  <ImageIcon className="h-3.5 w-3.5 text-kisahomi-leaf" /> Product Image URL or Upload
                </label>
                {prodForm.image_url && (
                  <button
                    type="button"
                    onClick={() => setProdForm({ ...prodForm, image_url: '' })}
                    className="text-[11px] font-semibold text-red-600 hover:underline"
                  >
                    Remove Image
                  </button>
                )}
              </div>
              <input
                type="text"
                placeholder="Image URL or upload file below"
                value={prodForm.image_url}
                onChange={(e) => setProdForm({ ...prodForm, image_url: e.target.value })}
                className="w-full rounded-lg border border-kisahomi-forest/20 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-kisahomi-muted"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-kisahomi-forest">
              <input
                type="checkbox"
                checked={prodForm.is_published}
                onChange={(e) => setProdForm({ ...prodForm, is_published: e.target.checked })}
              />
              Published on Live CHIRO Storefront
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-full bg-kisahomi-forest py-2.5 text-xs font-bold text-white hover:bg-kisahomi-forest-light disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingProductId ? 'Save Changes to Product' : 'Publish New Product'}
            </button>
          </form>

          <div className="space-y-2.5 lg:col-span-7">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              All Catalog Entries ({products.length})
            </h2>
            {products.map((p) => (
              <div key={p.id} className="kisahomi-card flex items-center justify-between gap-3 p-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-kisahomi-forest/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-kisahomi-forest">
                      {p.sku}
                    </span>
                    <span className="text-xs font-bold text-kisahomi-forest">{p.name}</span>
                    {!p.is_published && (
                      <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                        Draft
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-kisahomi-muted">
                    KES {Number(p.base_retail_price_kes).toLocaleString()} / {p.unit} &bull; {p.catalog_group} &bull; QR:{' '}
                    {p.qr_batch_code || 'None'}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEditProduct(p)}
                    className="inline-flex items-center gap-1 rounded-full bg-kisahomi-forest px-3 py-1.5 text-[11px] font-bold text-white hover:bg-kisahomi-forest-light"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete('product', p.id)}
                    className="rounded-full border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveCoupon} className="kisahomi-card space-y-3 p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
                <Tag className="h-5 w-5 text-kisahomi-leaf" />
                {editingCouponId ? 'Edit Existing Coupon' : 'Create Seasonal Coupon'}
              </h2>
              {editingCouponId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCouponId(null);
                    setCoupForm(emptyCoupon);
                  }}
                  className="text-xs font-semibold text-red-600"
                >
                  Cancel
                </button>
              )}
            </div>

            <input
              type="text"
              required
              placeholder="Coupon Code (e.g. HARVEST15)"
              value={coupForm.code}
              onChange={(e) => setCoupForm({ ...coupForm, code: e.target.value })}
              className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 font-mono text-xs uppercase"
            />
            <input
              type="text"
              placeholder="Description"
              value={coupForm.description}
              onChange={(e) => setCoupForm({ ...coupForm, description: e.target.value })}
              className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={coupForm.discount_type}
                onChange={(e) => setCoupForm({ ...coupForm, discount_type: e.target.value as 'percent' | 'fixed_kes' })}
                className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              >
                <option value="percent">Percent (%)</option>
                <option value="fixed_kes">Fixed KES</option>
              </select>
              <input
                type="number"
                required
                placeholder="Value"
                value={coupForm.discount_value}
                onChange={(e) => setCoupForm({ ...coupForm, discount_value: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Min Order (KES)"
                value={coupForm.min_order_kes}
                onChange={(e) => setCoupForm({ ...coupForm, min_order_kes: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
              <input
                type="date"
                value={coupForm.valid_until}
                onChange={(e) => setCoupForm({ ...coupForm, valid_until: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-kisahomi-forest">
              <input
                type="checkbox"
                checked={coupForm.is_active}
                onChange={(e) => setCoupForm({ ...coupForm, is_active: e.target.checked })}
              />
              Active Coupon
            </label>
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-full bg-kisahomi-forest py-2.5 text-xs font-bold text-white hover:bg-kisahomi-forest-light"
            >
              {saving ? 'Saving...' : editingCouponId ? 'Update Coupon' : 'Create Coupon'}
            </button>
          </form>

          <div className="space-y-2.5 lg:col-span-7">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Existing Coupons ({coupons.length})
            </h2>
            {coupons.map((c) => (
              <div key={c.id} className="kisahomi-card flex items-center justify-between gap-3 p-4 text-xs">
                <div>
                  <span className="rounded bg-kisahomi-forest/10 px-2 py-0.5 font-mono font-bold text-kisahomi-forest">
                    {c.code}
                  </span>
                  <span className="ml-2 font-semibold text-kisahomi-leaf">
                    {c.discount_type === 'percent' ? `${c.discount_value}% OFF` : `KES ${c.discount_value} OFF`}
                  </span>
                  <p className="mt-1 text-kisahomi-muted">
                    {c.description || 'Storefront promotion'} &bull; Status: {c.is_active ? 'Active' : 'Paused'}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEditCoupon(c)}
                    className="inline-flex items-center gap-1 rounded-full bg-kisahomi-forest px-3 py-1.5 text-[11px] font-bold text-white"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete('coupon', c.id)}
                    className="rounded-full border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
