-- KISAHOMI — Migration 012: Farmer Onboarding Stages & Day-1 Expenditure Ledger
-- Tracks every outgrower farm from Stage 1 (Soil & Leaf Brix Test) through Stage 6 (Harvest),
-- with standard acreage-based service rates and Day-1 farmer expenditure tracking.

CREATE TABLE IF NOT EXISTS farmer_journey_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_code TEXT UNIQUE NOT NULL,
  farmer_name TEXT NOT NULL,
  farmer_email TEXT,
  acreage NUMERIC(8,3) NOT NULL DEFAULT 1.000,
  current_stage INTEGER NOT NULL DEFAULT 1 CHECK (current_stage BETWEEN 1 AND 6),
  stage_1_completed_at DATE,
  stage_2_completed_at DATE,
  stage_3_completed_at DATE,
  stage_4_completed_at DATE,
  stage_5_completed_at DATE,
  stage_6_completed_at DATE,
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_farmer_journey_email ON farmer_journey_stages (LOWER(farmer_email));

CREATE TABLE IF NOT EXISTS farmer_expenditures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_code TEXT NOT NULL,
  farmer_email TEXT,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  stage_number INTEGER NOT NULL DEFAULT 1 CHECK (stage_number BETWEEN 1 AND 6),
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  amount_kes NUMERIC(12,2) NOT NULL CHECK (amount_kes >= 0),
  paid_to TEXT DEFAULT 'KISAHOMI',
  payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'pending', 'partial')),
  is_kisahomi_service BOOLEAN NOT NULL DEFAULT FALSE,
  created_by_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_farmer_expenditures_site ON farmer_expenditures (site_code, expense_date DESC);
CREATE INDEX IF NOT EXISTS idx_farmer_expenditures_email ON farmer_expenditures (LOWER(farmer_email));

ALTER TABLE farmer_journey_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE farmer_expenditures ENABLE ROW LEVEL SECURITY;

-- Seed verified KISAHOMI outgrowers with reports:
-- All 4 have completed Stage 1 (Soil & Leaf Brix Test).
-- Regina has also completed Stage 2 (Site Design, Mapping & Pegging).
INSERT INTO farmer_journey_stages (
  site_code, farmer_name, farmer_email, acreage, current_stage,
  stage_1_completed_at, stage_2_completed_at, notes
)
VALUES
  (
    'KSH-OUT-REGINA',
    'Regina Akinyi Ojala',
    'ojalare063@gmail.com',
    1.730,
    2,
    '2026-12-01',
    CURRENT_DATE,
    'Completed Site Visit (Soil & Leaf Brix Test) and Site Design, Mapping & Pegging.'
  ),
  (
    'KSH-OUT-ECHO',
    'Kentice Tikolo',
    'ktikolo@gmail.com',
    2.870,
    1,
    '2026-12-05',
    NULL,
    'Completed Site Visit (Soil & Leaf Brix Test). Next: Site Design, Mapping & Pegging.'
  ),
  (
    'KSH-OUT-DOROTHY',
    'Dorothy Adega',
    'dorothy.adega@gmail.com',
    0.540,
    1,
    '2026-12-06',
    NULL,
    'Completed Site Visit (Soil & Leaf Brix Test). Next: Site Design, Mapping & Pegging.'
  ),
  (
    'KSH-OUT-DORCAS',
    'Dorcas Ayodo',
    NULL,
    1.000,
    1,
    '2026-12-06',
    NULL,
    'Completed Site Visit (Soil & Leaf Brix Test). Next: Site Design, Mapping & Pegging.'
  )
ON CONFLICT (site_code) DO NOTHING;

-- Seed verified Day-1 KISAHOMI service expenditures (idempotent — safe to re-run):
INSERT INTO farmer_expenditures (
  site_code, farmer_email, expense_date, stage_number, category,
  description, amount_kes, paid_to, payment_status, is_kisahomi_service, created_by_email
)
SELECT
  v.site_code, v.farmer_email, v.expense_date, v.stage_number, v.category,
  v.description, v.amount_kes, 'KISAHOMI', 'paid', TRUE, 'system_seed'
FROM (
  VALUES
    ('KSH-OUT-REGINA',  'ojalare063@gmail.com',    DATE '2026-12-01', 1, 'site_visit_soil_leaf',   'Site Visit — Soil Test & Leaf Brix Test',                                    10000.00),
    ('KSH-OUT-REGINA',  'ojalare063@gmail.com',    CURRENT_DATE,      2, 'design_mapping_pegging', 'Site Design, Mapping & Pegging (> 1 acre rate, excl. transport)',            7500.00),
    ('KSH-OUT-ECHO',    'ktikolo@gmail.com',       DATE '2026-12-05', 1, 'site_visit_soil_leaf',   'Site Visit — Soil Test & Leaf Brix Test (> 1 acre farm)',                    15000.00),
    ('KSH-OUT-DOROTHY', 'dorothy.adega@gmail.com', DATE '2026-12-06', 1, 'site_visit_soil_leaf',   'Site Visit — Soil Test & Leaf Brix Test',                                    10000.00),
    ('KSH-OUT-DORCAS',  NULL,                      DATE '2026-12-06', 1, 'site_visit_soil_leaf',   'Site Visit — Soil Test & Leaf Brix Test',                                    10000.00)
) AS v(site_code, farmer_email, expense_date, stage_number, category, description, amount_kes)
WHERE NOT EXISTS (
  SELECT 1
  FROM farmer_expenditures fe
  WHERE fe.site_code = v.site_code
    AND fe.stage_number = v.stage_number
    AND fe.category = v.category
    AND fe.is_kisahomi_service = TRUE
);
