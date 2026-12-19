-- =============================================================================
-- Migration 015: Verified Open-Access Field Manuals, Research Papers & Videos
-- Replaces broken video links and adds 9 playable YouTube training videos +
-- 2 additional FAO organic agriculture manuals.
-- =============================================================================

-- Remove obsolete / broken video entries that did not point to playable videos
DELETE FROM academy_resources
WHERE slug IN ('life-in-syntropy-youtube', 'life-in-syntropy-film');

INSERT INTO academy_resources (slug, resource_type, topic, title, author_org, summary, external_url) VALUES
  (
    'icraf-kenya-agroforestry-manual',
    'book',
    'Regenerative Agroforestry',
    'Agroforestry Extension Manual for Kenya',
    'ICRAF / World Agroforestry',
    'Comprehensive Kenyan field manual covering indigenous trees, soil improvement, improved fallows, live fences, and on-farm nurseries.',
    'https://apps.worldagroforestry.org/Units/Library/Books/PDFs/06_Agroforestry_extension_manual_for_kenya.pdf'
  ),
  (
    'icraf-kenya-local-names',
    'book',
    'Indigenous Crops',
    'Useful Trees and Shrubs for Kenya: Local Names',
    'World Agroforestry (ICRAF)',
    'Ethnobotanical directory cross-referencing Kenyan vernacular names with scientific taxonomy.',
    'https://apps.worldagroforestry.org/usefultrees/localnames/Kenya_local_names.pdf'
  ),
  (
    'syntropic-farming-guide-gotsch',
    'book',
    'Syntropic Farming',
    'Syntropic Farming Guide (Ernst Gotsch Method)',
    'Bosque de Niebla / Syntropic Community',
    'Field manual on natural succession, strategic pruning, and building abundant food forests without synthetic inputs.',
    'https://bosquedeniebla.com.mx/wp-content/uploads/2019/09/Syntropic-Farming-guide-1.pdf'
  ),
  (
    'fao-organic-agriculture-manual',
    'book',
    'Organic Farming',
    'Training Manual for Organic Agriculture (Smallholder Practices)',
    'FAO TECA / IFOAM / FiBL',
    'Step-by-step smallholder handbook covering organic conversion, mulching, water conservation, composting, crop rotation, and natural pest control.',
    'https://www.fao.org/fileadmin/templates/nr/sustainability_pathways/docs/Compilation_techniques_organic_agriculture_rev.pdf'
  ),
  (
    'fao-organic-soil-water-factsheets',
    'book',
    'Soil & Water Health',
    'Organic Agriculture, Soil Fertility & Water Conservation Fact Sheets',
    'UN FAO Working Group on Organic Agriculture',
    'Practical reference sheets on building soil microbial biomass, retaining soil moisture, and restoring degraded smallholder farmland.',
    'https://www.fao.org/4/y4587e/y4587e.pdf'
  ),
  (
    'fao-africa-agroecology-2024',
    'research_paper',
    'Regenerative Agriculture',
    'The Role of Agroecology and Regenerative Agriculture in Africa',
    'FAO Agroecology Knowledge Hub',
    'Synthesis from the Nairobi Africa Fertilizer & Soil Health Summit on biofertilizers and smallholder ecological intensification.',
    'https://www.fao.org/agroecology/new-knowledge-module/publications/detail/the-role-of-agroecology-and-regenerative-agriculture-in-farming-and-food-systems-in-africa/en'
  ),
  (
    'fao-120-studies-soil-health',
    'research_paper',
    'Soil & Brix Science',
    'Potential Regenerative Agricultural Practices to Rebuild Soil Health',
    'FAO Agroecology Knowledge Hub',
    'Review of 120 empirical studies evaluating biochar, organic amendments, agroforestry, and crop-livestock integration.',
    'https://www.fao.org/agroecology/new-knowledge-module/germinate/detail/potential-regenerative-agricultural-practices-for-different-ecosystems-to-rebuild-soil-health-and-ensure-food-security--a-comprehensive-review/en'
  ),
  (
    'syntropic-farming-kenya-video',
    'video',
    'Syntropic Farming',
    'Focus on Syntropic Farming in Kenya (Kilimo na Biashara)',
    'K24 TV Kenya',
    'Kenyan field feature explaining multi-strata syntropic agroforestry, natural plant succession, and building resilient tropical food forests.',
    'https://www.youtube.com/watch?v=tKTCNuK2JA0'
  ),
  (
    'kenya-agroecology-living-landscapes',
    'video',
    'Agroecology',
    'Kenya''s Agroecological Living Landscapes — Food System Transformation',
    'CGIAR / CIFOR-ICRAF / PELUM Kenya',
    'Inside Kenya''s collaborative agroecology hubs uniting farmers, researchers, and local institutions for climate-resilient farming.',
    'https://www.youtube.com/watch?v=dQSgGz4-69w'
  ),
  (
    'fao-soil-organic-carbon-video',
    'video',
    'Soil Health',
    'Soil Organic Carbon — The Treasure Beneath Our Feet',
    'UN Food & Agriculture Organization (FAO)',
    'Clear visual explainer on how soil organic carbon drives moisture retention, crop nutrition, and long-term farm productivity.',
    'https://www.youtube.com/watch?v=Ymy0IO7nizw'
  ),
  (
    'moringa-farming-kenya-smart-farm',
    'video',
    'Moringa',
    'Smart Farm: Moringa Cultivation, Greening & Farmer Training in Kenya',
    'Citizen TV Kenya',
    'How Kenyan farmers are transforming dryland plots into high-value Moringa oleifera enterprises for nutrition and agribusiness.',
    'https://www.youtube.com/watch?v=A5a_waT4u-o'
  ),
  (
    'moringa-value-addition-kenya',
    'video',
    'Moringa Value Addition',
    'Moringa Farming — The Miracle Tree & Value Addition in Kenya',
    'Farmers TV Kenya',
    'Practical Kenyan agribusiness walkthrough on Moringa tree management, leaf harvesting, drying, and value-added oil & powder processing.',
    'https://www.youtube.com/watch?v=Qw9365EkPQk'
  ),
  (
    'roselle-hibiscus-processing-guide',
    'video',
    'Hibiscus (Roselle)',
    'How to Fully Process Roselle Hibiscus (Harvesting, Drying & Storage)',
    'The Homestead Nurse',
    'Step-by-step post-harvest tutorial for picking, deseeded calyx prep, clean dehydration, and storing export-grade Roselle Hibiscus.',
    'https://www.youtube.com/watch?v=zKUzH4MmYO0'
  ),
  (
    'indigenous-vegetables-kenya-guide',
    'video',
    'Indigenous Vegetables',
    '7 Kenyan Indigenous Vegetables Ranked: Managu, Saget, Mitoo & Kunde',
    'AgriProfit Kenya',
    'Practical profitability breakdown of Kenya''s top traditional leafy greens—comparing harvest cycles, labour, and market demand.',
    'https://www.youtube.com/watch?v=9r5qoFpBJFg'
  ),
  (
    'organic-fertilizer-compost-east-africa',
    'video',
    'Composting & Bio-Inputs',
    'How to Make Organic Fertilizers Step-by-Step (East Africa Guide)',
    'Sawa World',
    'Hands-on smallholder training showing how to turn local farm residues into nutrient-rich organic fertilizer without synthetic chemicals.',
    'https://www.youtube.com/watch?v=4WyOm_8N9sY'
  ),
  (
    'drip-irrigation-kenya-installation',
    'video',
    'Water & Irrigation',
    'Drip Irrigation System Installation on a Kenyan Farm',
    'Aqua-Hub Kenya',
    'Field demonstration of layout, mainline fitting, and drip-line installation for water-efficient vegetable and fruit tree production in Kenya.',
    'https://www.youtube.com/watch?v=mNysytnVROM'
  )
ON CONFLICT (slug) DO UPDATE SET
  resource_type = EXCLUDED.resource_type,
  topic = EXCLUDED.topic,
  title = EXCLUDED.title,
  author_org = EXCLUDED.author_org,
  summary = EXCLUDED.summary,
  external_url = EXCLUDED.external_url;
