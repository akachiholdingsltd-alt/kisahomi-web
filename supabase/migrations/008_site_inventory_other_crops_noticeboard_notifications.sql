-- ============================================================================
-- KISAHOMI — Migration 008:
-- 1. Site-Level Inventory (WPF, Orango's Farm, KISAHOMI HQ & All Sites)
--    with Role-Based Add/Deduct/Dispatch & Farm Issue Reporting
-- 2. Other Crops & Market Demand Cluster Discovery per Site
-- 3. Common Notice Board + Internal Calendar Events & Reminders
-- 4. App-Wide In-App Notifications & Read Tracking
-- Run ONCE in Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

-- 1. Site-Level Inventory Registry (Crops, Seeds, Seedlings, Animals/Livestock, Bio-Inputs)
CREATE TABLE IF NOT EXISTS site_inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_code TEXT NOT NULL,
  site_name TEXT NOT NULL,
  item_code TEXT NOT NULL,
  item_name TEXT NOT NULL,
  item_category TEXT NOT NULL CHECK (item_category IN ('seed', 'seedling', 'crop', 'livestock', 'bio_input', 'other')),
  quantity NUMERIC(12, 2) NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'units',
  min_threshold NUMERIC(12, 2) NOT NULL DEFAULT 0,
  notes TEXT,
  updated_by_email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_site_inv_site ON site_inventory_items (site_code);

CREATE TABLE IF NOT EXISTS site_inventory_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_item_id UUID REFERENCES site_inventory_items(id) ON DELETE CASCADE,
  site_code TEXT NOT NULL,
  item_name TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('add_in', 'deduct', 'farm_dispatch', 'adjustment')),
  qty_delta NUMERIC(12, 2) NOT NULL,
  destination TEXT,
  reason TEXT,
  actor_email TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Other Crops / Plants Grown Per Site (Market Demand & Cluster Exploitation)
CREATE TABLE IF NOT EXISTS site_other_crops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_code TEXT NOT NULL,
  site_name TEXT NOT NULL,
  crop_name TEXT NOT NULL,
  variety_or_notes TEXT,
  estimated_qty NUMERIC(12, 2) NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'kg',
  acreage NUMERIC(8, 3),
  expected_harvest_date DATE,
  logged_by_email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_other_crops_name ON site_other_crops (LOWER(crop_name));

-- 3. Farm Issue Reports (Logged by Farm Managers & Management)
CREATE TABLE IF NOT EXISTS farm_issue_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_code TEXT NOT NULL,
  site_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'agronomy' CHECK (category IN ('pest_disease', 'weather_water', 'inputs_shortage', 'livestock_health', 'transport_dispatch', 'equipment', 'agronomy', 'other')),
  severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  reported_by_email TEXT NOT NULL,
  resolved_by_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Common Notice Board + Internal Calendar Events
CREATE TABLE IF NOT EXISTS notice_board_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general' CHECK (category IN ('training', 'field_day', 'aggregation', 'market_alert', 'governance', 'general')),
  audience TEXT NOT NULL DEFAULT 'all' CHECK (audience IN ('all', 'staff', 'outgrowers', 'buyers')),
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  event_date TIMESTAMPTZ,
  event_location TEXT,
  reminder_enabled BOOLEAN NOT NULL DEFAULT true,
  posted_by_email TEXT NOT NULL,
  posted_by_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notice_board_created ON notice_board_posts (is_pinned DESC, created_at DESC);

-- 5. In-App Notifications & Per-User Read Tracking
CREATE TABLE IF NOT EXISTS app_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_type TEXT NOT NULL DEFAULT 'notice' CHECK (notification_type IN ('notice', 'calendar_reminder', 'inbox_message', 'farm_issue', 'document_shared', 'payout', 'system')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link_href TEXT NOT NULL DEFAULT '/account',
  target_audience TEXT NOT NULL DEFAULT 'all' CHECK (target_audience IN ('all', 'staff', 'management', 'outgrowers', 'buyers', 'user')),
  target_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notification_reads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id UUID NOT NULL REFERENCES app_notifications(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (notification_id, user_id)
);

-- Enable RLS cleanly on all new tables
ALTER TABLE site_inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_inventory_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_other_crops ENABLE ROW LEVEL SECURITY;
ALTER TABLE farm_issue_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE notice_board_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_reads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "staff_site_inv" ON site_inventory_items;
CREATE POLICY "staff_site_inv" ON site_inventory_items FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_active = true));

DROP POLICY IF EXISTS "staff_site_inv_logs" ON site_inventory_logs;
CREATE POLICY "staff_site_inv_logs" ON site_inventory_logs FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_active = true));

DROP POLICY IF EXISTS "staff_other_crops" ON site_other_crops;
CREATE POLICY "staff_other_crops" ON site_other_crops FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_active = true));

DROP POLICY IF EXISTS "staff_farm_issues" ON farm_issue_reports;
CREATE POLICY "staff_farm_issues" ON farm_issue_reports FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_active = true));

DROP POLICY IF EXISTS "auth_read_notices" ON notice_board_posts;
CREATE POLICY "auth_read_notices" ON notice_board_posts FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "auth_read_notifications" ON app_notifications;
CREATE POLICY "auth_read_notifications" ON app_notifications FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "user_own_notif_reads" ON notification_reads;
CREATE POLICY "user_own_notif_reads" ON notification_reads FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
