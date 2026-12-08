-- ============================================================================
-- KISAHOMI — Migration 004: Super Admin CMS (Products, Images, Discounts,
-- Seasonal Coupons, QR Codes), User Pause/Remove Controls, and Closed-Loop
-- Outgrower Payout Transaction Confirmation Ledger
-- Run ONCE in Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

-- 1. User Pause/Status Tracking on Profiles
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS pause_reason TEXT,
  ADD COLUMN IF NOT EXISTS paused_at TIMESTAMPTZ;

-- 2. Super Admin Product CMS Columns (Custom Image, Discount Override, QR Batch)
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS image_url TEXT,
  ADD COLUMN IF NOT EXISTS member_discount_pct NUMERIC(5, 2),
  ADD COLUMN IF NOT EXISTS qr_batch_code TEXT;

-- 3. Seasonal Coupons & Promotional Discounts
CREATE TABLE IF NOT EXISTS coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  description TEXT,
  discount_type TEXT NOT NULL DEFAULT 'percent' CHECK (discount_type IN ('percent', 'fixed_kes')),
  discount_value NUMERIC(10, 2) NOT NULL CHECK (discount_value > 0),
  min_order_kes NUMERIC(10, 2) NOT NULL DEFAULT 0,
  valid_from TIMESTAMPTZ,
  valid_until TIMESTAMPTZ,
  max_uses INTEGER,
  used_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "coupons_public_read_active" ON coupons;
CREATE POLICY "coupons_public_read_active" ON coupons
  FOR SELECT USING (is_active = true);

-- 4. Closed-Loop Outgrower Payout Transactions (Submit -> Farmer Confirms Tx Code -> Close)
CREATE TABLE IF NOT EXISTS outgrower_payout_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payout_ref TEXT UNIQUE NOT NULL,
  outgrower_name TEXT NOT NULL,
  outgrower_email TEXT,
  outgrower_phone TEXT,
  aggregation_movement_code TEXT,
  crop_or_product TEXT NOT NULL,
  accepted_weight_kg NUMERIC(10, 2) NOT NULL DEFAULT 0,
  amount_kes NUMERIC(12, 2) NOT NULL CHECK (amount_kes > 0),
  payment_method TEXT NOT NULL DEFAULT 'M-Pesa' CHECK (payment_method IN ('M-Pesa', 'Bank Transfer', 'Cash')),
  submitted_tx_code TEXT NOT NULL,
  farmer_confirmed_tx_code TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'completed', 'cancelled')),
  cancel_reason TEXT,
  submitted_by_email TEXT NOT NULL,
  confirmed_by_email TEXT,
  confirmed_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payout_tx_status ON outgrower_payout_transactions (status);
CREATE INDEX IF NOT EXISTS idx_payout_tx_email ON outgrower_payout_transactions (outgrower_email);
CREATE INDEX IF NOT EXISTS idx_payout_tx_created ON outgrower_payout_transactions (created_at DESC);

ALTER TABLE outgrower_payout_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "payout_tx_read_own_or_staff" ON outgrower_payout_transactions;
CREATE POLICY "payout_tx_read_own_or_staff" ON outgrower_payout_transactions
  FOR SELECT TO authenticated
  USING (
    LOWER(COALESCE(outgrower_email, '')) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.is_active = true
    )
  );
