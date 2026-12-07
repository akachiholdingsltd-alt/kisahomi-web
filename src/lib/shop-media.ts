export interface ProductMedia {
  url: string;
  credit: string;
}

export function proxiedImage(url?: string | null): string {
  if (!url) return '/brand/kisahomi-logo.webp';
  return `/api/v1/media/proxy?url=${encodeURIComponent(url)}`;
}

export const SHOP_PRODUCT_MEDIA: Record<string, ProductMedia> = {
  'KSH-PRD-HIB-500': {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Hibiscus_tea.jpg/500px-Hibiscus_tea.jpg',
    credit: 'Wikimedia Commons (Hibiscus sabdariffa)',
  },
  'KSH-PRD-MOR-500': {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Moringa_leaves_powder.jpg/500px-Moringa_leaves_powder.jpg',
    credit: 'Wikimedia Commons (Moringa Leaf Powder)',
  },
  'KSH-PRD-LEM-250': {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7e/Gardenology.org-IMG_2892_rbgs11jan.jpg/500px-Gardenology.org-IMG_2892_rbgs11jan.jpg',
    credit: 'Wikimedia Commons (Cymbopogon citratus)',
  },
  'KSH-PRD-FLR-BAN': {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/28/%E0%B4%B5%E0%B4%BE%E0%B4%B4%E0%B4%95%E0%B5%8D%E0%B4%95%E0%B5%81%E0%B4%B2.jpg/500px-%E0%B4%B5%E0%B4%BE%E0%B4%B4%E0%B4%95%E0%B5%8D%E0%B4%95%E0%B5%81%E0%B4%B2.jpg',
    credit: 'Wikimedia Commons (Green Banana)',
  },
  'KSH-PRD-FLR-CAS': {
    url: 'https://upload.wikimedia.org/wikipedia/commons/f/f1/Manihot_esculenta_-_K%C3%B6hler%E2%80%93s_Medizinal-Pflanzen-090.jpg',
    credit: 'Wikimedia Commons (Manihot esculenta)',
  },
  'KSH-PRD-FLR-SWP': {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/58/Ipomoea_batatas_006.JPG/500px-Ipomoea_batatas_006.JPG',
    credit: 'Wikimedia Commons (Ipomoea batatas)',
  },
  'KSH-PRD-HON-500': {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cc/Runny_hunny.jpg/500px-Runny_hunny.jpg',
    credit: 'Wikimedia Commons (Raw Wildflower Honey)',
  },
  'KSH-PRD-IVG-BNDL': {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/76/Cleome_gynandra_Blanco1.233-cropped.jpg/500px-Cleome_gynandra_Blanco1.233-cropped.jpg',
    credit: 'Wikimedia Commons (Cleome gynandra / Akeyo)',
  },
  'KSH-INP-FERT-25': {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/79/Lombri-compostage.JPG/500px-Lombri-compostage.JPG',
    credit: 'Wikimedia Commons (Vermicompost)',
  },
  'KSH-INP-FOL-1L': {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/53/Manure_spreading_Hlokozi_2007_11_29.jpg/500px-Manure_spreading_Hlokozi_2007_11_29.jpg',
    credit: 'Wikimedia Commons (Organic Field Application)',
  },
  'KSH-INP-BIO-1L': {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7b/Neem_Tree_in_Rajasthan%2C_India.jpg/500px-Neem_Tree_in_Rajasthan%2C_India.jpg',
    credit: 'Wikimedia Commons (Azadirachta indica)',
  },
  'KSH-SDL-HIB': {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cc/Roselle%2C_Hibiscus_sabdariffa%2C_2014_01.JPG/500px-Roselle%2C_Hibiscus_sabdariffa%2C_2014_01.JPG',
    credit: 'Wikimedia Commons (Roselle Plant)',
  },
  'KSH-SDL-MOR': {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1d/Tom_Mboya_proudly_displays_seedlings_of_Moringa_oleifera_at_a_nursery_near_Shirati_Tanzania.jpg/500px-Tom_Mboya_proudly_displays_seedlings_of_Moringa_oleifera_at_a_nursery_near_Shirati_Tanzania.jpg',
    credit: 'Wikimedia Commons (Moringa Nursery Seedlings)',
  },
  'KSH-SDL-COC': {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/Matadecacao.jpg/500px-Matadecacao.jpg',
    credit: 'Wikimedia Commons (Theobroma cacao)',
  },
  'KSH-SDL-VAN': {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e6/Vanilla_planifolia_-_K%C3%B6hler%E2%80%93s_Medizinal-Pflanzen-278.jpg/500px-Vanilla_planifolia_-_K%C3%B6hler%E2%80%93s_Medizinal-Pflanzen-278.jpg',
    credit: 'Wikimedia Commons (Vanilla planifolia)',
  },
  'KSH-SDL-PAW': {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/84/Carica_papaya_-_K%C3%B6hler%E2%80%93s_Medizinal-Pflanzen-029.jpg/500px-Carica_papaya_-_K%C3%B6hler%E2%80%93s_Medizinal-Pflanzen-029.jpg',
    credit: 'Wikimedia Commons (Carica papaya)',
  },
};
