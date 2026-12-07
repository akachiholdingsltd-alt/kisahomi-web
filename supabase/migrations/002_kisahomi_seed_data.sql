-- ============================================================================
-- KISAHOMI — Initial Operational & Catalog Seed Data
-- Run in Supabase SQL Editor as Migration 002 (after 001)
-- ============================================================================

-- 1. FOUR COUNTIES + NAIROBI DISTRIBUTION
INSERT INTO counties (name, center_lat, center_lng, sub_counties) VALUES
  ('Siaya', 0.06060, 34.28940, '["Gem", "Bondo", "Ugenya", "Ugunja", "Alego Usonga", "Rarieda"]'::jsonb),
  ('Kisumu', -0.10000, 34.75000, '["Kisumu Central", "Kisumu East", "Kisumu West", "Seme", "Nyando", "Muhoroni", "Nyakach"]'::jsonb),
  ('Homa Bay', -0.51670, 34.45000, '["Homa Bay Town", "Suba North", "Suba South", "Ndhiwa", "Rangwe", "Karachuonyo", "Kasipul", "Kabondo Kasipul"]'::jsonb),
  ('Migori', -1.06670, 34.47110, '["Uriri", "Rongo", "Awendo", "Suna East", "Suna West", "Nyatike", "Kuria West", "Kuria East"]'::jsonb),
  ('Nairobi', -1.28640, 36.81720, '["Ruai", "Embakasi", "Westlands"]'::jsonb)
ON CONFLICT (name) DO NOTHING;

-- 2. KISAHOMI HQ, AKACHI FARM SITES BLOCK, OUTGROWERS & HUBS
-- Note: KISAHOMI HQ (OGERO) has include_in_cultivated_totals = false (Processing, Demo & Training Site)
WITH c AS (SELECT id, name FROM counties)
INSERT INTO sites (code, name, county_id, owner_block, site_type, sub_county, locality, acreage, include_in_cultivated_totals, farm_manager_name) VALUES
  ('KSH-HQ-OGERO', 'KISAHOMI HQ (OGERO)', (SELECT id FROM c WHERE name = 'Siaya'), 'kisahomi_hq', 'hq_hub', 'Gem', 'Ogero', 30.000, false, 'Mr. Audi (Processing & Demo HQ)'),
  ('KSH-BLK-AKACHI', 'KISAHOMI Farm Sites (Akachi Block)', (SELECT id FROM c WHERE name = 'Siaya'), 'kisahomi_farm_sites', 'farm_block', 'Gem', 'Gem Sub-County', NULL, false, 'Mr. Walgwe'),
  ('KSH-HUB-NBO', 'Nairobi Hub (Ruai)', (SELECT id FROM c WHERE name = 'Nairobi'), 'distribution_hub', 'packaging_distribution_hub', 'Ruai', 'Ruai', NULL, false, 'Brenda'),
  ('KSH-HUB-KSM', 'Kisumu County Hub', (SELECT id FROM c WHERE name = 'Kisumu'), 'county_hub', 'county_hub', 'Kisumu', 'Kisumu', NULL, false, 'Regional Lead'),
  ('KSH-HUB-HBY', 'Homa Bay County Hub', (SELECT id FROM c WHERE name = 'Homa Bay'), 'county_hub', 'county_hub', 'Homa Bay', 'Homa Bay', NULL, false, 'Regional Lead'),
  ('KSH-OUT-ECHO', 'Echo-Fruits Farm', (SELECT id FROM c WHERE name = 'Siaya'), 'outgrower', 'outgrower_farm', 'Bondo', 'Abom', 2.870, true, 'Hilary'),
  ('KSH-OUT-REGINA', 'Regina''s Farm', (SELECT id FROM c WHERE name = 'Siaya'), 'outgrower', 'outgrower_farm', 'Bondo', 'Gombe', 1.730, true, 'Grivine'),
  ('KSH-OUT-DORCAS', 'Dorcas''s Farm', (SELECT id FROM c WHERE name = 'Migori'), 'outgrower', 'outgrower_farm', 'Uriri', 'Uriri', 1.000, true, 'Dorcas'),
  ('KSH-OUT-DOROTHY', 'Dorothy''s Farm', (SELECT id FROM c WHERE name = 'Migori'), 'outgrower', 'outgrower_farm', 'Uriri', 'Uriri', 0.500, true, 'Dorothy')
ON CONFLICT (code) DO NOTHING;

-- KISAHOMI Farm Sites (4 Sub-Outgrowers rolled up into Akachi Block = 0.875 ac)
WITH c AS (SELECT id, name FROM counties),
     blk AS (SELECT id FROM sites WHERE code = 'KSH-BLK-AKACHI')
INSERT INTO sites (code, name, county_id, parent_site_id, owner_block, site_type, sub_county, locality, acreage, include_in_cultivated_totals, farm_manager_name) VALUES
  ('KSH-AK-WPF', 'WPF Farm', (SELECT id FROM c WHERE name = 'Siaya'), (SELECT id FROM blk), 'kisahomi_farm_sites', 'sub_outgrower', 'Gem', 'Mutumbu', 0.250, true, 'Ezekiel'),
  ('KSH-AK-ORANGO', 'Orango''s Farm', (SELECT id FROM c WHERE name = 'Siaya'), (SELECT id FROM blk), 'kisahomi_farm_sites', 'sub_outgrower', 'Gem', 'Ahono', 0.125, true, 'Victor'),
  ('KSH-AK-NYARKISII', 'Nyar-Kisii Farm', (SELECT id FROM c WHERE name = 'Siaya'), (SELECT id FROM blk), 'kisahomi_farm_sites', 'sub_outgrower', 'Gem', 'Ahono', 0.250, true, 'Moraa'),
  ('KSH-AK-YALA-SCH', 'Yala Township Primary School', (SELECT id FROM c WHERE name = 'Siaya'), (SELECT id FROM blk), 'kisahomi_farm_sites', 'institutional_school', 'Gem', 'Yala', 0.250, true, 'Mr. Odinga')
ON CONFLICT (code) DO NOTHING;

-- 3. BUZZING SAFARI 2026 PILOT COHORT
INSERT INTO buzzing_safari_cohorts (site_id, county_id, cohort_year, current_phase, student_count, completed_modules, mentor_name)
SELECT s.id, s.county_id, 2026, 1, 120, ARRAY['Sustainable Vegetable Production'], 'Mr. Odinga'
FROM sites s WHERE s.code = 'KSH-AK-YALA-SCH'
ON CONFLICT DO NOTHING;

-- 4. SAMPLE PUBLIC SCAN-TO-SOIL TRACEABILITY BATCH (WITH SOIL TEST & BRIX READINGS)
INSERT INTO traceability_batches (
  batch_code, product_name, source_county_id, outgrower_group_label,
  soil_summary_snapshot, avg_leaf_brix, brix_verified,
  regenerative_practices, harvested_from, harvested_to, is_public
) VALUES (
  'KSH-2026-HIB-001',
  'Sun-Dried Organic Hibiscus (Roselle) Calyces',
  (SELECT id FROM counties WHERE name = 'Siaya'),
  'Siaya Gem & Bondo Regenerative Outgrower Cluster',
  '{"ph": 6.4, "nitrogen_ppm": 48, "phosphorus_ppm": 34, "potassium_ppm": 215, "ec_ms_cm": 0.41, "moisture_pct": 29, "organic_matter_pct": 4.2, "tested_at": "2026-11-18"}'::jsonb,
  14.20,
  true,
  ARRAY['Syntropic Intercropping', 'Zero Synthetic Pesticides', 'Vermicompost & Biochar Amendment', 'Pollinator Strip Borders'],
  '2026-11-10',
  '2026-11-24',
  true
) ON CONFLICT (batch_code) DO NOTHING;

-- 5. SHOP CATALOG (FARM INPUTS, SEEDLINGS & AGGREGATED PRODUCE)
INSERT INTO products (sku, slug, name, catalog_group, category, unit, description, base_retail_price_kes, brix_badge_enabled, active_batch_id, specs) VALUES
  ('KSH-PRD-HIB-500', 'dried-hibiscus-roselle', 'Organic Dried Hibiscus (Roselle)', 'produce', 'Botanicals & Herbs', '500g Pack', 'Vibrant sun-dried ruby calyces aggregated from Siaya and Migori regenerative outgrowers.', 650, true, (SELECT id FROM traceability_batches WHERE batch_code = 'KSH-2026-HIB-001'), '{"origin":"Siaya & Migori"}'::jsonb),
  ('KSH-PRD-MOR-500', 'moringa-leaf-powder', 'Shade-Dried Moringa Leaf Powder', 'produce', 'Superfoods', '500g Pack', 'Nutrient-dense, finely milled organic Moringa oleifera leaf powder.', 850, true, NULL, '{"origin":"Siaya & Homa Bay"}'::jsonb),
  ('KSH-PRD-LEM-250', 'dried-lemongrass-tea', 'Aromatic Dried Lemongrass', 'produce', 'Botanicals & Herbs', '250g Pack', 'Fragrant regenerative lemongrass cut for herbal infusions and botanical extraction.', 400, true, NULL, '{"origin":"Gem, Siaya"}'::jsonb),
  ('KSH-PRD-FLR-BAN', 'green-banana-flour', 'Regenerative Green Banana Flour', 'produce', 'Artisanal Flours', '1 kg Pack', 'Gluten-free resistant-starch banana flour processed at KISAHOMI HQ.', 550, false, NULL, '{"origin":"Nyanza Basin"}'::jsonb),
  ('KSH-PRD-FLR-CAS', 'cassava-flour', 'High-Quality Cassava Flour', 'produce', 'Artisanal Flours', '1 kg Pack', 'Clean, sun-dried and finely milled cassava flour for baking and porridge.', 320, false, NULL, '{"origin":"Siaya & Migori"}'::jsonb),
  ('KSH-PRD-FLR-SWP', 'sweet-potato-flour', 'Orange-Fleshed Sweet Potato Flour', 'produce', 'Artisanal Flours', '1 kg Pack', 'Vitamin-A rich sweet potato flour aggregated from four-county farmers.', 480, false, NULL, '{"origin":"Homa Bay & Siaya"}'::jsonb),
  ('KSH-PRD-HON-500', 'raw-nyanza-honey', 'Raw Apiary Wildflower Honey', 'produce', 'Honey & Bee Products', '500g Jar', 'Unfiltered raw honey harvested from regenerative farm apiaries.', 900, false, NULL, '{"origin":"Siaya & Migori"}'::jsonb),
  ('KSH-PRD-IVG-BNDL', 'indigenous-vegetables-bundle', 'Fresh Indigenous Vegetables (Akeyo, Apoth, Mitoo, Osuga)', 'produce', 'Indigenous Vegetables', '1 kg Assorted', 'Brix-verified traditional Luo leafy greens harvested fresh daily.', 250, true, NULL, '{"origin":"Gem & Bondo"}'::jsonb),
  ('KSH-INP-FERT-25', 'vermicompost-organic-fertilizer', 'KISAHOMI Vermicompost Organic Fertilizer', 'farm_input', 'Organic Fertilizers', '25 kg Bag', 'Rich red-worm vermicompost and biochar soil builder for living soils.', 1800, false, NULL, '{"rate_per_acre":8}'::jsonb),
  ('KSH-INP-FOL-1L', 'organic-foliar-spray', 'Botanical Mineral Foliar Spray', 'farm_input', 'Foliar Sprays', '1 Litre', 'Liquid bio-stimulant formulated to boost leaf Brix and plant immunity.', 950, false, NULL, '{"rate_per_acre":2}'::jsonb),
  ('KSH-INP-BIO-1L', 'neem-biopesticide', 'Cold-Pressed Neem Biopesticide', 'farm_input', 'Biopesticides', '1 Litre', 'Natural azadirachtin botanical crop protectant safe for pollinators.', 1100, false, NULL, '{"rate_per_acre":1.5}'::jsonb),
  ('KSH-SDL-HIB', 'hibiscus-seedlings', 'Certified Hibiscus (Roselle) Seedlings', 'seedling', 'Botanical Seedlings', 'Per Seedling', 'Hardened nursery seedlings ready for field transplanting.', 25, false, NULL, '{"seedlings_per_acre":4000}'::jsonb),
  ('KSH-SDL-MOR', 'moringa-seedlings', 'Moringa oleifera Seedlings', 'seedling', 'Tree Seedlings', 'Per Seedling', 'Fast-growing multi-purpose Moringa seedlings from KISAHOMI nurseries.', 50, false, NULL, '{"seedlings_per_acre":1000}'::jsonb),
  ('KSH-SDL-COC', 'cocoa-seedlings', 'Grafted Cocoa Seedlings', 'seedling', 'High-Value Tree Seedlings', 'Per Seedling', 'Disease-tolerant cocoa seedlings suited for humid Nyanza agroforestry.', 200, false, NULL, '{"seedlings_per_acre":450}'::jsonb),
  ('KSH-SDL-VAN', 'vanilla-vines', 'Vanilla planifolia Rooted Cuttings', 'seedling', 'High-Value Spices', 'Per Cutting', 'Vigorous shaded agroforestry vanilla vines.', 350, false, NULL, '{"seedlings_per_acre":600}'::jsonb),
  ('KSH-SDL-PAW', 'pawpaw-seedlings', 'Hybrid Red Lady Pawpaw Seedlings', 'seedling', 'Fruit Seedlings', 'Per Seedling', 'Early-fruiting sweet papaya seedlings.', 80, false, NULL, '{"seedlings_per_acre":800}'::jsonb)
ON CONFLICT (sku) DO NOTHING;

-- Tiered MOQ pricing for Retailers & Wholesalers
INSERT INTO product_price_tiers (product_id, tier, min_qty, unit_price_kes)
SELECT id, 'retailer'::buyer_tier, 10, ROUND(base_retail_price_kes * 0.85, 2) FROM products
ON CONFLICT DO NOTHING;

INSERT INTO product_price_tiers (product_id, tier, min_qty, unit_price_kes)
SELECT id, 'wholesaler'::buyer_tier, 50, ROUND(base_retail_price_kes * 0.72, 2) FROM products
ON CONFLICT DO NOTHING;

-- 6. VERIFIED OPEN-ACCESS ACADEMY LIBRARY RESOURCES
INSERT INTO academy_resources (slug, resource_type, topic, title, author_org, summary, external_url) VALUES
  ('icraf-kenya-agroforestry-manual', 'book', 'regenerative', 'Agroforestry Extension Manual for Kenya', 'ICRAF / World Agroforestry', 'Comprehensive Kenyan field manual covering indigenous trees, soil improvement, improved fallows, live fences, and on-farm nurseries.', 'https://apps.worldagroforestry.org/Units/Library/Books/PDFs/06_Agroforestry_extension_manual_for_kenya.pdf'),
  ('icraf-kenya-local-names', 'book', 'indigenous_crops', 'Useful Trees and Shrubs for Kenya: Local Names', 'World Agroforestry (ICRAF)', 'Ethnobotanical directory cross-referencing Kenyan vernacular names with scientific taxonomy.', 'https://apps.worldagroforestry.org/usefultrees/localnames/Kenya_local_names.pdf'),
  ('syntropic-farming-guide-gotsch', 'book', 'syntropic', 'Syntropic Farming Guide (Ernst Gotsch Method)', 'Bosque de Niebla / Syntropic Community', 'Field manual on natural succession, strategic pruning, and building abundant food forests without synthetic inputs.', 'https://bosquedeniebla.com.mx/wp-content/uploads/2019/09/Syntropic-Farming-guide-1.pdf'),
  ('fao-africa-agroecology-2024', 'research_paper', 'regenerative', 'The Role of Agroecology and Regenerative Agriculture in Africa', 'FAO Agroecology Knowledge Hub', 'Synthesis from the Nairobi Africa Fertilizer & Soil Health Summit on biofertilizers and smallholder ecological intensification.', 'https://www.fao.org/agroecology/new-knowledge-module/publications/detail/the-role-of-agroecology-and-regenerative-agriculture-in-farming-and-food-systems-in-africa/en'),
  ('fao-120-studies-soil-health', 'research_paper', 'soil_brix', 'Potential Regenerative Agricultural Practices to Rebuild Soil Health', 'FAO Agroecology Knowledge Hub', 'Review of 120 empirical studies (2000-2025) evaluating biochar, organic amendments, agroforestry, and crop-livestock integration.', 'https://www.fao.org/agroecology/new-knowledge-module/germinate/detail/potential-regenerative-agricultural-practices-for-different-ecosystems-to-rebuild-soil-health-and-ensure-food-security--a-comprehensive-review/en'),
  ('life-in-syntropy-youtube', 'video', 'syntropic', 'Life in Syntropy — Official Ernst Gotsch Field Videos', 'Agenda Gotsch (YouTube)', '40+ open-access videos covering syntropic cassava planting, pruning as irrigation, and natural succession.', 'https://www.youtube.com/@LifeinSyntropy/videos'),
  ('life-in-syntropy-film', 'video', 'permaculture', 'Life in Syntropy (COP21 Documentary Short Film)', 'Regeneration International', 'Documentary showing how degraded pastureland transforms into water-retaining, high-yield agroforests.', 'https://regenerationinternational.org/2016/01/06/life-in-syntropy/')
ON CONFLICT (slug) DO NOTHING;
