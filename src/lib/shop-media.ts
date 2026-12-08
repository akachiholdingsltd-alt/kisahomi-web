export interface MediaAsset {
  url: string;
  credit: string;
}

export type ProductMedia = MediaAsset;

export function proxiedImage(url?: string | null): string {
  if (!url) return '/brand/kisahomi-logo.webp';
  if (url.startsWith('/')) return url;
  return `/api/v1/media/proxy?url=${encodeURIComponent(url)}`;
}

export const SHOP_PRODUCT_MEDIA: Record<string, MediaAsset> = {
  "KSH-PRD-HIB-500": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/44/Hibiscus_sabdariffa_dried.jpg/960px-Hibiscus_sabdariffa_dried.jpg",
    "credit": "Wikimedia Commons (Hibiscus sabdariffa dried.jpg)"
  },
  "KSH-PRD-MOR-500": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Moringa_leaves_powder.jpg/960px-Moringa_leaves_powder.jpg",
    "credit": "Wikimedia Commons (Moringa leaves powder.jpg)"
  },
  "KSH-PRD-LEM-250": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d3/Lemongrass_ginger_tea.jpg/960px-Lemongrass_ginger_tea.jpg",
    "credit": "Wikimedia Commons (Lemongrass ginger tea.jpg)"
  },
  "KSH-PRD-FLR-BAN": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Green_Bananas_on_the_move.jpg/960px-Green_Bananas_on_the_move.jpg",
    "credit": "Wikimedia Commons (Green Bananas on the move.jpg)"
  },
  "KSH-PRD-FLR-CAS": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/5/59/Cassava_flour_-_making_dough_in_mortar.jpg",
    "credit": "Wikimedia Commons (Cassava flour - making dough in mortar.jpg)"
  },
  "KSH-PRD-FLR-SWP": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/38/Ipomoea_batatas_-_Tubers.jpg/960px-Ipomoea_batatas_-_Tubers.jpg",
    "credit": "Wikimedia Commons (Ipomoea batatas - Tubers.jpg)"
  },
  "KSH-PRD-HON-500": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/24/Three_French_monofloral_honey_jars.jpg/960px-Three_French_monofloral_honey_jars.jpg",
    "credit": "Wikimedia Commons (Three French monofloral honey jars.jpg)"
  },
  "KSH-PRD-IVG-BNDL": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/45/Proud_beneficiary_showing_us_his_leafy_green_vegetables_%287608725064%29.jpg/960px-Proud_beneficiary_showing_us_his_leafy_green_vegetables_%287608725064%29.jpg",
    "credit": "Wikimedia Commons (Proud beneficiary showing us his leafy green veg)"
  },
  "KSH-INP-FERT-25": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/61/Sifted_vermicompost_vermicast.png/960px-Sifted_vermicompost_vermicast.png",
    "credit": "Wikimedia Commons (Sifted vermicompost vermicast.png)"
  },
  "KSH-INP-FOL-1L": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e0/Farm_and_garden_annual_%2816172344714%29.jpg/960px-Farm_and_garden_annual_%2816172344714%29.jpg",
    "credit": "Wikimedia Commons (Farm and garden annual (16172344714).jpg)"
  },
  "KSH-INP-BIO-1L": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/Leaves_Azadirachta_indica_Heritage_tree_Philippines.jpg/960px-Leaves_Azadirachta_indica_Heritage_tree_Philippines.jpg",
    "credit": "Wikimedia Commons (Leaves Azadirachta indica Heritage tree Philippi)"
  },
  "KSH-SDL-HIB": {
    "url": "/seedlings/hibiscus.webp",
    "credit": "Akachi Nursery Stock"
  },
  "KSH-SDL-MOR": {
    "url": "/seedlings/moringa.webp",
    "credit": "Akachi Nursery Stock"
  },
  "KSH-SDL-COC": {
    "url": "/seedlings/cocoa.webp",
    "credit": "Akachi Nursery Stock"
  },
  "KSH-SDL-VAN": {
    "url": "/seedlings/vanilla.webp",
    "credit": "Akachi Nursery Stock"
  },
  "KSH-SDL-PAW": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6b/Red_papaya_seedlings%2C_Australia.jpg/960px-Red_papaya_seedlings%2C_Australia.jpg",
    "credit": "Wikimedia Commons (Red papaya seedlings, Australia.jpg)"
  },
  "KSH-SDL-LEM": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7e/Gardenology.org-IMG_2892_rbgs11jan.jpg/500px-Gardenology.org-IMG_2892_rbgs11jan.jpg",
    "credit": "Wikimedia Commons (Cymbopogon)"
  },
  "KSH-SDL-PEP": {
    "url": "/seedlings/black-pepper.webp",
    "credit": "Akachi Nursery Stock"
  },
  "KSH-SDL-GRP-TBL": {
    "url": "/seedlings/grape.webp",
    "credit": "Akachi Nursery Stock"
  },
  "KSH-SDL-GRP-WNE": {
    "url": "/seedlings/grape.webp",
    "credit": "Akachi Nursery Stock"
  },
  "KSH-SDL-KND": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Lobia.jpg/500px-Lobia.jpg",
    "credit": "Wikimedia Commons (Vigna unguiculata / Kunde)"
  },
  "KSH-SDL-APT": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a0/Corchorus_olitorius_%282%29.JPG/500px-Corchorus_olitorius_%282%29.JPG",
    "credit": "Wikimedia Commons (Corchorus olitorius / Apoth)"
  },
  "KSH-SDL-MRD": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/62/Corchorus_acutangulus_Blanco1.141.png/500px-Corchorus_acutangulus_Blanco1.141.png",
    "credit": "Wikimedia Commons (Corchorus / Mrenda)"
  },
  "KSH-SDL-OSG": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5f/Solanum_scabrum_Psianka_2018-09-02_01.jpg/500px-Solanum_scabrum_Psianka_2018-09-02_01.jpg",
    "credit": "Wikimedia Commons (Solanum scabrum / Osuga)"
  }
};

export const SERVICE_MEDIA: Record<string, MediaAsset> = {
  "soil_test": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Titration_soil_analysis.jpg/960px-Titration_soil_analysis.jpg",
    "credit": "Wikimedia Commons (Titration soil analysis.jpg)"
  },
  "surveying": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/d/d3/Us_land_survey_officer.jpg",
    "credit": "Wikimedia Commons (Us land survey officer.jpg)"
  },
  "farm_design": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/b/bf/The_Pines_Garden%2C_St_Margaret%27s_at_Cliffe_-_geograph.org.uk_-_1520841.jpg",
    "credit": "Wikimedia Commons (The Pines Garden, St Margaret's at Cliffe - geog)"
  },
  "training_permaculture": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/96/Training_women_farmers_on_climate_smart_innovations_in_Nyando%2C_Kenya_%289417196732%29.jpg/960px-Training_women_farmers_on_climate_smart_innovations_in_Nyando%2C_Kenya_%289417196732%29.jpg",
    "credit": "Wikimedia Commons (Training women farmers on climate smart innovati)"
  },
  "training_syntropic_regenerative": {
    "url": "/services/syntropic-agroforestry.webp",
    "credit": "KISAHOMI Agronomy"
  },
  "crop_advisory": {
    "url": "/services/crop-advisory.webp",
    "credit": "KISAHOMI Agronomy"
  },
  "mechanised_land_prep": {
    "url": "/services/mechanised-land-prep.webp",
    "credit": "KISAHOMI Mechanisation"
  },
  "circular_apiary": {
    "url": "/services/circular-apiary.webp",
    "credit": "KISAHOMI Circular Systems"
  },
  "farm_management": {
    "url": "/services/farm-management.webp",
    "credit": "KISAHOMI Farm Operations"
  },
  "buzzing_safari_school": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/29/DeWitt_Clinton_Park_School_Garden.jpg/960px-DeWitt_Clinton_Park_School_Garden.jpg",
    "credit": "Wikimedia Commons (DeWitt Clinton Park School Garden.jpg)"
  }
};

export const ACADEMY_MEDIA: Record<string, MediaAsset> = {
  "icraf-kenya-agroforestry-manual": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/03/Rachel_the_tireless_tree_planter%2C_Kenya_photo_2.jpg/960px-Rachel_the_tireless_tree_planter%2C_Kenya_photo_2.jpg",
    "credit": "Wikimedia Commons (Rachel the tireless tree planter, Kenya photo 2.)"
  },
  "icraf-kenya-local-names": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Acacia_%28Vachellia_tortilis%29%2C_parque_nacional_de_Amboseli%2C_Kenia%2C_2024-05-22%2C_DD_98.jpg/960px-Acacia_%28Vachellia_tortilis%29%2C_parque_nacional_de_Amboseli%2C_Kenia%2C_2024-05-22%2C_DD_98.jpg",
    "credit": "Wikimedia Commons (Acacia (Vachellia tortilis), parque nacional de )"
  },
  "syntropic-farming-guide-gotsch": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6b/KaffrineAgroforestry.jpg/960px-KaffrineAgroforestry.jpg",
    "credit": "Wikimedia Commons (KaffrineAgroforestry.jpg)"
  },
  "fao-africa-agroecology-2024": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/02/Women_smallholder_farmers_in_Kenya.jpg/960px-Women_smallholder_farmers_in_Kenya.jpg",
    "credit": "Wikimedia Commons (Women smallholder farmers in Kenya.jpg)"
  },
  "fao-120-studies-soil-health": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c9/Biochar_applied_to_crop_fields.png/960px-Biochar_applied_to_crop_fields.png",
    "credit": "Wikimedia Commons (Biochar applied to crop fields.png)"
  },
  "life-in-syntropy-youtube": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d0/Agroforesterie_%28ma%C3%AFs_et_ch%C3%A2taigner%29%282%29.jpg/960px-Agroforesterie_%28ma%C3%AFs_et_ch%C3%A2taigner%29%282%29.jpg",
    "credit": "Wikimedia Commons (Agroforesterie (ma\u00efs et ch\u00e2taigner)(2).jpg)"
  },
  "life-in-syntropy-film": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/0/04/Reforestation_style.jpg",
    "credit": "Wikimedia Commons (Reforestation style.jpg)"
  }
};
