-- ============================================================================
-- KISAHOMI — Unified Core Database Schema (PostgreSQL / Supabase)
-- Akachi Ventures Ltd x Lacamo Organics Ltd
-- Run in Supabase SQL Editor as Migration 001
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. ENUMS
DO $$ BEGIN
  CREATE TYPE app_role AS ENUM (
    'super_admin', 'director', 'operations_manager',
    'field_officer', 'site_supervisor', 'storekeeper',
    'livestock_officer', 'processing_manager',
    'finance_reviewer', 'auditor', 'read_only'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE buyer_tier AS ENUM ('consumer', 'retailer', 'wholesaler');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE codex_kingdom AS ENUM ('flora', 'birds', 'mammals', 'fish', 'snakes', 'reptiles');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE geo_evidence_layer AS ENUM (
    'codex_record', 'nam_lolwe_wetland', 'farmland_homestead',
    'forest_riverine', 'savannah_dryland', 'kisahomi_active_site'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. IDENTITY, RBAC, GEOGRAPHY & PERIODS
CREATE TABLE IF NOT EXISTS counties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  center_lat numeric(8,5),
  center_lng numeric(8,5),
  sub_counties jsonb NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  display_name text NOT NULL,
  phone text,
  organization_name text,
  org_entity text CHECK (org_entity IN ('akachi', 'lacamo', 'joint')) DEFAULT 'joint',
  app_role app_role,
  department text CHECK (department IN ('executive', 'operations_sales', 'production', 'processing_analytics')),
  reports_to_id uuid REFERENCES profiles(id),
  must_change_password boolean NOT NULL DEFAULT false,
  password_changed_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  county_id uuid REFERENCES counties(id),
  parent_site_id uuid REFERENCES sites(id),
  owner_block text CHECK (owner_block IN ('kisahomi_hq', 'kisahomi_farm_sites', 'outgrower', 'county_hub', 'distribution_hub')),
  site_type text NOT NULL CHECK (site_type IN (
    'hq_hub', 'farm_block', 'county_hub', 'outgrower_farm',
    'sub_outgrower', 'institutional_school', 'packaging_distribution_hub'
  )) DEFAULT 'outgrower_farm',
  sub_county text,
  locality text,
  acreage numeric(8,3),
  include_in_cultivated_totals boolean NOT NULL DEFAULT true,
  farm_manager_name text,
  hub_manager_id uuid REFERENCES profiles(id),
  gps_polygon jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_site_assignments (
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  site_id uuid REFERENCES sites(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, site_id)
);

CREATE TABLE IF NOT EXISTS accounting_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  status text NOT NULL CHECK (status IN ('open', 'closing', 'locked')) DEFAULT 'open'
);

-- Live rollup view (excludes HQ/hubs where include_in_cultivated_totals = false)
CREATE OR REPLACE VIEW site_acreage_rollups AS
SELECT
  COALESCE(p.name, s.name) AS block_name,
  s.owner_block,
  COUNT(s.id) AS site_count,
  SUM(COALESCE(s.acreage, 0)) AS total_acreage
FROM sites s
LEFT JOIN sites p ON s.parent_site_id = p.id
WHERE s.include_in_cultivated_totals = true
  AND s.is_active = true
GROUP BY COALESCE(p.name, s.name), s.owner_block;

-- 3. OUTGROWERS, FIELD RECORDS, SOIL/BRIX, LIVESTOCK, PROCESSING & TRACEABILITY
CREATE TABLE IF NOT EXISTS programmes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text,
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS outgrowers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid REFERENCES sites(id),
  programme_id uuid REFERENCES programmes(id),
  farmer_code text UNIQUE NOT NULL,
  full_name text NOT NULL,
  phone text,
  acreage numeric(8,3),
  gps_boundary jsonb,
  focus_crops text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS field_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL CHECK (entity_type IN (
    'site-updates', 'field-visits', 'activities', 'tasks',
    'issues', 'production', 'nursery', 'harvests'
  )),
  site_id uuid NOT NULL REFERENCES sites(id),
  outgrower_id uuid REFERENCES outgrowers(id),
  period_id uuid REFERENCES accounting_periods(id),
  status text NOT NULL DEFAULT 'draft',
  title text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES profiles(id),
  client_idempotency_key uuid UNIQUE
);

CREATE TABLE IF NOT EXISTS evidence_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_table text NOT NULL,
  record_id uuid NOT NULL,
  storage_path text NOT NULL,
  mime_type text NOT NULL,
  caption text,
  uploaded_by uuid REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS soil_brix_tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  outgrower_id uuid REFERENCES outgrowers(id),
  site_id uuid REFERENCES sites(id),
  crop text NOT NULL,
  soil_ph numeric(4,2),
  soil_metrics jsonb NOT NULL DEFAULT '{}'::jsonb,
  leaf_brix numeric(5,2),
  brix_line_quality text,
  tested_at date NOT NULL,
  verified_by uuid REFERENCES profiles(id)
);

CREATE TABLE IF NOT EXISTS livestock_animals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES sites(id),
  tag_code text UNIQUE NOT NULL,
  species text NOT NULL,
  breed text,
  status text NOT NULL DEFAULT 'active',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS processing_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES sites(id),
  batch_code text UNIQUE NOT NULL,
  input_crop text NOT NULL,
  output_product_name text NOT NULL,
  input_kg numeric(10,2),
  output_kg numeric(10,2),
  status text NOT NULL DEFAULT 'in_progress',
  processed_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS traceability_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_code text UNIQUE NOT NULL,
  product_name text NOT NULL,
  processing_run_id uuid REFERENCES processing_runs(id),
  source_county_id uuid REFERENCES counties(id),
  outgrower_group_label text,
  soil_test_ids uuid[] NOT NULL DEFAULT '{}',
  soil_summary_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  avg_leaf_brix numeric(5,2),
  brix_verified boolean NOT NULL DEFAULT false,
  regenerative_practices text[] NOT NULL DEFAULT '{}',
  eudr_geojson_url text,
  harvested_from date,
  harvested_to date,
  is_public boolean NOT NULL DEFAULT true
);

CREATE OR REPLACE VIEW public_trace_passports AS
SELECT
  tb.batch_code,
  tb.product_name,
  c.name AS county_name,
  tb.outgrower_group_label,
  tb.harvested_from,
  tb.harvested_to,
  tb.soil_summary_snapshot AS soil_test_readings,
  tb.avg_leaf_brix,
  tb.brix_verified,
  tb.regenerative_practices,
  tb.eudr_geojson_url
FROM traceability_batches tb
LEFT JOIN counties c ON c.id = tb.source_county_id
WHERE tb.is_public = true;

-- 4. CATALOG, TIERED MOQ PRICING & INVENTORY LEDGER
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku text UNIQUE NOT NULL,
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  catalog_group text NOT NULL CHECK (catalog_group IN ('farm_input', 'seedling', 'produce')),
  category text NOT NULL,
  unit text NOT NULL,
  description text,
  base_retail_price_kes numeric(12,2) NOT NULL,
  brix_badge_enabled boolean NOT NULL DEFAULT false,
  active_batch_id uuid REFERENCES traceability_batches(id),
  is_published boolean NOT NULL DEFAULT true,
  specs jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS product_price_tiers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  tier buyer_tier NOT NULL,
  min_qty numeric(10,2) NOT NULL,
  unit_price_kes numeric(12,2) NOT NULL,
  UNIQUE (product_id, tier, min_qty)
);

CREATE TABLE IF NOT EXISTS inventory_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES sites(id),
  product_id uuid NOT NULL REFERENCES products(id),
  movement_type text NOT NULL CHECK (movement_type IN (
    'receipt', 'issue', 'order_reserve', 'order_dispatch', 'count_adjustment', 'processing_out'
  )),
  qty_delta numeric(12,2) NOT NULL,
  reference_id uuid,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stock_counts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES sites(id),
  product_id uuid NOT NULL REFERENCES products(id),
  system_qty numeric(12,2) NOT NULL,
  counted_qty numeric(12,2) NOT NULL,
  status text NOT NULL CHECK (status IN ('pending_review', 'approved', 'rejected')) DEFAULT 'pending_review',
  reviewed_by uuid REFERENCES profiles(id),
  counted_at timestamptz NOT NULL DEFAULT now()
);

-- 5. BUYERS, ORDERS, SERVICES, PAYMENTS, SHIPMENTS & DUAL-MODE SETTLEMENTS
CREATE TABLE IF NOT EXISTS customer_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES auth.users(id),
  tier buyer_tier NOT NULL DEFAULT 'consumer',
  business_name text,
  kra_pin text,
  contact_name text NOT NULL,
  phone text NOT NULL,
  email text,
  delivery_county text,
  delivery_address text,
  approval_status text NOT NULL CHECK (approval_status IN ('approved', 'pending_review', 'suspended')) DEFAULT 'approved',
  credit_limit_kes numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text UNIQUE NOT NULL,
  customer_id uuid NOT NULL REFERENCES customer_accounts(id),
  fulfillment_site_id uuid REFERENCES sites(id),
  buyer_tier_snapshot buyer_tier NOT NULL DEFAULT 'consumer',
  status text NOT NULL CHECK (status IN (
    'pending_payment', 'paid', 'packing', 'dispatched', 'delivered', 'cancelled'
  )) DEFAULT 'pending_payment',
  subtotal_kes numeric(12,2) NOT NULL,
  delivery_fee_kes numeric(12,2) NOT NULL DEFAULT 0,
  total_kes numeric(12,2) NOT NULL,
  payment_method text NOT NULL CHECK (payment_method IN ('mpesa_stk', 'mpesa_paybill', 'bank_transfer', 'credit_invoice')) DEFAULT 'mpesa_stk',
  is_standing_order boolean NOT NULL DEFAULT false,
  notes text,
  idempotency_key uuid UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id),
  batch_id uuid REFERENCES traceability_batches(id),
  qty numeric(10,2) NOT NULL,
  unit_price_kes numeric(12,2) NOT NULL,
  line_total_kes numeric(12,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS service_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  phone text NOT NULL,
  email text,
  service_type text NOT NULL CHECK (service_type IN (
    'soil_test', 'surveying', 'farm_design', 'training_permaculture',
    'training_syntropic_regenerative', 'crop_advisory', 'mechanised_land_prep',
    'circular_apiary', 'farm_management', 'buzzing_safari_school'
  )),
  county_name text,
  farm_gps_point jsonb,
  acreage numeric(8,2),
  preferred_date date,
  notes text,
  deposit_kes numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'requested',
  assigned_task_id uuid REFERENCES field_records(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payments_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  direction text NOT NULL CHECK (direction IN ('inbound_order', 'inbound_service', 'outbound_outgrower', 'expense')),
  reference_id uuid,
  mpesa_receipt_code text UNIQUE,
  amount_kes numeric(12,2) NOT NULL,
  status text NOT NULL CHECK (status IN ('pending', 'confirmed', 'reconciled', 'reversed')) DEFAULT 'pending',
  raw_callback jsonb,
  verified_by uuid REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS statement_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source text NOT NULL CHECK (source IN ('mpesa', 'bank')),
  external_ref text UNIQUE NOT NULL,
  amount_kes numeric(12,2) NOT NULL,
  transacted_at timestamptz NOT NULL,
  matched_payment_id uuid REFERENCES payments_ledger(id),
  matched_by uuid REFERENCES profiles(id)
);

CREATE TABLE IF NOT EXISTS shipments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES orders(id),
  origin_site_id uuid REFERENCES sites(id),
  shipment_type text NOT NULL CHECK (shipment_type IN ('local_delivery', 'wholesale_freight', 'export')),
  carrier text,
  tracking_code text,
  status text NOT NULL DEFAULT 'scheduled',
  dispatched_at timestamptz,
  delivered_at timestamptz
);

CREATE TABLE IF NOT EXISTS commercial_settlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES orders(id),
  processing_run_id uuid REFERENCES processing_runs(id),
  channel_scope text NOT NULL CHECK (channel_scope IN ('kisahomi_network', 'external_channel')),
  title_owner text NOT NULL CHECK (title_owner IN ('akachi', 'lacamo', 'joint')),
  gross_revenue_kes numeric(12,2) NOT NULL,
  akachi_deductions_kes numeric(12,2) NOT NULL DEFAULT 0,
  lacamo_deductions_kes numeric(12,2) NOT NULL DEFAULT 0,
  deduction_line_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  net_distributable_profit_kes numeric(12,2) GENERATED ALWAYS AS (
    gross_revenue_kes - akachi_deductions_kes - lacamo_deductions_kes
  ) STORED,
  akachi_share_pct numeric(5,2) NOT NULL,
  lacamo_share_pct numeric(5,2) NOT NULL,
  akachi_payout_kes numeric(12,2) NOT NULL,
  lacamo_payout_kes numeric(12,2) NOT NULL,
  status text NOT NULL CHECK (status IN ('draft', 'verified', 'settled')) DEFAULT 'draft',
  verified_by uuid REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. BUZZING SAFARI, ACADEMY & LUOLAND HERITAGE CODEX
CREATE TABLE IF NOT EXISTS buzzing_safari_cohorts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  county_id uuid NOT NULL REFERENCES counties(id),
  cohort_year int NOT NULL DEFAULT 2026,
  current_phase int NOT NULL CHECK (current_phase IN (1, 2, 3)) DEFAULT 1,
  student_count int NOT NULL DEFAULT 0,
  completed_modules text[] NOT NULL DEFAULT '{}',
  harvest_revenue_kes numeric(12,2) NOT NULL DEFAULT 0,
  mentor_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS codex_species (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codex_number int UNIQUE,
  slug text UNIQUE NOT NULL,
  kingdom codex_kingdom NOT NULL,
  luo_name text NOT NULL,
  luo_aliases text[] NOT NULL DEFAULT '{}',
  english_name text,
  scientific_name text NOT NULL,
  family_name text,
  alias_of_species_id uuid REFERENCES codex_species(id),
  description text,
  traditional_use text,
  phytochemical_profile text,
  agronomic_guide text,
  market_intelligence text,
  ecological_role text,
  seed_propagation text,
  linked_product_id uuid REFERENCES products(id),
  is_published boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS codex_species_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  species_id uuid NOT NULL REFERENCES codex_species(id) ON DELETE CASCADE,
  county_id uuid REFERENCES counties(id),
  layer geo_evidence_layer NOT NULL,
  locality_note text,
  lat numeric(8,5) NOT NULL,
  lng numeric(8,5) NOT NULL,
  source_citation text
);

CREATE TABLE IF NOT EXISTS codex_media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  species_id uuid NOT NULL REFERENCES codex_species(id) ON DELETE CASCADE,
  source_url text NOT NULL,
  license text NOT NULL,
  attribution text,
  is_primary boolean NOT NULL DEFAULT false,
  verified_by uuid REFERENCES profiles(id)
);

CREATE TABLE IF NOT EXISTS academy_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  resource_type text NOT NULL CHECK (resource_type IN ('book', 'research_paper', 'video', 'workshop')),
  topic text NOT NULL,
  title text NOT NULL,
  author_org text,
  summary text,
  external_url text,
  is_open_access boolean NOT NULL DEFAULT true,
  published_at date
);

-- 7. CONTACT INQUIRIES, REVIEW QUEUE, NOTIFICATIONS & PUSH
CREATE TABLE IF NOT EXISTS contact_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  organization text,
  email text NOT NULL,
  phone text,
  county_or_country text,
  category text NOT NULL CHECK (category IN (
    'wholesale_produce', 'retailer_account', 'farm_inputs_seedlings',
    'agronomy_services', 'academy_training', 'outgrower_partnership',
    'export_eudr', 'general'
  )),
  subject text NOT NULL,
  message text NOT NULL,
  status text NOT NULL CHECK (status IN ('new', 'in_progress', 'resolved', 'archived')) DEFAULT 'new',
  assigned_to uuid REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id uuid REFERENCES auth.users(id),
  category text NOT NULL,
  title text NOT NULL,
  body text,
  action_url text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('web_push', 'fcm', 'apns')),
  endpoint_or_token text UNIQUE NOT NULL,
  subscription_json jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 8. HELPER FUNCTIONS & ROW-LEVEL SECURITY (RLS)
CREATE OR REPLACE FUNCTION is_kisahomi_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
      AND is_active = true
      AND app_role IS NOT NULL
  );
$$;

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE outgrowers ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_price_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE commercial_settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE codex_species ENABLE ROW LEVEL SECURITY;
ALTER TABLE academy_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Public read-only policies for published catalog & academy
DROP POLICY IF EXISTS "Public read products" ON products;
CREATE POLICY "Public read products" ON products FOR SELECT USING (is_published = true OR is_kisahomi_staff());

DROP POLICY IF EXISTS "Public read price tiers" ON product_price_tiers;
CREATE POLICY "Public read price tiers" ON product_price_tiers FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read codex" ON codex_species;
CREATE POLICY "Public read codex" ON codex_species FOR SELECT USING (is_published = true OR is_kisahomi_staff());

DROP POLICY IF EXISTS "Public read academy" ON academy_resources;
CREATE POLICY "Public read academy" ON academy_resources FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read sites summary" ON sites;
CREATE POLICY "Public read sites summary" ON sites FOR SELECT USING (is_active = true);

-- Staff full unified transparency (Akachi x Lacamo single-entity model)
DROP POLICY IF EXISTS "Profiles self or staff" ON profiles;
CREATE POLICY "Profiles self or staff" ON profiles FOR SELECT USING (id = auth.uid() OR is_kisahomi_staff());

DROP POLICY IF EXISTS "Staff manage outgrowers" ON outgrowers;
CREATE POLICY "Staff manage outgrowers" ON outgrowers FOR ALL USING (is_kisahomi_staff());

DROP POLICY IF EXISTS "Staff manage settlements" ON commercial_settlements;
CREATE POLICY "Staff manage settlements" ON commercial_settlements FOR ALL USING (is_kisahomi_staff());

DROP POLICY IF EXISTS "Staff manage inquiries" ON contact_inquiries;
CREATE POLICY "Staff manage inquiries" ON contact_inquiries FOR ALL USING (is_kisahomi_staff());

DROP POLICY IF EXISTS "Staff manage service bookings" ON service_bookings;
CREATE POLICY "Staff manage service bookings" ON service_bookings FOR ALL USING (is_kisahomi_staff());

-- Buyer isolation on orders & customer_accounts
DROP POLICY IF EXISTS "Orders owner or staff" ON orders;
CREATE POLICY "Orders owner or staff" ON orders FOR SELECT USING (
  is_kisahomi_staff() OR customer_id IN (SELECT id FROM customer_accounts WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Staff update orders" ON orders;
CREATE POLICY "Staff update orders" ON orders FOR UPDATE USING (is_kisahomi_staff());

DROP POLICY IF EXISTS "Order items owner or staff" ON order_items;
CREATE POLICY "Order items owner or staff" ON order_items FOR SELECT USING (
  is_kisahomi_staff() OR order_id IN (
    SELECT o.id FROM orders o JOIN customer_accounts c ON c.id = o.customer_id WHERE c.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Customer self or staff" ON customer_accounts;
CREATE POLICY "Customer self or staff" ON customer_accounts FOR SELECT USING (
  is_kisahomi_staff() OR user_id = auth.uid()
);

DROP POLICY IF EXISTS "Notifications self or staff" ON notifications;
CREATE POLICY "Notifications self or staff" ON notifications FOR SELECT USING (
  recipient_user_id = auth.uid() OR is_kisahomi_staff()
);
