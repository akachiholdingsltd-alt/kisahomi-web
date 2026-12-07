import { createServerSupabaseClient, isServerSupabaseConfigured } from '@/lib/supabase/server';
import { FALLBACK_PRODUCTS, type CatalogProduct } from '@/lib/fallback-data';
import ShopClient from '@/components/ShopClient';

export const metadata = {
  title: 'Shop — KISAHOMI Farm Inputs, Seedlings & Aggregated Produce',
  description:
    'Order organic fertilizers, foliar sprays, biopesticides, seedlings, hibiscus, moringa, flours, honey, and indigenous vegetables with Consumer, Retailer, and Wholesaler pricing.',
};

async function loadProducts(): Promise<CatalogProduct[]> {
  if (!isServerSupabaseConfigured()) {
    return FALLBACK_PRODUCTS;
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('products')
      .select(
        'id, sku, slug, name, catalog_group, category, unit, description, base_retail_price_kes, brix_badge_enabled, specs, product_price_tiers(tier, min_qty, unit_price_kes), traceability_batches(batch_code)'
      )
      .eq('is_published', true)
      .order('catalog_group', { ascending: true });

    if (error || !data || data.length === 0) {
      return FALLBACK_PRODUCTS;
    }

    return data.map((row) => {
      const base = Number(row.base_retail_price_kes);
      const rawTiers = Array.isArray(row.product_price_tiers) ? row.product_price_tiers : [];
      const tiers: CatalogProduct['tiers'] = [
        { tier: 'consumer', min_qty: 1, unit_price_kes: base },
        ...rawTiers.map((t: { tier: 'consumer' | 'retailer' | 'wholesaler'; min_qty: number; unit_price_kes: number }) => ({
          tier: t.tier,
          min_qty: Number(t.min_qty),
          unit_price_kes: Number(t.unit_price_kes),
        })),
      ];
      const batchObj = Array.isArray(row.traceability_batches)
        ? row.traceability_batches[0]
        : row.traceability_batches;

      return {
        id: row.id,
        sku: row.sku,
        slug: row.slug,
        name: row.name,
        catalog_group: row.catalog_group,
        category: row.category,
        unit: row.unit,
        description: row.description ?? '',
        base_retail_price_kes: base,
        brix_badge_enabled: Boolean(row.brix_badge_enabled),
        batch_code: (batchObj as { batch_code?: string } | null)?.batch_code ?? null,
        specs: (row.specs as Record<string, string | number>) ?? {},
        tiers,
      };
    });
  } catch {
    return FALLBACK_PRODUCTS;
  }
}

export default async function ShopPage() {
  const products = await loadProducts();
  return <ShopClient products={products} />;
}
