export interface CatalogProduct {
  id: string;
  sku: string;
  slug: string;
  name: string;
  catalog_group: 'farm_input' | 'seedling' | 'produce';
  category: string;
  unit: string;
  description: string;
  base_retail_price_kes: number;
  brix_badge_enabled: boolean;
  batch_code?: string | null;
  specs: Record<string, string | number>;
  tiers: {
    tier: 'consumer' | 'retailer' | 'wholesaler';
    min_qty: number;
    unit_price_kes: number;
  }[];
}

export interface SiteRecord {
  code: string;
  name: string;
  county: string;
  sub_county: string;
  locality: string;
  owner_block: 'kisahomi_hq' | 'kisahomi_farm_sites' | 'outgrower' | 'county_hub' | 'distribution_hub';
  site_type: string;
  acreage: number | null;
  include_in_cultivated_totals: boolean;
  farm_manager_name: string;
  role_note: string;
}

export interface AcademyResource {
  slug: string;
  resource_type: 'book' | 'research_paper' | 'video' | 'workshop';
  topic: string;
  title: string;
  author_org: string;
  summary: string;
  external_url: string;
}

export interface TracePassport {
  batch_code: string;
  product_name: string;
  county_name: string;
  outgrower_group_label: string;
  harvested_from: string;
  harvested_to: string;
  soil_test_readings: {
    ph: number;
    nitrogen_ppm: number;
    phosphorus_ppm: number;
    potassium_ppm: number;
    ec_ms_cm: number;
    moisture_pct: number;
    organic_matter_pct: number;
    tested_at: string;
  };
  avg_leaf_brix: number;
  brix_verified: boolean;
  regenerative_practices: string[];
  eudr_geojson_url?: string | null;
}

export const FALLBACK_SITES: SiteRecord[] = [
  {
    code: 'KSH-HQ-OGERO',
    name: 'KISAHOMI HQ & Siaya County Aggregation Centre',
    county: 'Siaya',
    sub_county: 'Gem',
    locality: 'Siaya County HQ',
    owner_block: 'kisahomi_hq',
    site_type: 'hq_hub',
    acreage: 30,
    include_in_cultivated_totals: false,
    farm_manager_name: 'Mr. Audi',
    role_note: 'Processing, Demonstration & Training Site (Excluded from Cultivated Totals)',
  },
  {
    code: 'KSH-AK-WPF',
    name: 'WPF Farm',
    county: 'Siaya',
    sub_county: 'Gem',
    locality: 'Mutumbu',
    owner_block: 'kisahomi_farm_sites',
    site_type: 'sub_outgrower',
    acreage: 0.25,
    include_in_cultivated_totals: true,
    farm_manager_name: 'Ezekiel',
    role_note: 'KISAHOMI Farm Site (Akachi Block)',
  },
  {
    code: 'KSH-AK-ORANGO',
    name: "Orango's Farm",
    county: 'Siaya',
    sub_county: 'Gem',
    locality: 'Ahono',
    owner_block: 'kisahomi_farm_sites',
    site_type: 'sub_outgrower',
    acreage: 0.125,
    include_in_cultivated_totals: true,
    farm_manager_name: 'Victor',
    role_note: 'KISAHOMI Farm Site (Akachi Block)',
  },
  {
    code: 'KSH-AK-NYARKISII',
    name: 'Nyar-Kisii Farm',
    county: 'Siaya',
    sub_county: 'Gem',
    locality: 'Ahono',
    owner_block: 'kisahomi_farm_sites',
    site_type: 'sub_outgrower',
    acreage: 0.25,
    include_in_cultivated_totals: true,
    farm_manager_name: 'Moraa',
    role_note: 'KISAHOMI Farm Site (Akachi Block)',
  },
  {
    code: 'KSH-AK-YALA-SCH',
    name: 'Yala Township Primary School',
    county: 'Siaya',
    sub_county: 'Gem',
    locality: 'Yala',
    owner_block: 'kisahomi_farm_sites',
    site_type: 'institutional_school',
    acreage: 0.25,
    include_in_cultivated_totals: true,
    farm_manager_name: 'Mr. Odinga',
    role_note: 'Buzzing Safari 2026 Institutional School Farming Pilot (Akachi Block)',
  },
  {
    code: 'KSH-OUT-ECHO',
    name: 'Echo-Fruits Farm',
    county: 'Siaya',
    sub_county: 'Bondo',
    locality: 'Abom',
    owner_block: 'outgrower',
    site_type: 'outgrower_farm',
    acreage: 2.87,
    include_in_cultivated_totals: true,
    farm_manager_name: 'Hilary',
    role_note: 'Outgrower Partner Farm',
  },
  {
    code: 'KSH-OUT-REGINA',
    name: "Regina's Farm",
    county: 'Siaya',
    sub_county: 'Bondo',
    locality: 'Gombe',
    owner_block: 'outgrower',
    site_type: 'outgrower_farm',
    acreage: 1.73,
    include_in_cultivated_totals: true,
    farm_manager_name: 'Grivine',
    role_note: 'Outgrower Partner Farm',
  },
  {
    code: 'KSH-OUT-DORCAS',
    name: "Dorcas's Farm",
    county: 'Migori',
    sub_county: 'Uriri',
    locality: 'Uriri',
    owner_block: 'outgrower',
    site_type: 'outgrower_farm',
    acreage: 1.0,
    include_in_cultivated_totals: true,
    farm_manager_name: 'Dorcas',
    role_note: 'Outgrower Partner Farm (Self-Supervised)',
  },
  {
    code: 'KSH-OUT-DOROTHY',
    name: "Dorothy's Farm",
    county: 'Migori',
    sub_county: 'Uriri',
    locality: 'Uriri',
    owner_block: 'outgrower',
    site_type: 'outgrower_farm',
    acreage: 0.5,
    include_in_cultivated_totals: true,
    farm_manager_name: 'Dorothy',
    role_note: 'Outgrower Partner Farm (Self-Supervised)',
  },
  {
    code: 'KSH-HUB-NBO',
    name: 'Nairobi Hub (Ruai)',
    county: 'Nairobi',
    sub_county: 'Ruai',
    locality: 'Ruai',
    owner_block: 'distribution_hub',
    site_type: 'packaging_distribution_hub',
    acreage: null,
    include_in_cultivated_totals: false,
    farm_manager_name: 'Brenda',
    role_note: 'Packaging, Retail Fulfilment & Distribution Hub',
  },
];

export const ORG_LEADERSHIP = [
  {
    tier: 'Board & Founding Directors (Super Admins)',
    lead: 'Akachi Ventures Ltd & Lacamo Organics Ltd',
    scope: 'Unified joint governance, strategic capital, commercial oversight, and full cross-network transparency.',
    reports: ['Joint Steering Committee (JSC)'],
  },
  {
    tier: 'Head of Operations',
    lead: 'Ms. Otieno',
    scope: 'Commercial fulfilment, packaging, distribution, sales, online marketing, and export coordination.',
    reports: [
      'Brenda — Nairobi Ruai (Packaging & Distribution)',
      'Nympha — Sales & Online Marketing',
      'Ettah — Sales & Buyer Accounts',
      'Export Fulfilment Desk',
    ],
  },
  {
    tier: 'Head of Production',
    lead: 'Mr. Walgwe',
    scope: 'Regenerative agronomy, soil/Brix field execution, school farming, and supervision of all farm managers across the four counties.',
    reports: [
      'Akachi Block (0.875 ac): Ezekiel (WPF), Victor (Orango), Moraa (Nyar-Kisii), Mr. Odinga (Yala Township Primary)',
      'Outgrowers (6.100 ac): Hilary (Echo-Fruits), Grivine (Regina), Dorcas (Uriri), Dorothy (Uriri)',
    ],
  },
  {
    tier: 'Head of Processing, Value Addition & Data Analytics',
    lead: 'Mr. Audi',
    scope: 'KISAHOMI HQ & Siaya County Aggregation Centre processing & demonstration hub, soil/Brix lab analytics, Scan-to-Soil traceability, and JSC reporting.',
    reports: [
      'KISAHOMI HQ & Siaya County Aggregation Centre',
      'Quality, Soil & Brix Analytics',
      'Value Addition & Traceability Passports',
    ],
  },
];

function makeProduct(
  id: string,
  sku: string,
  slug: string,
  name: string,
  catalog_group: 'farm_input' | 'seedling' | 'produce',
  category: string,
  unit: string,
  description: string,
  base: number,
  brix: boolean,
  specs: Record<string, string | number>,
  batch_code?: string
): CatalogProduct {
  return {
    id,
    sku,
    slug,
    name,
    catalog_group,
    category,
    unit,
    description,
    base_retail_price_kes: base,
    brix_badge_enabled: brix,
    batch_code: batch_code ?? null,
    specs,
    tiers: [
      { tier: 'consumer', min_qty: 1, unit_price_kes: base },
      { tier: 'retailer', min_qty: 10, unit_price_kes: Math.round(base * 0.85) },
      { tier: 'wholesaler', min_qty: 50, unit_price_kes: Math.round(base * 0.72) },
    ],
  };
}

export const FALLBACK_PRODUCTS: CatalogProduct[] = [
  makeProduct('p-hib', 'KSH-PRD-HIB-500', 'dried-hibiscus-roselle', 'Organic Dried Hibiscus (Roselle)', 'produce', 'Botanicals & Herbs', '500g Pack', 'Vibrant sun-dried ruby calyces aggregated from Siaya and Migori regenerative outgrowers.', 650, true, { origin: 'Siaya & Migori' }, 'KSH-2026-HIB-001'),
  makeProduct('p-mor', 'KSH-PRD-MOR-500', 'moringa-leaf-powder', 'Organic Shade-Dried Moringa Leaf Powder', 'produce', 'Superfoods', '500g Pack', '100% organic, nutrient-dense finely milled Moringa oleifera leaf powder.', 850, true, { origin: 'Siaya & Homa Bay' }),
  makeProduct('p-lem', 'KSH-PRD-LEM-250', 'dried-lemongrass-tea', 'Organic Aromatic Dried Lemongrass', 'produce', 'Botanicals & Herbs', '250g Pack', '100% organic fragrant lemongrass sun-dried and cut for herbal infusions and extraction.', 400, true, { origin: 'Gem, Siaya' }),
  makeProduct('p-ban', 'KSH-PRD-FLR-BAN', 'green-banana-flour', 'Organic Regenerative Green Banana Flour', 'produce', 'Artisanal Flours', '1 kg Pack', '100% organic gluten-free resistant-starch green banana flour processed at KISAHOMI HQ.', 550, false, { origin: 'Nyanza Basin' }),
  makeProduct('p-cas', 'KSH-PRD-FLR-CAS', 'cassava-flour', 'Organic Cassava Flour', 'produce', 'Artisanal Flours', '1 kg Pack', '100% organic sun-dried and finely milled cassava flour for baking and porridge.', 320, false, { origin: 'Siaya & Migori' }),
  makeProduct('p-swp', 'KSH-PRD-FLR-SWP', 'organic-sweet-potatoes', 'Organic Sweet Potatoes', 'produce', 'Fresh Organic Produce', '1 kg', '100% organic, naturally sweet orange-fleshed sweet potatoes harvested fresh from KISAHOMI regenerative farms.', 180, false, { origin: 'Homa Bay & Siaya' }),
  makeProduct('p-hon', 'KSH-PRD-HON-500', 'raw-nyanza-honey', 'Organic Raw Apiary Wildflower Honey', 'produce', 'Honey & Bee Products', '500g Jar', '100% organic unfiltered raw wildflower honey harvested from regenerative farm apiaries.', 900, false, { origin: 'Siaya & Migori' }),
  makeProduct('p-ivg', 'KSH-PRD-IVG-BNDL', 'indigenous-vegetables-bundle', 'Organic Fresh Indigenous Vegetables (Akeyo, Apoth, Mitoo, Osuga)', 'produce', 'Indigenous Vegetables', '1 kg Assorted', '100% organic Brix-verified traditional Kenyan leafy greens harvested fresh daily.', 250, true, { origin: 'Gem & Bondo' }),
  makeProduct('i-fert', 'KSH-INP-FERT-25', 'vermicompost-organic-fertilizer', 'KISAHOMI Vermicompost Organic Fertilizer', 'farm_input', 'Organic Fertilizers', '25 kg Bag', 'Rich red-worm vermicompost and biochar soil builder for living soils.', 1800, false, { rate_per_acre: 8 }),
  makeProduct('i-fol', 'KSH-INP-FOL-1L', 'organic-foliar-spray', 'Botanical Mineral Foliar Spray', 'farm_input', 'Foliar Sprays', '1 Litre', 'Liquid bio-stimulant formulated to boost leaf Brix and plant immunity.', 950, false, { rate_per_acre: 2 }),
  makeProduct('i-bio', 'KSH-INP-BIO-1L', 'neem-biopesticide', 'Cold-Pressed Neem Biopesticide', 'farm_input', 'Biopesticides', '1 Litre', 'Natural azadirachtin botanical crop protectant safe for pollinators.', 1100, false, { rate_per_acre: 1.5 }),
  makeProduct('s-hib', 'KSH-SDL-HIB', 'hibiscus-seedlings', 'Certified Hibiscus (Roselle) Seedlings', 'seedling', 'Botanical Seedlings', 'Per Seedling', 'Hardened nursery seedlings ready for field transplanting.', 25, false, { seedlings_per_acre: 4000 }),
  makeProduct('s-mor', 'KSH-SDL-MOR', 'moringa-seedlings', 'Moringa oleifera Seedlings', 'seedling', 'Tree Seedlings', 'Per Seedling', 'Fast-growing multi-purpose Moringa seedlings from KISAHOMI nurseries.', 50, false, { seedlings_per_acre: 1000 }),
  makeProduct('s-coc', 'KSH-SDL-COC', 'cocoa-seedlings', 'Grafted Cocoa Seedlings', 'seedling', 'High-Value Tree Seedlings', 'Per Seedling', 'Disease-tolerant cocoa seedlings suited for humid Nyanza agroforestry.', 200, false, { seedlings_per_acre: 450 }),
  makeProduct('s-van', 'KSH-SDL-VAN', 'vanilla-vines', 'Vanilla planifolia Rooted Cuttings', 'seedling', 'High-Value Spices', 'Per Cutting', 'Vigorous shaded agroforestry vanilla vines.', 350, false, { seedlings_per_acre: 600 }),
  makeProduct('s-paw', 'KSH-SDL-PAW', 'pawpaw-seedlings', 'Hybrid Red Lady Pawpaw Seedlings', 'seedling', 'Fruit Seedlings', 'Per Seedling', 'Early-fruiting sweet papaya seedlings.', 80, false, { seedlings_per_acre: 800 }),
];

export const FALLBACK_ACADEMY_RESOURCES: AcademyResource[] = [
  {
    slug: 'icraf-kenya-agroforestry-manual',
    resource_type: 'book',
    topic: 'Regenerative Agroforestry',
    title: 'Agroforestry Extension Manual for Kenya',
    author_org: 'ICRAF / World Agroforestry',
    summary: 'Comprehensive Kenyan field manual covering indigenous trees, soil improvement, improved fallows, live fences, and on-farm nurseries.',
    external_url: 'https://apps.worldagroforestry.org/Units/Library/Books/PDFs/06_Agroforestry_extension_manual_for_kenya.pdf',
  },
  {
    slug: 'icraf-kenya-local-names',
    resource_type: 'book',
    topic: 'Indigenous Crops',
    title: 'Useful Trees and Shrubs for Kenya: Local Names',
    author_org: 'World Agroforestry (ICRAF)',
    summary: 'Ethnobotanical directory cross-referencing Kenyan vernacular names with scientific taxonomy.',
    external_url: 'https://apps.worldagroforestry.org/usefultrees/localnames/Kenya_local_names.pdf',
  },
  {
    slug: 'syntropic-farming-guide-gotsch',
    resource_type: 'book',
    topic: 'Syntropic Farming',
    title: 'Syntropic Farming Guide (Ernst Gotsch Method)',
    author_org: 'Bosque de Niebla / Syntropic Community',
    summary: 'Field manual on natural succession, strategic pruning, and building abundant food forests without synthetic inputs.',
    external_url: 'https://bosquedeniebla.com.mx/wp-content/uploads/2019/09/Syntropic-Farming-guide-1.pdf',
  },
  {
    slug: 'fao-organic-agriculture-manual',
    resource_type: 'book',
    topic: 'Organic Farming',
    title: 'Training Manual for Organic Agriculture (Smallholder Practices)',
    author_org: 'FAO TECA / IFOAM / FiBL',
    summary: 'Step-by-step smallholder handbook covering organic conversion, mulching, water conservation, composting, crop rotation, and natural pest control.',
    external_url: 'https://www.fao.org/fileadmin/templates/nr/sustainability_pathways/docs/Compilation_techniques_organic_agriculture_rev.pdf',
  },
  {
    slug: 'fao-organic-soil-water-factsheets',
    resource_type: 'book',
    topic: 'Soil & Water Health',
    title: 'Organic Agriculture, Soil Fertility & Water Conservation Fact Sheets',
    author_org: 'UN FAO Working Group on Organic Agriculture',
    summary: 'Practical reference sheets on building soil microbial biomass, retaining soil moisture, and restoring degraded smallholder farmland.',
    external_url: 'https://www.fao.org/4/y4587e/y4587e.pdf',
  },
  {
    slug: 'fao-africa-agroecology-2024',
    resource_type: 'research_paper',
    topic: 'Regenerative Agriculture',
    title: 'The Role of Agroecology and Regenerative Agriculture in Africa',
    author_org: 'FAO Agroecology Knowledge Hub',
    summary: 'Synthesis from the Nairobi Africa Fertilizer & Soil Health Summit on biofertilizers and smallholder ecological intensification.',
    external_url: 'https://www.fao.org/agroecology/new-knowledge-module/publications/detail/the-role-of-agroecology-and-regenerative-agriculture-in-farming-and-food-systems-in-africa/en',
  },
  {
    slug: 'fao-120-studies-soil-health',
    resource_type: 'research_paper',
    topic: 'Soil & Brix Science',
    title: 'Potential Regenerative Agricultural Practices to Rebuild Soil Health',
    author_org: 'FAO Agroecology Knowledge Hub',
    summary: 'Review of 120 empirical studies evaluating biochar, organic amendments, agroforestry, and crop-livestock integration.',
    external_url: 'https://www.fao.org/agroecology/new-knowledge-module/germinate/detail/potential-regenerative-agricultural-practices-for-different-ecosystems-to-rebuild-soil-health-and-ensure-food-security--a-comprehensive-review/en',
  },
  {
    slug: 'syntropic-farming-kenya-video',
    resource_type: 'video',
    topic: 'Syntropic Farming',
    title: 'Focus on Syntropic Farming in Kenya (Kilimo na Biashara)',
    author_org: 'K24 TV Kenya',
    summary: 'Kenyan field feature explaining multi-strata syntropic agroforestry, natural plant succession, and building resilient tropical food forests.',
    external_url: 'https://www.youtube.com/watch?v=tKTCNuK2JA0',
  },
  {
    slug: 'kenya-agroecology-living-landscapes',
    resource_type: 'video',
    topic: 'Agroecology',
    title: "Kenya's Agroecological Living Landscapes — Food System Transformation",
    author_org: 'CGIAR / CIFOR-ICRAF / PELUM Kenya',
    summary: "Inside Kenya's collaborative agroecology hubs uniting farmers, researchers, and local institutions for climate-resilient farming.",
    external_url: 'https://www.youtube.com/watch?v=dQSgGz4-69w',
  },
  {
    slug: 'fao-soil-organic-carbon-video',
    resource_type: 'video',
    topic: 'Soil Health',
    title: 'Soil Organic Carbon — The Treasure Beneath Our Feet',
    author_org: 'UN Food & Agriculture Organization (FAO)',
    summary: 'Clear visual explainer on how soil organic carbon drives moisture retention, crop nutrition, and long-term farm productivity.',
    external_url: 'https://www.youtube.com/watch?v=Ymy0IO7nizw',
  },
  {
    slug: 'moringa-farming-kenya-smart-farm',
    resource_type: 'video',
    topic: 'Moringa',
    title: 'Smart Farm: Moringa Cultivation, Greening & Farmer Training in Kenya',
    author_org: 'Citizen TV Kenya',
    summary: 'How Kenyan farmers are transforming dryland plots into high-value Moringa oleifera enterprises for nutrition and agribusiness.',
    external_url: 'https://www.youtube.com/watch?v=A5a_waT4u-o',
  },
  {
    slug: 'moringa-value-addition-kenya',
    resource_type: 'video',
    topic: 'Moringa Value Addition',
    title: 'Moringa Farming — The Miracle Tree & Value Addition in Kenya',
    author_org: 'Farmers TV Kenya',
    summary: 'Practical Kenyan agribusiness walkthrough on Moringa tree management, leaf harvesting, drying, and value-added oil & powder processing.',
    external_url: 'https://www.youtube.com/watch?v=Qw9365EkPQk',
  },
  {
    slug: 'roselle-hibiscus-processing-guide',
    resource_type: 'video',
    topic: 'Hibiscus (Roselle)',
    title: 'How to Fully Process Roselle Hibiscus (Harvesting, Drying & Storage)',
    author_org: 'The Homestead Nurse',
    summary: 'Step-by-step post-harvest tutorial for picking, deseeded calyx prep, clean dehydration, and storing export-grade Roselle Hibiscus.',
    external_url: 'https://www.youtube.com/watch?v=zKUzH4MmYO0',
  },
  {
    slug: 'indigenous-vegetables-kenya-guide',
    resource_type: 'video',
    topic: 'Indigenous Vegetables',
    title: '7 Kenyan Indigenous Vegetables Ranked: Managu, Saget, Mitoo & Kunde',
    author_org: 'AgriProfit Kenya',
    summary: "Practical profitability breakdown of Kenya's top traditional leafy greens—comparing harvest cycles, labour, and market demand.",
    external_url: 'https://www.youtube.com/watch?v=9r5qoFpBJFg',
  },
  {
    slug: 'organic-fertilizer-compost-east-africa',
    resource_type: 'video',
    topic: 'Composting & Bio-Inputs',
    title: 'How to Make Organic Fertilizers Step-by-Step (East Africa Guide)',
    author_org: 'Sawa World',
    summary: 'Hands-on smallholder training showing how to turn local farm residues into nutrient-rich organic fertilizer without synthetic chemicals.',
    external_url: 'https://www.youtube.com/watch?v=4WyOm_8N9sY',
  },
  {
    slug: 'drip-irrigation-kenya-installation',
    resource_type: 'video',
    topic: 'Water & Irrigation',
    title: 'Drip Irrigation System Installation on a Kenyan Farm',
    author_org: 'Aqua-Hub Kenya',
    summary: 'Field demonstration of layout, mainline fitting, and drip-line installation for water-efficient vegetable and fruit tree production in Kenya.',
    external_url: 'https://www.youtube.com/watch?v=mNysytnVROM',
  },
];

export const FALLBACK_TRACE_BATCH: TracePassport = {
  batch_code: 'KSH-2026-HIB-001',
  product_name: 'Sun-Dried Organic Hibiscus (Roselle) Calyces',
  county_name: 'Siaya',
  outgrower_group_label: 'Siaya Gem & Bondo Regenerative Outgrower Cluster',
  harvested_from: '2026-11-10',
  harvested_to: '2026-11-24',
  soil_test_readings: {
    ph: 6.4,
    nitrogen_ppm: 48,
    phosphorus_ppm: 34,
    potassium_ppm: 215,
    ec_ms_cm: 0.41,
    moisture_pct: 29,
    organic_matter_pct: 4.2,
    tested_at: '2026-11-18',
  },
  avg_leaf_brix: 14.2,
  brix_verified: true,
  regenerative_practices: [
    'Syntropic Intercropping',
    'Zero Synthetic Pesticides',
    'Vermicompost & Biochar Amendment',
    'Pollinator Strip Borders',
  ],
  eudr_geojson_url: null,
};
