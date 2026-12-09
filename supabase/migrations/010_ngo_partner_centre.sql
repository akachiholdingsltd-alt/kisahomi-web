-- ============================================================================
-- KISAHOMI — Migration 010:
-- NGO Partner Impact Portal & Partner Messaging Centre
-- Pre-seeds Umande Trust (umande.org); Management can add/edit/revoke any NGO.
-- Run ONCE in Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

CREATE TABLE IF NOT EXISTS ngo_partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_name TEXT NOT NULL,
  website_url TEXT,
  contact_name TEXT,
  contact_email TEXT UNIQUE,
  user_id UUID,
  focus_areas TEXT DEFAULT 'Community Aggregation & Regenerative Agriculture',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'revoked')),
  can_view_aggregation BOOLEAN NOT NULL DEFAULT true,
  can_view_seedlings BOOLEAN NOT NULL DEFAULT true,
  can_view_soil_impact BOOLEAN NOT NULL DEFAULT true,
  can_view_community_trainings BOOLEAN NOT NULL DEFAULT true,
  created_by_email TEXT NOT NULL DEFAULT 'akachiholdingsltd@gmail.com',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ngo_partner_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID NOT NULL REFERENCES ngo_partners(id) ON DELETE CASCADE,
  organization_name TEXT NOT NULL,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('partner', 'management')),
  sender_name TEXT NOT NULL,
  sender_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  is_read_by_management BOOLEAN NOT NULL DEFAULT false,
  is_read_by_partner BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ngo_partner_msgs_partner ON ngo_partner_messages (partner_id, created_at DESC);

ALTER TABLE ngo_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE ngo_partner_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "partner_or_staff_read_ngo" ON ngo_partners;
CREATE POLICY "partner_or_staff_read_ngo" ON ngo_partners FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR LOWER(COALESCE(contact_email, '')) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_active = true)
  );

DROP POLICY IF EXISTS "partner_or_staff_read_ngo_msgs" ON ngo_partner_messages;
CREATE POLICY "partner_or_staff_read_ngo_msgs" ON ngo_partner_messages FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM ngo_partners np
      WHERE np.id = ngo_partner_messages.partner_id
        AND (np.user_id = auth.uid() OR LOWER(COALESCE(np.contact_email, '')) = LOWER(COALESCE(auth.jwt() ->> 'email', '')))
    )
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_active = true)
  );

-- Pre-seed Umande Trust (umande.org) if not already present
INSERT INTO ngo_partners (
  organization_name,
  website_url,
  contact_name,
  focus_areas,
  status,
  created_by_email
)
SELECT
  'Umande Trust',
  'https://umande.org',
  'Umande Trust Partnership Desk',
  'Community Aggregation, WASH & Regenerative Livelihoods',
  'active',
  'akachiholdingsltd@gmail.com'
WHERE NOT EXISTS (
  SELECT 1 FROM ngo_partners WHERE LOWER(organization_name) = 'umande trust'
);
