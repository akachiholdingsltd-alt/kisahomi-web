-- KISAHOMI — Migration 013: Custom Farm Plans (> 2 Acres), Starting Point → Long-Term Goals & Crop Wishlists
-- Farms <= 2 acres follow the Standard KISAHOMI Program as-is.
-- Farms > 2 acres unlock the Custom Farm Masterplan track (farmer submits goals, crop wishlist & outside-scope crops;
-- KISAHOMI calculates custom fees and still supports marketing outside-scope crops via the CHIRO platform).

ALTER TABLE farmer_journey_stages
  ADD COLUMN IF NOT EXISTS program_track TEXT NOT NULL DEFAULT 'standard_program'
    CHECK (program_track IN ('standard_program', 'custom_plan')),
  ADD COLUMN IF NOT EXISTS starting_point TEXT,
  ADD COLUMN IF NOT EXISTS long_term_goal TEXT,
  ADD COLUMN IF NOT EXISTS crop_wishlist TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS outside_scope_crops TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS custom_wants TEXT,
  ADD COLUMN IF NOT EXISTS custom_quote_kes NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS custom_quote_notes TEXT,
  ADD COLUMN IF NOT EXISTS wishlist_submitted_at TIMESTAMPTZ;

-- Automatically classify farms > 2 acres into the Custom Farm Masterplan track
UPDATE farmer_journey_stages
SET
  program_track = 'custom_plan',
  starting_point = COALESCE(
    starting_point,
    ROUND(acreage, 2)::TEXT || ' ac — Soil & Leaf Brix Test completed. Ready to customize your farm masterplan.'
  ),
  long_term_goal = COALESCE(
    long_term_goal,
    'Custom multi-crop regenerative farm built around your goals and crop wishlist, with full KISAHOMI platform marketing support.'
  )
WHERE acreage > 2.0;

-- Populate Starting Point -> Long-Term Goal defaults for Standard Program farms (<= 2 acres)
UPDATE farmer_journey_stages
SET
  program_track = 'standard_program',
  starting_point = COALESCE(
    starting_point,
    CASE
      WHEN current_stage >= 2 THEN ROUND(acreage, 2)::TEXT || ' ac — Soil & Leaf Brix Test + Site Design, Mapping & Pegging completed.'
      ELSE ROUND(acreage, 2)::TEXT || ' ac — Soil & Leaf Brix Test completed. Ready for Site Design, Mapping & Pegging.'
    END
  ),
  long_term_goal = COALESCE(
    long_term_goal,
    'Full KISAHOMI organic outgrower production block delivering certified harvests to KISAHOMI Aggregation Centres.'
  )
WHERE acreage <= 2.0;
