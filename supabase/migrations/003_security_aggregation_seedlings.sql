-- ============================================================================
-- KISAHOMI — Migration 003: Security RBAC, Audit Trail, County Aggregation
-- Centres, Department Routing & Official Akachi Seedlings Price List Sync
-- Run ONCE in Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

-- 1. Extend app_role enum for Aggregation Centre Admins & Sales/Marketing
DO $$
BEGIN
  ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'aggregation_admin';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'sales_marketing';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 2. Immutable Forensic Audit Trail (Anti-Fraud & Breach Detection)
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID,
  actor_email TEXT NOT NULL,
  actor_role TEXT NOT NULL DEFAULT 'unknown',
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical')),
  ip_address TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_email ON audit_logs (actor_email);
CREATE INDEX IF NOT EXISTS idx_audit_logs_severity ON audit_logs (severity);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "audit_logs_insert_authenticated" ON audit_logs;
CREATE POLICY "audit_logs_insert_authenticated" ON audit_logs
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "audit_logs_select_executives" ON audit_logs;
CREATE POLICY "audit_logs_select_executives" ON audit_logs
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
        AND p.is_active = true
        AND p.app_role IN ('super_admin', 'director', 'auditor')
    )
  );
-- Intentionally NO UPDATE or DELETE policy on audit_logs (append-only immutable ledger)

-- 3. County Aggregation Centres (Migori Live; Kisumu & Homa Bay Planned)
CREATE TABLE IF NOT EXISTS aggregation_centers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  county_name TEXT NOT NULL,
  sub_county TEXT,
  public_label TEXT NOT NULL,
  private_host_note TEXT,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('active', 'planned', 'maintenance')),
  capabilities TEXT[] NOT NULL DEFAULT ARRAY['receiving', 'quality_control', 'weighing', 'data_logging', 'storage', 'dispatch_to_hq'],
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  admin_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE aggregation_centers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "aggregation_centers_read_auth" ON aggregation_centers;
CREATE POLICY "aggregation_centers_read_auth" ON aggregation_centers
  FOR SELECT TO authenticated USING (true);

INSERT INTO aggregation_centers (code, county_name, sub_county, public_label, private_host_note, status, lat, lng)
VALUES
  (
    'KSH-AGG-MGR',
    'Migori',
    'Uriri',
    'Migori County Aggregation Centre (Uriri)',
    'Hosted at Dorcas Farm receiving, storage & dispatch point (Uriri) — executive eyes only.',
    'active',
    -0.9462,
    34.4820
  ),
  (
    'KSH-AGG-KSM',
    'Kisumu',
    'Kisumu County Hub',
    'Kisumu County Aggregation Centre (Planned Expansion)',
    'Target county aggregation point for incoming Kisumu outgrowers (currently onboarding).',
    'planned',
    -0.0917,
    34.7680
  ),
  (
    'KSH-AGG-HMB',
    'Homa Bay',
    'Homa Bay County Hub',
    'Homa Bay County Aggregation Centre (Planned Expansion)',
    'Target county aggregation point for incoming Homa Bay outgrowers (currently onboarding).',
    'planned',
    -0.5273,
    34.4571
  )
ON CONFLICT (code) DO UPDATE SET
  public_label = EXCLUDED.public_label,
  private_host_note = EXCLUDED.private_host_note,
  status = EXCLUDED.status;

-- 4. End-to-End Supply Chain Movements (Farm -> Aggregation -> HQ -> Nairobi/Export/Online)
CREATE TABLE IF NOT EXISTS aggregation_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  movement_code TEXT UNIQUE NOT NULL,
  stage TEXT NOT NULL CHECK (stage IN (
    'farm_to_aggregation',
    'aggregation_qc_storage',
    'aggregation_to_hq',
    'hq_to_nairobi_distribution',
    'nairobi_export_dispatch',
    'kenya_online_fulfilment'
  )),
  aggregation_center_code TEXT NOT NULL,
  source_county TEXT NOT NULL,
  source_site_code TEXT,
  crop_or_product TEXT NOT NULL,
  gross_weight_kg NUMERIC(10, 2) NOT NULL DEFAULT 0,
  net_weight_kg NUMERIC(10, 2) NOT NULL DEFAULT 0,
  qc_grade TEXT NOT NULL DEFAULT 'A' CHECK (qc_grade IN ('A', 'B', 'C', 'Rejected')),
  moisture_pct NUMERIC(5, 2),
  brix_reading NUMERIC(5, 2),
  storage_bay TEXT,
  destination TEXT NOT NULL DEFAULT 'KISAHOMI HQ',
  status TEXT NOT NULL DEFAULT 'logged' CHECK (status IN ('logged', 'qc_passed', 'stored', 'in_transit', 'received_hq', 'dispatched_nairobi', 'fulfilled', 'rejected')),
  logged_by_email TEXT NOT NULL,
  logged_by_role TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agg_movements_created_at ON aggregation_movements (created_at DESC);
ALTER TABLE aggregation_movements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "agg_movements_staff_all" ON aggregation_movements;
CREATE POLICY "agg_movements_staff_all" ON aggregation_movements
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.is_active = true
    )
  );

-- 5. Department Routing Column on Inquiries & Bookings
ALTER TABLE contact_inquiries
  ADD COLUMN IF NOT EXISTS routed_department TEXT NOT NULL DEFAULT 'operations_sales';

ALTER TABLE service_bookings
  ADD COLUMN IF NOT EXISTS routed_department TEXT NOT NULL DEFAULT 'operations_sales';

-- 6. Official Akachi Seedlings Price List Sync (12 Seedlings + B2B Tiers)
INSERT INTO products (sku, slug, name, catalog_group, category, unit, description, base_retail_price_kes, brix_badge_enabled, specs) VALUES
  ('KSH-SDL-HIB', 'hibiscus-seedlings', 'Hibiscus Seedling', 'seedling', 'Herb Seedlings', 'Per Seedling', 'Healthy hardened Hibiscus (Roselle) seedlings grown for regenerative farms.', 150, false, '{"seedlings_per_acre":4000}'::jsonb),
  ('KSH-SDL-MOR', 'moringa-seedlings', 'Moringa Seedling', 'seedling', 'Herb Seedlings', 'Per Seedling', 'Vigorous Moringa oleifera seedlings from Akachi nurseries.', 150, false, '{"seedlings_per_acre":1000}'::jsonb),
  ('KSH-SDL-LEM', 'lemongrass-bunch', 'Lemon Grass Planting Stock', 'seedling', 'Herb Seedlings', 'Per Bunch', 'Aromatic regenerative lemon grass splits ready for field establishment.', 150, false, '{"bunches_per_acre":2000}'::jsonb),
  ('KSH-SDL-PEP', 'black-pepper-seedling', 'Black Pepper Seedling', 'seedling', 'Tree & Perennial Seedlings', 'Per Seedling', 'High-value Piper nigrum climbing seedlings suited for shaded agroforestry.', 700, false, '{"seedlings_per_acre":600}'::jsonb),
  ('KSH-SDL-COC', 'cocoa-seedlings', 'Cocoa Seedling', 'seedling', 'Tree & Perennial Seedlings', 'Per Seedling', 'Disease-tolerant cocoa seedlings raised for humid Lake Victoria basin agroforestry.', 800, false, '{"seedlings_per_acre":450}'::jsonb),
  ('KSH-SDL-VAN', 'vanilla-vines', 'Vanilla Seedling', 'seedling', 'Tree & Perennial Seedlings', 'Per Seedling', 'Staked Vanilla planifolia seedlings ready for agroforestry support trees.', 750, false, '{"seedlings_per_acre":600}'::jsonb),
  ('KSH-SDL-GRP-TBL', 'grape-seedling-table', 'Grape Seedling — Table (Seed-Cultured)', 'seedling', 'Tree & Perennial Seedlings', 'Per Seedling', 'Seed-cultured table grape planting stock raised for commercial trellising.', 450, false, '{"seedlings_per_acre":500}'::jsonb),
  ('KSH-SDL-GRP-WNE', 'grape-seedling-wine', 'Grape Seedling — Wine (Seed-Cultured)', 'seedling', 'Tree & Perennial Seedlings', 'Per Seedling', 'Seed-cultured wine grape planting stock suited for specialty vineyards.', 450, false, '{"seedlings_per_acre":500}'::jsonb),
  ('KSH-SDL-KND', 'kunde-seedling', 'Kunde Seedling (Cowpea)', 'seedling', 'Traditional Vegetable Seedlings', 'Per Seedling', 'Healthy indigenous Kunde seedlings ready for high-density beds.', 2, false, '{}'::jsonb),
  ('KSH-SDL-APT', 'apoth-seedling', 'Apoth Seedling (Jute Mallow)', 'seedling', 'Traditional Vegetable Seedlings', 'Per Seedling', 'Nutrient-rich traditional Apoth leafy vegetable seedlings.', 2, false, '{}'::jsonb),
  ('KSH-SDL-MRD', 'mrenda-seedling', 'Mrenda Seedling', 'seedling', 'Traditional Vegetable Seedlings', 'Per Seedling', 'Hardened indigenous Mrenda seedlings for regenerative kitchen gardens.', 2, false, '{}'::jsonb),
  ('KSH-SDL-OSG', 'osuga-seedling', 'Osuga Seedling (African Nightshade)', 'seedling', 'Traditional Vegetable Seedlings', 'Per Seedling', 'Traditional Osuga leafy green seedlings raised in organic nursery media.', 2, false, '{}'::jsonb)
ON CONFLICT (sku) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  unit = EXCLUDED.unit,
  description = EXCLUDED.description,
  base_retail_price_kes = EXCLUDED.base_retail_price_kes,
  is_published = true;

-- Refresh retailer (15% off, 10+ MOQ) & wholesaler (28% off, 50+ MOQ) tiers
INSERT INTO product_price_tiers (product_id, tier, min_qty, unit_price_kes)
SELECT id, 'retailer'::buyer_tier, 10, ROUND(base_retail_price_kes * 0.85, 2) FROM products
ON CONFLICT (product_id, tier, min_qty) DO UPDATE SET unit_price_kes = EXCLUDED.unit_price_kes;

INSERT INTO product_price_tiers (product_id, tier, min_qty, unit_price_kes)
SELECT id, 'wholesaler'::buyer_tier, 50, ROUND(base_retail_price_kes * 0.72, 2) FROM products
ON CONFLICT (product_id, tier, min_qty) DO UPDATE SET unit_price_kes = EXCLUDED.unit_price_kes;
