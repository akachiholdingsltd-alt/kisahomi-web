export interface KisahomiCodeSpec {
  code: string;
  category:
    | 'crop'
    | 'seedling'
    | 'processed'
    | 'bio_input'
    | 'circular'
    | 'aggregation_hub'
    | 'transport'
    | 'outgrower';
  name: string;
  defaultUnit: string;
  meaning: string;
}

export const KISAHOMI_CODE_PREFIX_GUIDE = [
  {
    prefix: 'KSH-CRP-*',
    label: 'Raw Crops & Harvests',
    example: 'KSH-CRP-HIB',
    explanation: 'KSH = KISAHOMI, CRP = Raw Crop grown/aggregated, 3-letter crop code (e.g. HIB = Hibiscus, MOR = Moringa).',
  },
  {
    prefix: 'KSH-SDL-*',
    label: 'Nursery Seedlings',
    example: 'KSH-SDL-HIB',
    explanation: 'KSH = KISAHOMI, SDL = Nursery Seedling batch produced for outgrowers or storefront sales.',
  },
  {
    prefix: 'KSH-PRD-*',
    label: 'Value-Added Finished Products',
    example: 'KSH-PRD-MOR-PWD',
    explanation: 'KSH = KISAHOMI, PRD = Processed Product (PWD = Powder, OIL = Distilled/Pressed Oil, DRY = Dried Calyces/Herb, HNY = Honey).',
  },
  {
    prefix: 'KSH-INP-*',
    label: 'Regenerative Bio-Inputs',
    example: 'KSH-INP-VRM',
    explanation: 'KSH = KISAHOMI, INP = Organic Farm Input (VRM = Vermicompost, VMT = Vermitea, BCH = Biochar, NEM = Neem Oil).',
  },
  {
    prefix: 'KSH-CIR-*',
    label: 'Circular Farming & Livestock Units',
    example: 'KSH-CIR-PLT-001',
    explanation:
      'Replaces generic KSH-CIR-181 (which stood for KISAHOMI Circular Unit #181). Standardized sub-codes: PLT = Pure Kienyeji Poultry/Hatchery, API = Apiary, VRM = Vermiculture, BSF = Black Soldier Fly, RBT = Rabbitry, GOT = Dairy/Goats.',
  },
  {
    prefix: 'KSH-AGG-*',
    label: 'County Aggregation Centres',
    example: 'KSH-AGG-SYA',
    explanation: 'KSH = KISAHOMI, AGG = Aggregation Hub, County Code (SYA = KISAHOMI HQ & Siaya, MGR = Migori/Uriri, KSM = Kisumu, HMB = Homa Bay).',
  },
  {
    prefix: 'KSH-TRN-*',
    label: 'GPS Transport Dispatches',
    example: 'KSH-TRN-2026-101',
    explanation: 'KSH = KISAHOMI, TRN = Internal Transport Ticket tracking Farm -> County Hub -> HQ -> Nairobi/Client.',
  },
  {
    prefix: 'KSH-OG-*',
    label: 'Registered Outgrower Farmers',
    example: 'KSH-OG-KENTICE',
    explanation: 'KSH = KISAHOMI, OG = Outgrower Member Farmer account linked to soil reports, documents, and payouts.',
  },
];

export const KISAHOMI_ITEM_CODES: KisahomiCodeSpec[] = [
  // Raw Crops Grown / Aggregated
  { code: 'KSH-CRP-HIB', category: 'crop', name: 'Roselle Hibiscus (Fresh/Raw Calyces)', defaultUnit: 'kg', meaning: 'KISAHOMI Crop — Roselle Hibiscus' },
  { code: 'KSH-CRP-MOR', category: 'crop', name: 'Moringa oleifera (Fresh Leaf)', defaultUnit: 'kg', meaning: 'KISAHOMI Crop — Moringa' },
  { code: 'KSH-CRP-LEM', category: 'crop', name: 'Lemongrass (Cymbopogon citratus)', defaultUnit: 'kg', meaning: 'KISAHOMI Crop — Lemongrass' },
  { code: 'KSH-CRP-SRG', category: 'crop', name: 'Sorghum (Bel / Indigenous Variety)', defaultUnit: 'kg', meaning: 'KISAHOMI Crop — Sorghum' },
  { code: 'KSH-CRP-AIV', category: 'crop', name: 'African Indigenous Vegetables (Osuga, Mitoo, Dek, Apoth, Kunde)', defaultUnit: 'kg', meaning: 'KISAHOMI Crop — AIVs' },
  { code: 'KSH-CRP-PAW', category: 'crop', name: 'Red Calina Pawpaw (Papaya)', defaultUnit: 'kg', meaning: 'KISAHOMI Crop — Pawpaw' },
  { code: 'KSH-CRP-CAS', category: 'crop', name: 'Cassava (Fresh Roots)', defaultUnit: 'kg', meaning: 'KISAHOMI Crop — Cassava' },
  { code: 'KSH-CRP-NEM', category: 'crop', name: 'Neem (Mwarobaini Seeds & Leaves)', defaultUnit: 'kg', meaning: 'KISAHOMI Crop — Neem' },
  { code: 'KSH-CRP-ALO', category: 'crop', name: 'Aloe Vera (Fresh Leaves)', defaultUnit: 'kg', meaning: 'KISAHOMI Crop — Aloe Vera' },
  { code: 'KSH-CRP-GNG', category: 'crop', name: 'Organic Ginger & Turmeric Rhizomes', defaultUnit: 'kg', meaning: 'KISAHOMI Crop — Ginger/Turmeric' },
  { code: 'KSH-CRP-AVO', category: 'crop', name: 'Hass Avocado', defaultUnit: 'kg', meaning: 'KISAHOMI Crop — Hass Avocado' },
  { code: 'KSH-CRP-BNV', category: 'crop', name: 'Sweet Bananas & Plantains', defaultUnit: 'kg', meaning: 'KISAHOMI Crop — Bananas' },

  // Nursery Seedlings
  { code: 'KSH-SDL-HIB', category: 'seedling', name: 'Roselle Hibiscus Seedlings', defaultUnit: 'seedlings', meaning: 'KISAHOMI Seedling — Hibiscus' },
  { code: 'KSH-SDL-MOR', category: 'seedling', name: 'Moringa oleifera Seedlings', defaultUnit: 'seedlings', meaning: 'KISAHOMI Seedling — Moringa' },
  { code: 'KSH-SDL-PAW', category: 'seedling', name: 'Red Calina Pawpaw Seedlings', defaultUnit: 'seedlings', meaning: 'KISAHOMI Seedling — Pawpaw' },
  { code: 'KSH-SDL-AVO', category: 'seedling', name: 'Grafted Hass Avocado Seedlings', defaultUnit: 'seedlings', meaning: 'KISAHOMI Seedling — Hass Avocado' },
  { code: 'KSH-SDL-NEM', category: 'seedling', name: 'Neem Tree Seedlings', defaultUnit: 'seedlings', meaning: 'KISAHOMI Seedling — Neem' },
  { code: 'KSH-SDL-LEM', category: 'seedling', name: 'Lemongrass Splits / Seedlings', defaultUnit: 'seedlings', meaning: 'KISAHOMI Seedling — Lemongrass' },

  // Value-Added Processed Products (Multi-Unit: ml, L, g, kg, jars)
  { code: 'KSH-PRD-HIB-DRY', category: 'processed', name: 'Sun-Dried Roselle Hibiscus Calyces', defaultUnit: 'kg', meaning: 'Processed — Dried Hibiscus (g / kg)' },
  { code: 'KSH-PRD-HIB-PWD', category: 'processed', name: 'Milled Hibiscus Flower Powder', defaultUnit: 'g', meaning: 'Processed — Hibiscus Powder (g / kg)' },
  { code: 'KSH-PRD-MOR-PWD', category: 'processed', name: 'Shade-Dried Moringa Leaf Powder', defaultUnit: 'g', meaning: 'Processed — Moringa Powder (g / kg)' },
  { code: 'KSH-PRD-MOR-OIL', category: 'processed', name: 'Cold-Pressed Moringa Seed Oil', defaultUnit: 'ml', meaning: 'Processed — Moringa Oil (ml / L)' },
  { code: 'KSH-PRD-LEM-OIL', category: 'processed', name: 'Steam-Distilled Lemongrass Essential Oil', defaultUnit: 'ml', meaning: 'Processed — Lemongrass Oil (ml / L)' },
  { code: 'KSH-PRD-LEM-DRY', category: 'processed', name: 'Cut & Sifted Dried Lemongrass Tea', defaultUnit: 'g', meaning: 'Processed — Dried Lemongrass (g / kg)' },
  { code: 'KSH-PRD-NEM-OIL', category: 'processed', name: 'Cold-Pressed Neem Botanical Oil', defaultUnit: 'L', meaning: 'Processed — Neem Oil (ml / L)' },
  { code: 'KSH-PRD-AIV-DRY', category: 'processed', name: 'Solar-Dried Indigenous Vegetables', defaultUnit: 'g', meaning: 'Processed — Dried AIVs (g / kg)' },
  { code: 'KSH-PRD-HNY-RAW', category: 'processed', name: 'Raw Polyfloral Lake Basin Honey', defaultUnit: 'jars', meaning: 'Processed — Raw Honey (jars / kg)' },
  { code: 'KSH-PRD-SRG-FLR', category: 'processed', name: 'Stone-Milled Indigenous Sorghum Flour', defaultUnit: 'kg', meaning: 'Processed — Sorghum Flour (g / kg)' },

  // Regenerative Bio-Inputs
  { code: 'KSH-INP-VRM', category: 'bio_input', name: 'Screened Red-Worm Vermicompost', defaultUnit: 'kg', meaning: 'Bio-Input — Solid Vermicompost' },
  { code: 'KSH-INP-VMT', category: 'bio_input', name: 'Liquid Vermitea Bio-Fertilizer', defaultUnit: 'L', meaning: 'Bio-Input — Liquid Vermitea' },
  { code: 'KSH-INP-BCH', category: 'bio_input', name: 'Activated Agricultural Biochar', defaultUnit: 'kg', meaning: 'Bio-Input — Biochar' },
  { code: 'KSH-INP-BSF', category: 'bio_input', name: 'BSF Frass Organic Soil Conditioner', defaultUnit: 'kg', meaning: 'Bio-Input — BSF Frass' },

  // Circular Farming & Livestock Units
  { code: 'KSH-CIR-PLT', category: 'circular', name: 'Pure Kienyeji Poultry & Hatchery Unit', defaultUnit: 'birds', meaning: 'Circular Unit — Poultry (Hens, Cocks, Eggs, Chicks)' },
  { code: 'KSH-CIR-API', category: 'circular', name: 'Apiary & Pollinator Hives Unit', defaultUnit: 'hives', meaning: 'Circular Unit — Langstroth / KTBH Hives' },
  { code: 'KSH-CIR-VRM', category: 'circular', name: 'Red-Worm Vermiculture Beds', defaultUnit: 'kg', meaning: 'Circular Unit — Vermicompost & Vermitea' },
  { code: 'KSH-CIR-BSF', category: 'circular', name: 'Black Soldier Fly (BSF) Bioconversion Unit', defaultUnit: 'kg', meaning: 'Circular Unit — BSF Larvae & Frass' },
  { code: 'KSH-CIR-RBT', category: 'circular', name: 'Rabbitry & Liquid Manure Unit', defaultUnit: 'rabbits', meaning: 'Circular Unit — Rabbits & Urine Bio-Fertilizer' },
  { code: 'KSH-CIR-GOT', category: 'circular', name: 'Dairy Goats / Zero-Grazing Livestock Unit', defaultUnit: 'head', meaning: 'Circular Unit — Small Ruminants & Manure' },
];

export const VALUE_ADDITION_UNITS = [
  { value: 'ml', label: 'Millilitres (ml) — Distilled / Pressed Oils & Extracts' },
  { value: 'L', label: 'Litres (L) — Bulk Oils, Vermitea & Liquid Inputs' },
  { value: 'g', label: 'Grams (g) — Milled Powders, Dried Flowers & Spices' },
  { value: 'kg', label: 'Kilograms (kg) — Bulk Powders, Dried Calyces, Flours & Compost' },
  { value: 'jars', label: 'Jars — Packaged Raw Honey & Botanical Infusions' },
  { value: 'bottles', label: 'Bottles — Bottled Oils, Syrups & Extracts' },
  { value: 'packs', label: 'Packs — Retail Pouches & Tea Bags' },
  { value: 'trays', label: 'Trays — Pure Kienyeji Eggs' },
  { value: 'pieces', label: 'Pieces / Seedlings — Nursery & Countable Units' },
];
