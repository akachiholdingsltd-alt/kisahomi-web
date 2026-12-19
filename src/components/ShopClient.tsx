'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { CatalogProduct } from '@/lib/fallback-data';
import { SHOP_PRODUCT_MEDIA, proxiedImage } from '@/lib/shop-media';
import { SEEDLING_AGRONOMY, SEEDLING_AGRONOMY_LIST } from '@/lib/seedling-agronomy';
import { KENYA_47_COUNTIES } from '@/lib/kenya-counties';
import SafeMediaImage from '@/components/SafeMediaImage';
import HumanCheck, { type HumanCheckValue } from '@/components/HumanCheck';
import {
  ShoppingCart,
  ShieldCheck,
  Calculator,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  X,
  Sprout,
  BookOpen,
  CreditCard,
  Smartphone,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';

type BuyerTier = 'consumer' | 'retailer' | 'wholesaler';
type CatalogFilter = 'all' | 'produce' | 'farm_input' | 'seedling';

interface CartLine {
  product: CatalogProduct;
  qty: number;
}

export default function ShopClient({ products }: { products: CatalogProduct[] }) {
  const [tier, setTier] = useState<BuyerTier>('consumer');
  const [filter, setFilter] = useState<CatalogFilter>('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<'summary' | 'checkout'>('summary');
  const [calcAcres, setCalcAcres] = useState(0.5);
  const [selectedSeedlingSku, setSelectedSeedlingSku] = useState<string>('KSH-SDL-HIB');
  const [memberDiscount, setMemberDiscount] = useState<{
    isInternalMember: boolean;
    memberLabel?: string;
    seedlingDiscountPct: number;
    productServiceDiscountPct: number;
  }>({ isInternalMember: false, seedlingDiscountPct: 0, productServiceDiscountPct: 0 });

  useEffect(() => {
    fetch('/api/v1/auth/member-status')
      .then((r) => r.json())
      .then((d) => {
        if (d.isInternalMember) setMemberDiscount(d);
      })
      .catch(() => {});
  }, []);

  const [checkoutForm, setCheckoutForm] = useState({
    contact_name: '',
    business_name: '',
    phone: '',
    email: '',
    delivery_county: 'Nairobi',
    delivery_address: '',
    payment_method: 'mpesa_stk' as 'mpesa_stk' | 'card',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [humanCheck, setHumanCheck] = useState<HumanCheckValue>({ a: 4, b: 3, answer: '', honeypot: '', verified: false });
  const [orderConfirmation, setOrderConfirmation] = useState<{
    orderNumber: string;
    paymentMethod: 'mpesa_stk' | 'card';
    totalKes: number;
    mpesaMessage?: string;
  } | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  function getTierPrice(
    product: CatalogProduct,
    activeTier: BuyerTier
  ): { price: number; originalPrice: number; moq: number; discountPct: number } {
    const found = product.tiers.find((t) => t.tier === activeTier);
    const tierPrice = found ? found.unit_price_kes : product.base_retail_price_kes;
    const moq = found ? found.min_qty : 1;

    if (memberDiscount.isInternalMember) {
      const pct =
        product.catalog_group === 'seedling'
          ? memberDiscount.seedlingDiscountPct
          : memberDiscount.productServiceDiscountPct;
      if (pct > 0) {
        const discounted = Math.max(1, Math.round(product.base_retail_price_kes * (1 - pct / 100) * 100) / 100);
        if (discounted < tierPrice) {
          return {
            price: discounted,
            originalPrice: product.base_retail_price_kes,
            moq: 1,
            discountPct: pct,
          };
        }
      }
    }
    return { price: tierPrice, originalPrice: product.base_retail_price_kes, moq, discountPct: 0 };
  }

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (filter !== 'all' && p.catalog_group !== filter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, filter, search]);

  function addToCart(product: CatalogProduct) {
    const { moq } = getTierPrice(product, tier);
    setCart((prev) => {
      const existing = prev.find((l) => l.product.id === product.id);
      if (existing) {
        return prev.map((l) =>
          l.product.id === product.id ? { ...l, qty: l.qty + (tier === 'consumer' ? 1 : moq) } : l
        );
      }
      return [...prev, { product, qty: moq }];
    });
    setOrderConfirmation(null);
    setCheckoutStep('summary');
    setDrawerOpen(true);
  }

  function updateQty(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((l) => (l.product.id === productId ? { ...l, qty: Math.max(0, l.qty + delta) } : l))
        .filter((l) => l.qty > 0)
    );
  }

  const cartSubtotal = cart.reduce((sum, line) => {
    const { price } = getTierPrice(line.product, tier);
    return sum + price * line.qty;
  }, 0);

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    setCheckoutError(null);

    try {
      const idempotencyKey =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

      const res = await fetch('/api/v1/orders/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...checkoutForm,
          buyer_tier: tier,
          idempotency_key: idempotencyKey,
          items: cart.map((l) => ({
            product_id: l.product.id,
            sku: l.product.sku,
            name: l.product.name,
            qty: l.qty,
            unit_price_kes: getTierPrice(l.product, tier).price,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not place order.');

      const orderTotal = data.total_kes || cartSubtotal;
      let mpesaMessage: string | undefined;
      if (checkoutForm.payment_method === 'mpesa_stk') {
        const stkRes = await fetch('/api/v1/payments/mpesa/stk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            order_id: data.order_id,
            order_number: data.order_number,
            phone: checkoutForm.phone,
            amount_kes: orderTotal,
          }),
        });
        const stkData = await stkRes.json();
        mpesaMessage = stkData.message || stkData.error;
      } else {
        mpesaMessage = `Order ${data.order_number} confirmed for Card payment (KES ${orderTotal.toLocaleString()}). Our secure Visa/Mastercard payment link is being dispatched to ${checkoutForm.email || checkoutForm.phone} to complete your transaction.`;
      }

      setOrderConfirmation({
        orderNumber: data.order_number || 'KSH-ORDER',
        paymentMethod: checkoutForm.payment_method,
        totalKes: orderTotal,
        mpesaMessage,
      });
      setCart([]);
      setCheckoutStep('summary');
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Checkout error.');
    } finally {
      setSubmitting(false);
    }
  }

  const activeSeedlingSpec =
    SEEDLING_AGRONOMY[selectedSeedlingSku] || SEEDLING_AGRONOMY['KSH-SDL-HIB'];
  const calcSeedlingCount = Math.max(1, Math.round(calcAcres * activeSeedlingSpec.perAcre));
  const calcVermicompostBags = Math.max(
    1,
    Math.ceil(calcAcres * activeSeedlingSpec.vermicompostBagsPerAcre)
  );
  const calcFoliarLitres = Math.max(
    0.5,
    +(calcAcres * activeSeedlingSpec.foliarLitresPerAcre).toFixed(1)
  );
  const calcNeemLitres = Math.max(
    0.5,
    +(calcAcres * activeSeedlingSpec.neemLitresPerAcre).toFixed(1)
  );
  const calcFoliarBottles = Math.max(1, Math.ceil(calcFoliarLitres));
  const calcNeemBottles = Math.max(1, Math.ceil(calcNeemLitres));

  const matchedSeedlingProduct = products.find((p) => p.sku === activeSeedlingSpec.sku);
  const matchedVermiProduct = products.find((p) => p.sku === 'KSH-INP-FERT-25');
  const matchedFoliarProduct = products.find((p) => p.sku === 'KSH-INP-FOL-1L');
  const matchedNeemProduct = products.find((p) => p.sku === 'KSH-INP-BIO-1L');

  const kitSeedlingCost = matchedSeedlingProduct
    ? getTierPrice(matchedSeedlingProduct, tier).price * calcSeedlingCount
    : 0;
  const kitVermiCost = matchedVermiProduct
    ? getTierPrice(matchedVermiProduct, tier).price * calcVermicompostBags
    : 0;
  const kitFoliarCost = matchedFoliarProduct
    ? getTierPrice(matchedFoliarProduct, tier).price * calcFoliarBottles
    : 0;
  const kitNeemCost = matchedNeemProduct
    ? getTierPrice(matchedNeemProduct, tier).price * calcNeemBottles
    : 0;
  const kitTotalEstimatedKes = kitSeedlingCost + kitVermiCost + kitFoliarCost + kitNeemCost;

  function addFullKitToCart() {
    const itemsToAdd: Array<{ product: CatalogProduct | undefined; qty: number }> = [
      { product: matchedSeedlingProduct, qty: calcSeedlingCount },
      { product: matchedVermiProduct, qty: calcVermicompostBags },
      { product: matchedFoliarProduct, qty: calcFoliarBottles },
      { product: matchedNeemProduct, qty: calcNeemBottles },
    ];
    setCart((prev) => {
      let next = [...prev];
      for (const entry of itemsToAdd) {
        if (!entry.product || entry.qty <= 0) continue;
        const idx = next.findIndex((l) => l.product.id === entry.product!.id);
        if (idx >= 0) {
          next[idx] = { ...next[idx], qty: next[idx].qty + entry.qty };
        } else {
          next.push({ product: entry.product, qty: entry.qty });
        }
      }
      return next;
    });
    setOrderConfirmation(null);
    setCheckoutStep('summary');
    setDrawerOpen(true);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* CHIRO — Powered by KISAHOMI Virtual Marketplace Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-kisahomi-forest/20 bg-kisahomi-forest text-kisahomi-cream shadow-xl">
        <img loading="lazy" decoding="async"
          src="/home/chiro-store.webp"
          alt="CHIRO — Virtual Agricultural Produce Marketplace Powered by KISAHOMI"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="relative z-10 grid items-center gap-6 bg-gradient-to-r from-kisahomi-forest/95 via-kisahomi-forest/80 to-kisahomi-forest/45 p-6 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-kisahomi-gold/40 bg-white/95 px-3.5 py-1.5 shadow-sm">
              <img loading="lazy" decoding="async"
                src="/brand/kisahomi-logo.webp"
                alt="KISAHOMI"
                className="h-7 w-7 object-contain"
              />
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-kisahomi-forest">
                Powered by KISAHOMI
              </span>
            </div>
            <h1 className="mt-4 font-serif text-5xl font-bold tracking-wider text-kisahomi-gold sm:text-6xl">
              CHIRO
            </h1>
            <p className="mt-1 text-xs font-bold uppercase tracking-[0.2em] text-kisahomi-cream/85">
              Virtual Agricultural Marketplace &bull; Direct from Living Soils
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-kisahomi-cream/90">
              Shop aggregated organic botanicals, artisanal flours, raw wildflower honey, fresh
              indigenous greens, vermicompost inputs, and certified seedlings—with Consumer,
              Retailer (10+), and Wholesaler (50+) pricing.
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 lg:col-span-4 lg:items-end">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-2 rounded-2xl bg-kisahomi-gold px-6 py-3.5 text-sm font-extrabold text-kisahomi-ink shadow-lg transition hover:bg-[#d8aa3e]"
            >
              <ShoppingCart className="h-4 w-4" />
              Cart ({cart.reduce((s, l) => s + l.qty, 0)}) &bull; KES {cartSubtotal.toLocaleString()}
            </button>
            <span className="text-xs text-kisahomi-cream/80">
              Delivering across all 47 Counties of Kenya
            </span>
          </div>
        </div>
      </section>

      {memberDiscount.isInternalMember && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-kisahomi-gold/40 bg-kisahomi-forest px-5 py-3.5 text-sm text-kisahomi-cream shadow-sm">
          <div>
            <p className="font-bold text-kisahomi-gold">
              {memberDiscount.memberLabel || 'KISAHOMI Internal Farmer Member'} Recognized
            </p>
            <p className="text-xs text-kisahomi-cream/90">
              Your automatic member pricing is active: <strong>30% OFF all Seedlings</strong> &amp;{' '}
              <strong>15% OFF all KISAHOMI Produce &amp; Farm Inputs</strong>.
            </p>
          </div>
          <Link href="/partners" className="rounded-xl bg-kisahomi-gold px-3.5 py-1.5 text-xs font-bold text-kisahomi-ink">
            View Partner Discounts &rarr;
          </Link>
        </div>
      )}

      {/* Tier Switcher + Filters */}
      <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-kisahomi-forest/10 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-kisahomi-muted">
            Buyer Tier:
          </span>
          {(['consumer', 'retailer', 'wholesaler'] as BuyerTier[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTier(t)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                tier === t
                  ? 'bg-kisahomi-forest text-kisahomi-cream'
                  : 'bg-kisahomi-sand/70 text-kisahomi-forest hover:bg-kisahomi-sand'
              }`}
            >
              {t}
              {t === 'retailer' ? ' (15% off • 10+)' : t === 'wholesaler' ? ' (28% off • 50+)' : ''}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'produce', label: 'Aggregated Produce' },
              { id: 'farm_input', label: 'Farm Inputs' },
              { id: 'seedling', label: 'Seedlings' },
            ] as { id: CatalogFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === tab.id
                  ? 'bg-kisahomi-leaf text-white'
                  : 'text-kisahomi-muted hover:bg-kisahomi-sand/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="rounded-lg border border-kisahomi-forest/20 px-3 py-1.5 text-xs outline-none focus:border-kisahomi-forest"
          />
        </div>
      </div>

      {/* Product Grid with Real Product & Farm Photography */}
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredProducts.map((product) => {
          const { price, originalPrice, moq, discountPct } = getTierPrice(product, tier);
          const media = SHOP_PRODUCT_MEDIA[product.sku];
          return (
            <div
              key={product.id}
              className="kisahomi-card flex flex-col justify-between overflow-hidden"
            >
              <div>
                <div className="relative flex h-56 w-full items-center justify-center overflow-hidden bg-[#f9f6ef] p-3">
                  <SafeMediaImage
                    src={media ? proxiedImage(media.url) : '/brand/kisahomi-logo.webp'}
                    alt={product.name}
                    className="max-h-full max-w-full object-contain transition-transform duration-300 hover:scale-105"
                  />
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-kisahomi-forest shadow-xs backdrop-blur-xs">
                      {product.category}
                    </span>
                    {product.brix_badge_enabled && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-kisahomi-forest/90 px-2.5 py-0.5 text-[11px] font-semibold text-kisahomi-gold shadow-xs">
                        <ShieldCheck className="h-3 w-3" />
                        Brix Verified
                      </span>
                    )}
                  </div>
                  {media && (
                    <span className="absolute bottom-1.5 right-2 rounded bg-black/45 px-1.5 py-0.5 text-[9px] text-white/85">
                      {media.credit}
                    </span>
                  )}
                </div>

                <div className="p-5 pb-3">
                  <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
                    {product.name}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-kisahomi-muted">
                    {product.description}
                  </p>

                  {product.batch_code && (
                    <Link
                      href={`/trace/${product.batch_code}`}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-kisahomi-lake underline hover:text-kisahomi-forest"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Inspect Soil &amp; Brix Passport ({product.batch_code})
                    </Link>
                  )}
                </div>
              </div>

              <div className="mx-5 mb-5 mt-2 flex items-end justify-between border-t border-kisahomi-forest/10 pt-4">
                <div>
                  <div className="flex items-baseline gap-2">
                    <p className="font-serif text-xl font-bold text-kisahomi-forest">
                      KES {price.toLocaleString()}
                    </p>
                    {discountPct > 0 && (
                      <span className="text-xs text-kisahomi-muted line-through">
                        KES {originalPrice.toLocaleString()}
                      </span>
                    )}
                  </div>
                  {discountPct > 0 && (
                    <span className="inline-block rounded bg-kisahomi-leaf/15 px-1.5 py-0.5 text-[10px] font-bold text-kisahomi-leaf">
                      Member -{discountPct}%
                    </span>
                  )}
                  <p className="text-xs text-kisahomi-muted">
                    {product.unit} {moq > 1 ? `• MOQ ${moq}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => addToCart(product)}
                  className="rounded-xl bg-kisahomi-forest px-4 py-2 text-xs font-semibold text-kisahomi-cream transition hover:bg-kisahomi-leaf"
                >
                  Add to Cart
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Farm Kit Acreage Calculator */}
      <section className="mt-14 rounded-3xl border border-kisahomi-forest/15 bg-kisahomi-sand/60 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
              <Calculator className="h-4 w-4" />
              All-Seedling Farm Input &amp; Planting Estimator
            </div>
            <h2 className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
              Plan Your Regenerative Farm Kit
            </h2>
            <p className="mt-1 text-xs text-kisahomi-muted">
              Choose any KISAHOMI seedling and set your acreage to calculate exact plant population,
              organic fertilizer, foliar &amp; neem inputs, and a field planting guide.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div>
              <label
                htmlFor="kit-seedling-select"
                className="block text-[11px] font-bold uppercase tracking-wider text-kisahomi-forest"
              >
                Select Seedling Crop
              </label>
              <select
                id="kit-seedling-select"
                value={selectedSeedlingSku}
                onChange={(e) => setSelectedSeedlingSku(e.target.value)}
                className="mt-1 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs font-semibold text-kisahomi-forest sm:w-64"
              >
                {SEEDLING_AGRONOMY_LIST.map((spec) => (
                  <option key={spec.sku} value={spec.sku}>
                    {spec.name} ({spec.perAcre.toLocaleString()}/ac)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="acre-slider" className="text-xs font-bold text-kisahomi-forest">
                  Acreage: {calcAcres} ac
                </label>
                <div className="flex gap-1">
                  {[0.125, 0.25, 0.5, 1, 2].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCalcAcres(val)}
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                        calcAcres === val
                          ? 'bg-kisahomi-forest text-white'
                          : 'bg-white text-kisahomi-forest hover:bg-kisahomi-cream'
                      }`}
                    >
                      {val === 0.125 ? '⅛' : val === 0.25 ? '¼' : val === 0.5 ? '½' : val} ac
                    </button>
                  ))}
                </div>
              </div>
              <input
                id="acre-slider"
                type="range"
                min="0.125"
                max="5"
                step="0.125"
                value={calcAcres}
                onChange={(e) => setCalcAcres(Number(e.target.value))}
                className="mt-1.5 w-full accent-kisahomi-forest sm:w-48"
              />
            </div>
          </div>
        </div>

        {/* Calculated Kit Quantities */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-kisahomi-leaf/25 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold text-kisahomi-leaf">
              {activeSeedlingSpec.name}
            </p>
            <p className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
              {calcSeedlingCount.toLocaleString()}{' '}
              <span className="text-sm font-normal text-kisahomi-muted">
                {activeSeedlingSpec.unitLabel}
              </span>
            </p>
            <p className="mt-1 text-[11px] text-kisahomi-muted">
              {activeSeedlingSpec.perAcre.toLocaleString()}/ac &bull; {activeSeedlingSpec.spacing}
            </p>
            {kitSeedlingCost > 0 && (
              <p className="mt-1 text-xs font-bold text-kisahomi-forest">
                Est. KES {kitSeedlingCost.toLocaleString()}
              </p>
            )}
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="text-xs text-kisahomi-muted">Vermicompost Fertilizer (25 kg)</p>
            <p className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
              {calcVermicompostBags} bags
            </p>
            <p className="mt-1 text-[11px] text-kisahomi-muted">
              {activeSeedlingSpec.vermicompostBagsPerAcre} bags/ac recommended
            </p>
            {kitVermiCost > 0 && (
              <p className="mt-1 text-xs font-bold text-kisahomi-forest">
                Est. KES {kitVermiCost.toLocaleString()}
              </p>
            )}
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="text-xs text-kisahomi-muted">Botanical Mineral Foliar Spray</p>
            <p className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
              {calcFoliarLitres} L{' '}
              <span className="text-xs font-normal text-kisahomi-muted">
                ({calcFoliarBottles} × 1L)
              </span>
            </p>
            <p className="mt-1 text-[11px] text-kisahomi-muted">
              {activeSeedlingSpec.foliarLitresPerAcre} L/ac Brix &amp; immunity feed
            </p>
            {kitFoliarCost > 0 && (
              <p className="mt-1 text-xs font-bold text-kisahomi-forest">
                Est. KES {kitFoliarCost.toLocaleString()}
              </p>
            )}
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="text-xs text-kisahomi-muted">Cold-Pressed Neem Biopesticide</p>
            <p className="mt-1 font-serif text-2xl font-bold text-kisahomi-forest">
              {calcNeemLitres} L{' '}
              <span className="text-xs font-normal text-kisahomi-muted">
                ({calcNeemBottles} × 1L)
              </span>
            </p>
            <p className="mt-1 text-[11px] text-kisahomi-muted">
              {activeSeedlingSpec.neemLitresPerAcre} L/ac pollinator-safe protection
            </p>
            {kitNeemCost > 0 && (
              <p className="mt-1 text-xs font-bold text-kisahomi-forest">
                Est. KES {kitNeemCost.toLocaleString()}
              </p>
            )}
          </div>
        </div>

        {/* Brief Planting Guide & One-Click Add Kit */}
        <div className="mt-5 rounded-2xl border border-kisahomi-forest/15 bg-white p-5 shadow-xs">
          <div className="flex flex-col justify-between gap-3 border-b border-kisahomi-forest/10 pb-4 sm:flex-row sm:items-center">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-kisahomi-leaf">
                <BookOpen className="h-3.5 w-3.5" /> Brief Regenerative Planting Guide
              </p>
              <h3 className="mt-0.5 font-serif text-lg font-bold text-kisahomi-forest">
                {activeSeedlingSpec.name}{' '}
                <span className="text-sm font-normal italic text-kisahomi-muted">
                  ({activeSeedlingSpec.botanicalName})
                </span>
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {kitTotalEstimatedKes > 0 && (
                <div className="text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-kisahomi-muted">
                    Estimated Kit Total ({tier})
                  </p>
                  <p className="font-serif text-lg font-bold text-kisahomi-forest">
                    KES {kitTotalEstimatedKes.toLocaleString()}
                  </p>
                </div>
              )}
              <button
                type="button"
                onClick={addFullKitToCart}
                className="inline-flex items-center gap-1.5 rounded-xl bg-kisahomi-forest px-4 py-2.5 text-xs font-bold text-kisahomi-cream transition hover:bg-kisahomi-leaf"
              >
                <Sprout className="h-4 w-4" /> Add Full Kit to Cart
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-kisahomi-cream/70 px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-kisahomi-muted">
                Recommended Spacing
              </p>
              <p className="mt-0.5 text-xs font-semibold text-kisahomi-forest">
                {activeSeedlingSpec.spacing}
              </p>
            </div>
            <div className="rounded-xl bg-kisahomi-cream/70 px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-kisahomi-muted">
                Ideal Soil pH
              </p>
              <p className="mt-0.5 text-xs font-semibold text-kisahomi-forest">
                {activeSeedlingSpec.soilPh}
              </p>
            </div>
            <div className="rounded-xl bg-kisahomi-cream/70 px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-kisahomi-muted">
                Time to First Harvest
              </p>
              <p className="mt-0.5 text-xs font-semibold text-kisahomi-forest">
                {activeSeedlingSpec.maturity}
              </p>
            </div>
            <div className="rounded-xl bg-kisahomi-cream/70 px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-kisahomi-muted">
                Expected Yield / Acre
              </p>
              <p className="mt-0.5 text-xs font-semibold text-kisahomi-forest">
                {activeSeedlingSpec.expectedYieldPerAcre}
              </p>
            </div>
          </div>

          <ol className="mt-4 grid gap-2.5 text-xs text-kisahomi-ink sm:grid-cols-2">
            {activeSeedlingSpec.plantingSteps.map((step, i) => (
              <li key={i} className="flex items-start gap-2 rounded-xl bg-kisahomi-sand/35 p-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-kisahomi-forest text-[10px] font-bold text-white">
                  {i + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Slide-over Cart & Checkout Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col bg-kisahomi-cream shadow-2xl">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-kisahomi-forest/15 px-5 py-4">
              <div>
                <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
                  {orderConfirmation
                    ? 'Order Confirmed'
                    : checkoutStep === 'summary'
                      ? 'Confirm Order Summary'
                      : 'Checkout & Payment'}
                </h2>
                <p className="text-xs capitalize text-kisahomi-muted">
                  {tier} pricing active &bull;{' '}
                  {cart.reduce((s, l) => s + l.qty, 0)} item
                  {cart.reduce((s, l) => s + l.qty, 0) === 1 ? '' : 's'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-kisahomi-muted hover:bg-kisahomi-sand"
                aria-label="Close cart"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 2-Step Progress Indicator */}
            {cart.length > 0 && !orderConfirmation && (
              <div className="grid grid-cols-2 border-b border-kisahomi-forest/10 bg-white/70 px-5 py-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => setCheckoutStep('summary')}
                  className={`flex items-center gap-1.5 font-semibold transition ${
                    checkoutStep === 'summary'
                      ? 'text-kisahomi-forest'
                      : 'text-kisahomi-muted hover:text-kisahomi-forest'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                      checkoutStep === 'summary'
                        ? 'bg-kisahomi-forest text-white'
                        : 'bg-kisahomi-leaf/20 text-kisahomi-forest'
                    }`}
                  >
                    1
                  </span>
                  Order Summary
                </button>
                <button
                  type="button"
                  onClick={() => setCheckoutStep('checkout')}
                  className={`flex items-center justify-end gap-1.5 font-semibold transition ${
                    checkoutStep === 'checkout'
                      ? 'text-kisahomi-forest'
                      : 'text-kisahomi-muted hover:text-kisahomi-forest'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                      checkoutStep === 'checkout'
                        ? 'bg-kisahomi-forest text-white'
                        : 'bg-kisahomi-forest/10 text-kisahomi-muted'
                    }`}
                  >
                    2
                  </span>
                  Delivery &amp; Pay
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-5">
              {orderConfirmation && (
                <div className="mb-5 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 p-4 text-sm text-kisahomi-forest">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-kisahomi-leaf" />
                    <div>
                      <p className="font-bold">Order Placed: {orderConfirmation.orderNumber}</p>
                      <p className="mt-0.5 text-xs font-semibold text-kisahomi-leaf">
                        {orderConfirmation.paymentMethod === 'mpesa_stk'
                          ? 'M-Pesa STK Push Initiated'
                          : 'Card Payment Selected'}{' '}
                        &bull; KES {orderConfirmation.totalKes.toLocaleString()}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-kisahomi-muted">
                        {orderConfirmation.mpesaMessage ||
                          `Thank you! Your order ${orderConfirmation.orderNumber} has been received by our KISAHOMI fulfilment team.`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderConfirmation(null);
                      setDrawerOpen(false);
                    }}
                    className="mt-4 w-full rounded-xl border border-kisahomi-forest/20 bg-white px-4 py-2 text-xs font-bold text-kisahomi-forest transition hover:bg-kisahomi-sand"
                  >
                    Continue Shopping
                  </button>
                </div>
              )}

              {cart.length === 0 ? (
                !orderConfirmation && (
                  <div className="py-10 text-center">
                    <p className="text-sm text-kisahomi-muted">
                      Your cart is empty. Add farm inputs, seedlings, or produce to check out.
                    </p>
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(false)}
                      className="mt-4 rounded-xl bg-kisahomi-forest px-5 py-2.5 text-xs font-bold text-kisahomi-cream transition hover:bg-kisahomi-leaf"
                    >
                      Browse Shop
                    </button>
                  </div>
                )
              ) : checkoutStep === 'summary' ? (
                /* STEP 1: ORDER SUMMARY BEFORE CHECKOUT */
                <div className="flex flex-col gap-4">
                  <p className="text-xs text-kisahomi-muted">
                    Review your items below. You can adjust quantities, continue shopping to add
                    anything you forgot, or proceed to checkout.
                  </p>

                  <div className="space-y-3">
                    {cart.map((line) => {
                      const { price } = getTierPrice(line.product, tier);
                      const lineTotal = price * line.qty;
                      return (
                        <div
                          key={line.product.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-kisahomi-forest/10 bg-white p-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-kisahomi-forest">
                              {line.product.name}
                            </p>
                            <p className="text-xs text-kisahomi-muted">
                              KES {price.toLocaleString()} &times; {line.qty} ={' '}
                              <span className="font-semibold text-kisahomi-forest">
                                KES {lineTotal.toLocaleString()}
                              </span>
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateQty(line.product.id, -1)}
                              className="rounded-lg border border-kisahomi-forest/15 p-1 hover:bg-kisahomi-sand"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center text-xs font-bold">{line.qty}</span>
                            <button
                              type="button"
                              onClick={() => updateQty(line.product.id, 1)}
                              className="rounded-lg border border-kisahomi-forest/15 p-1 hover:bg-kisahomi-sand"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => updateQty(line.product.id, -line.qty)}
                              className="ml-1 rounded-lg p-1 text-red-600 hover:bg-red-50"
                              aria-label="Remove item"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Summary Total Box */}
                  <div className="rounded-2xl border border-kisahomi-forest/15 bg-white p-4">
                    <div className="flex items-center justify-between text-xs text-kisahomi-muted">
                      <span>
                        Items ({cart.reduce((s, l) => s + l.qty, 0)} total units)
                      </span>
                      <span>KES {cartSubtotal.toLocaleString()}</span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-xs text-kisahomi-muted">
                      <span>Delivery / Transport</span>
                      <span>Quoted per destination</span>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-kisahomi-forest/10 pt-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-kisahomi-forest">
                        Order Total
                      </span>
                      <span className="font-serif text-xl font-bold text-kisahomi-forest">
                        KES {cartSubtotal.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Primary Action: Proceed to Checkout + Continue Shopping */}
                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setCheckoutStep('checkout')}
                      className="kisahomi-btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm font-bold"
                    >
                      Proceed to Checkout <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(false)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-kisahomi-forest/25 bg-white px-4 py-2.5 text-xs font-bold text-kisahomi-forest transition hover:bg-kisahomi-sand"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Continue Shopping (Add More Items)
                    </button>
                  </div>
                </div>
              ) : (
                /* STEP 2: DELIVERY DETAILS & PAYMENT (M-PESA STK PUSH DEFAULT + CARD) */
                <div>
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setCheckoutStep('summary')}
                      className="inline-flex items-center gap-1 text-xs font-bold text-kisahomi-forest hover:text-kisahomi-leaf"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Edit Order Summary
                    </button>
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(false)}
                      className="text-xs font-semibold text-kisahomi-muted underline hover:text-kisahomi-forest"
                    >
                      Continue Shopping
                    </button>
                  </div>

                  {/* Compact Order Summary Recap */}
                  <div className="rounded-xl border border-kisahomi-forest/15 bg-white p-3.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-kisahomi-muted">
                      Order Summary ({cart.length} product{cart.length === 1 ? '' : 's'})
                    </p>
                    <ul className="mt-2 space-y-1 text-xs text-kisahomi-ink">
                      {cart.map((line) => {
                        const { price } = getTierPrice(line.product, tier);
                        return (
                          <li key={line.product.id} className="flex items-center justify-between gap-2">
                            <span className="truncate">
                              {line.qty}&times; {line.product.name}
                            </span>
                            <span className="shrink-0 font-semibold text-kisahomi-forest">
                              KES {(price * line.qty).toLocaleString()}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                    <div className="mt-2.5 flex items-center justify-between border-t border-kisahomi-forest/10 pt-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-kisahomi-forest">
                        Total to Pay
                      </span>
                      <span className="font-serif text-base font-bold text-kisahomi-forest">
                        KES {cartSubtotal.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {checkoutError && (
                    <div className="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-700">
                      {checkoutError}
                    </div>
                  )}

                  <form onSubmit={handleCheckout} className="mt-4 space-y-3">
                    <input
                      type="text"
                      required
                      placeholder="Your Full Name"
                      value={checkoutForm.contact_name}
                      onChange={(e) =>
                        setCheckoutForm({ ...checkoutForm, contact_name: e.target.value })
                      }
                      className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3.5 py-2 text-sm"
                    />
                    {tier !== 'consumer' && (
                      <input
                        type="text"
                        placeholder="Business / Retail / Wholesale Name"
                        value={checkoutForm.business_name}
                        onChange={(e) =>
                          setCheckoutForm({ ...checkoutForm, business_name: e.target.value })
                        }
                        className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3.5 py-2 text-sm"
                      />
                    )}
                    <input
                      type="tel"
                      required
                      placeholder={
                        checkoutForm.payment_method === 'mpesa_stk'
                          ? 'M-Pesa Phone Number (07... or +254...)'
                          : 'Contact Phone Number (+254...)'
                      }
                      value={checkoutForm.phone}
                      onChange={(e) => setCheckoutForm({ ...checkoutForm, phone: e.target.value })}
                      className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3.5 py-2 text-sm"
                    />
                    <input
                      type="email"
                      required={checkoutForm.payment_method === 'card'}
                      placeholder={
                        checkoutForm.payment_method === 'card'
                          ? 'Email (required for Card receipt & link)'
                          : 'Email (optional)'
                      }
                      value={checkoutForm.email}
                      onChange={(e) => setCheckoutForm({ ...checkoutForm, email: e.target.value })}
                      className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3.5 py-2 text-sm"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={checkoutForm.delivery_county}
                        onChange={(e) =>
                          setCheckoutForm({ ...checkoutForm, delivery_county: e.target.value })
                        }
                        className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
                      >
                        {KENYA_47_COUNTIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        placeholder="Estate / Town / Landmark"
                        value={checkoutForm.delivery_address}
                        onChange={(e) =>
                          setCheckoutForm({ ...checkoutForm, delivery_address: e.target.value })
                        }
                        className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-sm"
                      />
                    </div>

                    {/* Payment Options: ONLY M-Pesa (Default STK Push) & Card */}
                    <div className="pt-1">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-kisahomi-forest">
                        Payment Method
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setCheckoutForm({ ...checkoutForm, payment_method: 'mpesa_stk' })
                          }
                          className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                            checkoutForm.payment_method === 'mpesa_stk'
                              ? 'border-kisahomi-forest bg-kisahomi-forest/5 ring-2 ring-kisahomi-forest/20'
                              : 'border-kisahomi-forest/15 bg-white hover:border-kisahomi-forest/40'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between">
                            <Smartphone className="h-4 w-4 text-kisahomi-leaf" />
                            <span className="rounded-full bg-kisahomi-leaf/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-kisahomi-leaf">
                              Default
                            </span>
                          </div>
                          <span className="mt-1.5 text-sm font-bold text-kisahomi-forest">
                            M-Pesa
                          </span>
                          <span className="text-[10px] text-kisahomi-muted">
                            Automatic STK Push
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setCheckoutForm({ ...checkoutForm, payment_method: 'card' })
                          }
                          className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                            checkoutForm.payment_method === 'card'
                              ? 'border-kisahomi-forest bg-kisahomi-forest/5 ring-2 ring-kisahomi-forest/20'
                              : 'border-kisahomi-forest/15 bg-white hover:border-kisahomi-forest/40'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between">
                            <CreditCard className="h-4 w-4 text-kisahomi-forest" />
                          </div>
                          <span className="mt-1.5 text-sm font-bold text-kisahomi-forest">
                            Card
                          </span>
                          <span className="text-[10px] text-kisahomi-muted">
                            Visa / Mastercard
                          </span>
                        </button>
                      </div>

                      <div className="mt-2.5 rounded-xl bg-kisahomi-sand/70 p-3 text-[11px] text-kisahomi-forest">
                        {checkoutForm.payment_method === 'mpesa_stk' ? (
                          <p>
                            <span className="font-bold">Instant M-Pesa STK Push:</span> Clicking Pay
                            automatically sends an M-Pesa PIN prompt directly to your phone number
                            above.
                          </p>
                        ) : (
                          <p>
                            <span className="font-bold">Secure Card Checkout:</span> Pay with Visa
                            or Mastercard. Delivery/transport is quoted separately per destination.
                          </p>
                        )}
                      </div>
                    </div>

                    <HumanCheck onChange={setHumanCheck} />

                    <button
                      type="submit"
                      disabled={submitting || !humanCheck.verified}
                      className="kisahomi-btn-primary w-full py-3 text-sm font-bold disabled:opacity-50"
                    >
                      {submitting
                        ? checkoutForm.payment_method === 'mpesa_stk'
                          ? 'Sending M-Pesa STK Push...'
                          : 'Processing Card Order...'
                        : checkoutForm.payment_method === 'mpesa_stk'
                          ? `Pay KES ${cartSubtotal.toLocaleString()} via M-Pesa`
                          : `Pay KES ${cartSubtotal.toLocaleString()} by Card`}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
