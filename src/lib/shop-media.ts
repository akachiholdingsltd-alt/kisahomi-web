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
    "credit": "KISAHOMI Organic Botanicals"
  },
  "KSH-PRD-MOR-500": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Moringa_leaves_powder.jpg/960px-Moringa_leaves_powder.jpg",
    "credit": "KISAHOMI Organic Superfoods"
  },
  "KSH-PRD-LEM-250": {
    "url": "/shop/aromatic-dried-lemongrass.webp",
    "credit": "KISAHOMI Organic Botanicals"
  },
  "KSH-PRD-FLR-BAN": {
    "url": "/shop/regenerative-green-banana-flour.webp",
    "credit": "KISAHOMI Organic Harvest"
  },
  "KSH-PRD-FLR-CAS": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/5/59/Cassava_flour_-_making_dough_in_mortar.jpg",
    "credit": "KISAHOMI Organic Harvest"
  },
  "KSH-PRD-FLR-SWP": {
    "url": "/shop/organic-sweet-potatoes.webp",
    "credit": "KISAHOMI Organic Harvest"
  },
  "KSH-PRD-SWP": {
    "url": "/shop/organic-sweet-potatoes.webp",
    "credit": "KISAHOMI Organic Harvest"
  },
  "KSH-PRD-HON-500": {
    "url": "/shop/raw-apiary-wildflower-honey.webp",
    "credit": "KISAHOMI Regenerative Apiary"
  },
  "KSH-PRD-IVG-BNDL": {
    "url": "/shop/fresh-indigenous-vegetables.webp",
    "credit": "KISAHOMI Organic Greens"
  },
  "KSH-INP-FERT-25": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/61/Sifted_vermicompost_vermicast.png/960px-Sifted_vermicompost_vermicast.png",
    "credit": "KISAHOMI Organic Bio-Inputs"
  },
  "KSH-INP-FOL-1L": {
    "url": "/shop/botanical-mineral-foliar-spray.webp",
    "credit": "KISAHOMI Organic Bio-Inputs"
  },
  "KSH-INP-BIO-1L": {
    "url": "/shop/cold-pressed-neem-biopesticide.webp",
    "credit": "KISAHOMI Organic Bio-Inputs"
  },
  "KSH-SDL-HIB": {
    "url": "/seedlings/hibiscus.webp",
    "credit": "KISAHOMI Organic Nursery"
  },
  "KSH-SDL-MOR": {
    "url": "/seedlings/moringa.webp",
    "credit": "KISAHOMI Organic Nursery"
  },
  "KSH-SDL-COC": {
    "url": "/seedlings/cocoa.webp",
    "credit": "KISAHOMI Organic Nursery"
  },
  "KSH-SDL-VAN": {
    "url": "/seedlings/vanilla.webp",
    "credit": "KISAHOMI Organic Nursery"
  },
  "KSH-SDL-PAW": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6b/Red_papaya_seedlings%2C_Australia.jpg/960px-Red_papaya_seedlings%2C_Australia.jpg",
    "credit": "KISAHOMI Organic Nursery"
  },
  "KSH-SDL-LEM": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7e/Gardenology.org-IMG_2892_rbgs11jan.jpg/500px-Gardenology.org-IMG_2892_rbgs11jan.jpg",
    "credit": "KISAHOMI Organic Nursery"
  },
  "KSH-SDL-PEP": {
    "url": "/seedlings/black-pepper.webp",
    "credit": "KISAHOMI Organic Nursery"
  },
  "KSH-SDL-GRP-TBL": {
    "url": "/seedlings/grape.webp",
    "credit": "KISAHOMI Organic Nursery"
  },
  "KSH-SDL-GRP-WNE": {
    "url": "/seedlings/grape.webp",
    "credit": "KISAHOMI Organic Nursery"
  },
  "KSH-SDL-KND": {
    "url": "/seedlings/kunde.webp",
    "credit": "KISAHOMI Organic Nursery"
  },
  "KSH-SDL-APT": {
    "url": "/seedlings/mrenda.webp",
    "credit": "KISAHOMI Organic Nursery"
  },
  "KSH-SDL-MRD": {
    "url": "/seedlings/mrenda.webp",
    "credit": "KISAHOMI Organic Nursery"
  },
  "KSH-SDL-OSG": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5f/Solanum_scabrum_Psianka_2018-09-02_01.jpg/500px-Solanum_scabrum_Psianka_2018-09-02_01.jpg",
    "credit": "KISAHOMI Organic Nursery"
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
