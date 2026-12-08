-- ============================================================================
-- KISAHOMI — Migration 007: Link Outgrower Emails to Real Soil Reports
-- Ensures Regina, Kentice, and Dorothy immediately see their November 2026
-- Soil Test & Farm Development PDFs in /account upon first login.
-- Run ONCE in Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT false;

-- Link Regina, Kentice, and Dorothy emails to their seeded real Soil Report PDFs
UPDATE farmer_documents
SET farmer_email = 'ojalare063@gmail.com'
WHERE farmer_code = 'KSH-OG-REGINA';

UPDATE farmer_documents
SET farmer_email = 'ktikolo@gmail.com'
WHERE farmer_code = 'KSH-OG-KENTICE';

UPDATE farmer_documents
SET farmer_email = 'dorothy.adega@gmail.com'
WHERE farmer_code = 'KSH-OG-DOROTHY';
