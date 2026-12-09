-- ============================================================================
-- KISAHOMI — Migration 011:
-- Farm Hands Registry (Managed Under Each Farm by Both Admin & Farm Owner)
-- Run ONCE in Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

CREATE TABLE IF NOT EXISTS farm_hands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_code TEXT NOT NULL,
  site_name TEXT NOT NULL,
  owner_email TEXT,
  full_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  user_id UUID,
  role_title TEXT NOT NULL DEFAULT 'Farm Hand',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'deactivated')),
  created_by_email TEXT NOT NULL,
  deactivated_by_email TEXT,
  deactivated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_farm_hands_site ON farm_hands (site_code);
CREATE INDEX IF NOT EXISTS idx_farm_hands_owner ON farm_hands (LOWER(owner_email));

ALTER TABLE farm_hands ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_or_owner_farm_hands" ON farm_hands;
CREATE POLICY "admin_or_owner_farm_hands" ON farm_hands FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_active = true)
    OR LOWER(COALESCE(owner_email, '')) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
  );
