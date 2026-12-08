-- ============================================================================
-- KISAHOMI — Migration 006: Clean Sample Data & Upgrade Organic Shop Catalog
-- 1. Updates Sweet Potato Flour -> Organic Sweet Potatoes
-- 2. Marks all Shop Produce clearly as 100% Organic & wires 10 new local WebP photos
-- 3. Purges any sample/dummy entries from Profit Share & JSC and ERP tables
--    (keeps real outgrowers, real 4 soil report PDFs, and real catalog intact)
-- Run ONCE in Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

-- 1. Rename Orange-Fleshed Sweet Potato Flour -> Organic Sweet Potatoes & update Organic produce descriptions
UPDATE products
SET
  name = 'Organic Sweet Potatoes',
  slug = 'organic-sweet-potatoes',
  category = 'Fresh Organic Produce',
  unit = '1 kg',
  description = '100% organic, naturally sweet orange-fleshed sweet potatoes harvested fresh from KISAHOMI regenerative outgrower farms.',
  image_url = '/shop/organic-sweet-potatoes.webp'
WHERE sku = 'KSH-PRD-FLR-SWP' OR name ILIKE '%Sweet Potato Flour%';

UPDATE products
SET
  name = 'Organic Dried Hibiscus (Roselle)',
  description = '100% organic sun-dried ruby Roselle calyces aggregated from Siaya and Migori regenerative outgrowers.'
WHERE sku = 'KSH-PRD-HIB-500';

UPDATE products
SET
  name = 'Organic Shade-Dried Moringa Leaf Powder',
  description = '100% organic, nutrient-dense shade-dried and finely milled Moringa oleifera leaf powder.'
WHERE sku = 'KSH-PRD-MOR-500';

UPDATE products
SET
  name = 'Organic Aromatic Dried Lemongrass',
  description = '100% organic fragrant lemongrass cut and sun-dried for herbal infusions and botanical extraction.',
  image_url = '/shop/aromatic-dried-lemongrass.webp'
WHERE sku = 'KSH-PRD-LEM-250';

UPDATE products
SET
  name = 'Organic Regenerative Green Banana Flour',
  description = '100% organic gluten-free resistant-starch green banana flour processed at KISAHOMI HQ.',
  image_url = '/shop/regenerative-green-banana-flour.webp'
WHERE sku = 'KSH-PRD-FLR-BAN';

UPDATE products
SET
  name = 'Organic Cassava Flour',
  description = '100% organic sun-dried and finely milled cassava flour for baking and porridge.'
WHERE sku = 'KSH-PRD-FLR-CAS';

UPDATE products
SET
  name = 'Organic Raw Apiary Wildflower Honey',
  description = '100% organic unfiltered raw wildflower honey harvested from KISAHOMI regenerative farm apiaries.',
  image_url = '/shop/raw-apiary-wildflower-honey.webp'
WHERE sku = 'KSH-PRD-HON-500';

UPDATE products
SET
  name = 'Organic Fresh Indigenous Vegetables (Akeyo, Apoth, Mitoo, Osuga)',
  description = '100% organic Brix-verified traditional Kenyan leafy greens harvested fresh daily.',
  image_url = '/shop/fresh-indigenous-vegetables.webp'
WHERE sku = 'KSH-PRD-IVG-BNDL';

UPDATE products
SET image_url = '/shop/botanical-mineral-foliar-spray.webp'
WHERE sku = 'KSH-INP-FOL-1L';

UPDATE products
SET image_url = '/shop/cold-pressed-neem-biopesticide.webp'
WHERE sku = 'KSH-INP-BIO-1L';

UPDATE products
SET image_url = '/seedlings/hibiscus.webp'
WHERE sku = 'KSH-SDL-HIB';

UPDATE products
SET image_url = '/seedlings/kunde.webp'
WHERE sku = 'KSH-SDL-KND';

UPDATE products
SET image_url = '/seedlings/mrenda.webp'
WHERE sku IN ('KSH-SDL-MRD', 'KSH-SDL-APT');

-- 2. Clean sample/test records in Profit Share & JSC (commercial_settlements) and ERP operational tables
-- Only removes clearly seeded/test records (e.g., 250000/45000/35000 default calculator test or KSH-CIR-181 sample)
DELETE FROM commercial_settlements
WHERE gross_revenue_kes = 250000
  AND akachi_deductions_kes = 45000
  AND lacamo_deductions_kes = 35000;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'circular_units') THEN
    DELETE FROM circular_units WHERE unit_code = 'KSH-CIR-181' OR notes ILIKE '%sample%';
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'processing_batches') THEN
    DELETE FROM processing_batches WHERE notes ILIKE '%sample%';
  END IF;
END $$;
