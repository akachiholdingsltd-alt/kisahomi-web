-- KISAHOMI — Migration 014: Member Farmers vs. KISAHOMI Outgrowers, Institutional Farming Tag & Seedling Supply Dispatch
-- Strict Separation:
--   1. member_farmer      = Full KISAHOMI Member Farmers (currently ONLY Kentice, Regina, Dorothy, Dorcas)
--   2. kisahomi_outgrower = KISAHOMI Outgrower Program (Moraa Farm, WPF, Orango's Farm, Yala Primary + farmers supplied seedlings)
--   3. is_institutional   = Cross-cutting Institutional Farming tag (e.g. Yala Primary is BOTH kisahomi_outgrower AND institutional)

ALTER TABLE sites
  ADD COLUMN IF NOT EXISTS farmer_program_tier TEXT NOT NULL DEFAULT 'kisahomi_outgrower'
    CHECK (farmer_program_tier IN ('member_farmer', 'kisahomi_outgrower', 'hq_hub')),
  ADD COLUMN IF NOT EXISTS is_institutional BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS owner_email TEXT;

ALTER TABLE outgrowers
  ADD COLUMN IF NOT EXISTS farmer_program_tier TEXT NOT NULL DEFAULT 'kisahomi_outgrower'
    CHECK (farmer_program_tier IN ('member_farmer', 'kisahomi_outgrower')),
  ADD COLUMN IF NOT EXISTS is_institutional BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS login_provisioned BOOLEAN NOT NULL DEFAULT FALSE;

-- Pre-classify existing verified sites accurately:
-- 1) KISAHOMI Member Farmers (ONLY Kentice, Regina, Dorothy, Dorcas so far)
UPDATE sites SET farmer_program_tier = 'member_farmer', owner_email = 'ktikolo@gmail.com'       WHERE code = 'KSH-OUT-ECHO';
UPDATE sites SET farmer_program_tier = 'member_farmer', owner_email = 'ojalare063@gmail.com'    WHERE code = 'KSH-OUT-REGINA';
UPDATE sites SET farmer_program_tier = 'member_farmer', owner_email = 'dorothy.adega@gmail.com' WHERE code = 'KSH-OUT-DOROTHY';
UPDATE sites SET farmer_program_tier = 'member_farmer'                                          WHERE code = 'KSH-OUT-DORCAS';

-- 2) KISAHOMI Outgrowers (Moraa Farm, WPF, Orango's Farm, Yala Primary)
UPDATE sites SET farmer_program_tier = 'kisahomi_outgrower', is_institutional = FALSE WHERE code IN ('KSH-AK-NYARKISII', 'KSH-AK-WPF', 'KSH-AK-ORANGO');
-- Yala Primary doubles up: KISAHOMI Outgrower + Institutional Farming
UPDATE sites SET farmer_program_tier = 'kisahomi_outgrower', is_institutional = TRUE  WHERE code = 'KSH-AK-YALA-SCH';

-- 3) HQ & Hubs
UPDATE sites SET farmer_program_tier = 'hq_hub' WHERE code IN ('KSH-HQ-OGERO', 'KSH-AGG-SYA', 'KSH-HUB-NBO');

-- Allow 'outgrower_supply' tier on customer_accounts for Admin-issued Outgrower logins (distinct from full Member Farmers)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'customer_accounts'::regclass
      AND contype = 'c'
      AND conname = 'customer_accounts_tier_check'
  ) THEN
    ALTER TABLE customer_accounts DROP CONSTRAINT customer_accounts_tier_check;
    ALTER TABLE customer_accounts
      ADD CONSTRAINT customer_accounts_tier_check
      CHECK (tier IN ('retail', 'wholesale', 'outgrower', 'outgrower_supply', 'institutional', 'export'));
  END IF;
END $$;

-- Seedling Supply Dispatch table (e.g. Hibiscus & Moringa supplied from WPF to Outgrowers)
CREATE TABLE IF NOT EXISTS seedling_dispatches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_site_code TEXT NOT NULL DEFAULT 'KSH-AK-WPF',
  recipient_site_code TEXT,
  recipient_name TEXT NOT NULL,
  recipient_tier TEXT NOT NULL DEFAULT 'kisahomi_outgrower',
  crop_name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  dispatch_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  recorded_by_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_seedling_dispatches_date ON seedling_dispatches (dispatch_date DESC);
ALTER TABLE seedling_dispatches ENABLE ROW LEVEL SECURITY;
