-- ============================================================================
-- KISAHOMI — Migration 009:
-- 1. Farm Issue Owner Privacy Column (owner_email on farm_issue_reports)
-- 2. Farm Hand / Manager Daily Activity Log (Requires Photo Evidence to Close)
-- Run ONCE in Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

-- 1. Link farm issues to the specific farm owner's email for strict privacy
ALTER TABLE farm_issue_reports
  ADD COLUMN IF NOT EXISTS owner_email TEXT;

CREATE INDEX IF NOT EXISTS idx_farm_issues_owner ON farm_issue_reports (LOWER(owner_email));

-- 2. Daily Farm Activity Log (Status stays 'open' until current farm status photo evidence is uploaded)
CREATE TABLE IF NOT EXISTS farm_daily_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_code TEXT NOT NULL,
  site_name TEXT NOT NULL,
  owner_email TEXT,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  worker_name TEXT NOT NULL,
  activities_summary TEXT NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  evidence_image_url TEXT,
  evidence_caption TEXT,
  opened_by_email TEXT NOT NULL,
  closed_by_email TEXT,
  closed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_daily_logs_site_date ON farm_daily_activity_logs (site_code, log_date DESC);
CREATE INDEX IF NOT EXISTS idx_daily_logs_owner ON farm_daily_activity_logs (LOWER(owner_email));

ALTER TABLE farm_daily_activity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "staff_or_owner_daily_logs" ON farm_daily_activity_logs;
CREATE POLICY "staff_or_owner_daily_logs" ON farm_daily_activity_logs FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_active = true)
    OR LOWER(COALESCE(owner_email, '')) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
  );
