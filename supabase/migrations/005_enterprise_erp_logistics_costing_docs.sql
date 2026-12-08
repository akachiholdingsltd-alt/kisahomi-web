-- ============================================================================
-- KISAHOMI — Migration 005: Enterprise ERP Upgrade
-- 1. KISAHOMI HQ as BOTH Main HQ & Siaya County Aggregation Centre
-- 2. Real Outgrowers Registry Seed (Kentice, Regina, Dorcas, Dorothy)
-- 3. Private Farmer Documents Vault (No Video/Audio; Auto-Share Soil/Brix)
-- 4. Multi-Unit Value-Addition Processing (ml, L, g, kg, jars, packs)
-- 5. Live Smartphone GPS Internal Transport & Delivery Note Sign-Off
-- 6. Order Job Costing & Step-by-Step Unit Production Cost Calculator
-- Run ONCE in Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

-- 1. Register KISAHOMI HQ as BOTH Main HQ & Siaya County Aggregation Centre
INSERT INTO aggregation_centers (code, county_name, sub_county, public_label, private_host_note, status, lat, lng)
VALUES (
  'KSH-AGG-SYA',
  'Siaya',
  'Siaya County HQ',
  'KISAHOMI HQ & Siaya County Aggregation Centre',
  'Serves as BOTH Main HQ Processing/Aggregation Hub AND Siaya County Aggregation Centre.',
  'active',
  0.0880,
  34.4050
)
ON CONFLICT (code) DO UPDATE SET
  public_label = EXCLUDED.public_label,
  private_host_note = EXCLUDED.private_host_note,
  status = 'active';

-- 2. Seed Real Outgrowers from Verified November 2026 Soil Reports (Idempotent)
INSERT INTO outgrowers (farmer_code, full_name, acreage, focus_crops)
VALUES
  ('KSH-OG-KENTICE', 'Kentice Tikolo (EchoFruits Farm — Abom, Bondo)', 2.87, ARRAY['Sorghum', 'Roselle Hibiscus', 'Moringa', 'Neem', 'Pawpaw', 'Indigenous Veg']),
  ('KSH-OG-REGINA', 'Regina Akinyi Ojala (Gombe, Bondo)', 1.73, ARRAY['Sorghum', 'Roselle Hibiscus', 'Moringa', 'Neem', 'Indigenous Veg', 'Lemongrass']),
  ('KSH-OG-DORCAS', 'Dorcas Ayodo (Uriri, Migori)', 1.00, ARRAY['Roselle Hibiscus', 'Sorghum', 'Cassava', 'Lemongrass', 'Moringa', 'Indigenous Veg']),
  ('KSH-OG-DOROTHY', 'Dorothy Adega (Uriri, Migori)', 0.54, ARRAY['Sorghum', 'Roselle Hibiscus', 'Moringa', 'Neem', 'Indigenous Veg'])
ON CONFLICT (farmer_code) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  acreage = EXCLUDED.acreage,
  focus_crops = EXCLUDED.focus_crops;

-- 3. Farmer Private Documents Vault (Strictly No Video / Audio)
CREATE TABLE IF NOT EXISTS farmer_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_code TEXT NOT NULL,
  farmer_name TEXT NOT NULL,
  farmer_email TEXT,
  farm_manager_email TEXT,
  doc_type TEXT NOT NULL DEFAULT 'soil_brix_report' CHECK (doc_type IN ('soil_brix_report', 'farm_action_plan', 'contract', 'payout_statement', 'agronomy_guide', 'other')),
  title TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_mime TEXT NOT NULL DEFAULT 'application/pdf',
  auto_shared BOOLEAN NOT NULL DEFAULT false,
  uploaded_by_email TEXT NOT NULL,
  uploaded_by_role TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_farmer_docs_code ON farmer_documents (farmer_code);
CREATE INDEX IF NOT EXISTS idx_farmer_docs_email ON farmer_documents (farmer_email);
ALTER TABLE farmer_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "farmer_docs_read_own_or_staff" ON farmer_documents;
CREATE POLICY "farmer_docs_read_own_or_staff" ON farmer_documents
  FOR SELECT TO authenticated
  USING (
    LOWER(COALESCE(farmer_email, '')) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
    OR LOWER(COALESCE(farm_manager_email, '')) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_active = true)
  );

-- Seed the 4 real attached Soil Test & Farm Development Reports
INSERT INTO farmer_documents (farmer_code, farmer_name, doc_type, title, file_url, file_mime, auto_shared, uploaded_by_email, uploaded_by_role, notes)
SELECT * FROM (VALUES
  ('KSH-OG-KENTICE', 'Kentice Tikolo', 'soil_brix_report', 'EchoFruits Farm — Soil Report & Action Plan (20 Nov 2026)', '/reports/outgrowers/kentice-echofruits-soil-report.pdf', 'application/pdf', true, 'akachiholdingsltd@gmail.com', 'super_admin', '21-zone soil test (mean 56.0 uS/cm, pH 7.06–7.21), 2.87 Acres mapped, Abom Bondo.'),
  ('KSH-OG-REGINA', 'Regina Akinyi Ojala', 'soil_brix_report', 'Regina Akinyi Farm — Soil Report & Action Plan (20 Nov 2026)', '/reports/outgrowers/regina-akinyi-soil-report.pdf', 'application/pdf', true, 'akachiholdingsltd@gmail.com', 'super_admin', '15-zone soil test (mean 20.5 uS/cm, pH 7.4), 6.93 °Bx avg, 1.73 Acres mapped, Gombe Bondo.'),
  ('KSH-OG-DORCAS', 'Dorcas Ayodo', 'soil_brix_report', 'Dorcas Ayodo Farm — Soil Report & Action Plan (26 Nov 2026)', '/reports/outgrowers/dorcas-ayodo-soil-report.pdf', 'application/pdf', true, 'akachiholdingsltd@gmail.com', 'super_admin', '8-zone soil test (mean 12.25 ug/cm2, pH 7.04), 7.00 °Bx avg, 1.00 Acre mapped, Uriri Migori.'),
  ('KSH-OG-DOROTHY', 'Dorothy Adega', 'soil_brix_report', 'Dorothy Adega Farm — Soil Report & Action Plan (26 Nov 2026)', '/reports/outgrowers/dorothy-adega-soil-report.pdf', 'application/pdf', true, 'akachiholdingsltd@gmail.com', 'super_admin', '9-zone soil test (pH 7.11), 6.90 °Bx avg, 0.54 Acres mapped, Uriri Migori.')
) AS v(farmer_code, farmer_name, doc_type, title, file_url, file_mime, auto_shared, uploaded_by_email, uploaded_by_role, notes)
WHERE NOT EXISTS (
  SELECT 1 FROM farmer_documents fd WHERE fd.file_url = v.file_url
);

-- 4. Multi-Unit Value-Addition Processing Tickets (Open -> Closed when Final Output Logged)
CREATE TABLE IF NOT EXISTS processing_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code TEXT UNIQUE NOT NULL,
  crop_code TEXT NOT NULL,
  product_name TEXT NOT NULL,
  value_addition_type TEXT NOT NULL,
  source_location TEXT NOT NULL,
  input_qty NUMERIC(12, 2) NOT NULL DEFAULT 0,
  input_unit TEXT NOT NULL DEFAULT 'kg',
  output_qty NUMERIC(12, 2),
  output_unit TEXT NOT NULL DEFAULT 'kg' CHECK (output_unit IN ('ml', 'L', 'g', 'kg', 'bottles', 'jars', 'packs', 'trays', 'pieces')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'closed')),
  quality_photo_url TEXT,
  logged_by_email TEXT NOT NULL,
  closed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE processing_tickets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "proc_tickets_staff" ON processing_tickets;
CREATE POLICY "proc_tickets_staff" ON processing_tickets
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_active = true));

-- 5. Live Smartphone GPS Internal Transport & Delivery Sign-Off
CREATE TABLE IF NOT EXISTS transport_dispatches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispatch_code TEXT UNIQUE NOT NULL,
  origin_location TEXT NOT NULL,
  destination_location TEXT NOT NULL,
  item_code TEXT NOT NULL,
  item_description TEXT NOT NULL,
  collected_qty NUMERIC(10, 2) NOT NULL DEFAULT 0,
  collected_unit TEXT NOT NULL DEFAULT 'kg',
  produce_photo_url TEXT,
  driver_name TEXT NOT NULL,
  driver_phone TEXT NOT NULL,
  recipient_type TEXT NOT NULL DEFAULT 'hq' CHECK (recipient_type IN ('aggregation_hub', 'hq', 'nairobi_hub', 'client', 'retailer', 'wholesaler', 'member_farmer')),
  recipient_name TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'received_in_transit', 'delivered', 'cancelled')),
  live_lat DOUBLE PRECISION,
  live_lng DOUBLE PRECISION,
  last_gps_at TIMESTAMPTZ,
  received_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  signed_delivery_note_url TEXT,
  logged_by_email TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transport_status ON transport_dispatches (status);
ALTER TABLE transport_dispatches ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "transport_staff_all" ON transport_dispatches;
CREATE POLICY "transport_staff_all" ON transport_dispatches
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_active = true));

-- 6. Step-by-Step Unit Production Cost Sheets & Order Job Profitability
CREATE TABLE IF NOT EXISTS production_cost_sheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_code TEXT NOT NULL,
  item_name TEXT NOT NULL,
  site_label TEXT NOT NULL DEFAULT 'KISAHOMI Core Block',
  batch_units INTEGER NOT NULL CHECK (batch_units > 0),
  unit_label TEXT NOT NULL DEFAULT 'seedlings',
  monthly_salary_kes NUMERIC(12, 2) NOT NULL DEFAULT 11500,
  working_days_per_month INTEGER NOT NULL DEFAULT 26,
  days_spent NUMERIC(6, 2) NOT NULL DEFAULT 3,
  labour_cost_kes NUMERIC(12, 2) NOT NULL DEFAULT 0,
  materials_breakdown JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_materials_kes NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_batch_cost_kes NUMERIC(12, 2) NOT NULL DEFAULT 0,
  cost_per_unit_kes NUMERIC(12, 4) NOT NULL DEFAULT 0,
  selling_price_kes NUMERIC(12, 2) NOT NULL DEFAULT 0,
  gross_profit_per_unit_kes NUMERIC(12, 4) NOT NULL DEFAULT 0,
  margin_pct NUMERIC(6, 2) NOT NULL DEFAULT 0,
  created_by_email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_job_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_ref TEXT NOT NULL,
  item_code TEXT,
  item_name TEXT NOT NULL,
  quantity NUMERIC(10, 2) NOT NULL DEFAULT 1,
  revenue_kes NUMERIC(12, 2) NOT NULL DEFAULT 0,
  production_cost_kes NUMERIC(12, 2) NOT NULL DEFAULT 0,
  aggregation_transport_kes NUMERIC(12, 2) NOT NULL DEFAULT 0,
  packaging_kes NUMERIC(12, 2) NOT NULL DEFAULT 0,
  delivery_kes NUMERIC(12, 2) NOT NULL DEFAULT 0,
  other_expenses_kes NUMERIC(12, 2) NOT NULL DEFAULT 0,
  gross_profit_kes NUMERIC(12, 2) NOT NULL DEFAULT 0,
  net_profit_kes NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'delivered_closed')),
  logged_by_email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE production_cost_sheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_job_expenses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cost_sheets_staff" ON production_cost_sheets;
CREATE POLICY "cost_sheets_staff" ON production_cost_sheets
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_active = true));

DROP POLICY IF EXISTS "job_expenses_staff" ON order_job_expenses;
CREATE POLICY "job_expenses_staff" ON order_job_expenses
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_active = true));
