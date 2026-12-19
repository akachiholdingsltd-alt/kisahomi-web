export type ProgramTrack = 'standard_program' | 'custom_plan';

export interface FarmerStageDefinition {
  stage: number;
  shortTitle: string;
  title: string;
  description: string;
  rateNote: string;
}

export const FARMER_STAGES: FarmerStageDefinition[] = [
  {
    stage: 1,
    shortTitle: 'Soil & Leaf Test',
    title: 'Site Visit — Soil Test & Leaf Brix Test',
    description:
      'Initial field assessment, soil nutrient & pH testing, Leaf Brix testing, GPS boundary mapping, and Soil Report & Action Plan.',
    rateNote: 'KES 10,000 (≤ 1 acre) · KES 15,000 (> 1 acre)',
  },
  {
    stage: 2,
    shortTitle: 'Design, Mapping & Pegging',
    title: 'Site Design, Mapping & Pegging',
    description:
      'On-farm layout marking, bed orientation, intercrop block mapping, and physical pegging tailored to your farm plan.',
    rateNote: '≤ 2 ac Standard: KES 5,000 (≤ 1 ac) / KES 7,500 (> 1 ac) excl. transport · > 2 ac: Custom Quote',
  },
  {
    stage: 3,
    shortTitle: 'Land Prep & Beds',
    title: 'Land Preparation, Beds & Infrastructure',
    description:
      'Raised/sunken beds, soil amendment, compost incorporation, fencing, and water/irrigation setup.',
    rateNote: 'Tracked as actual farm spend',
  },
  {
    stage: 4,
    shortTitle: 'Seedlings & Planting',
    title: 'Seedlings & Planting (Akachi Inputs)',
    description:
      'Sourcing certified organic seedlings/seeds and transplanting according to the pegged farm plan.',
    rateNote: 'Tracked per input invoice / receipt',
  },
  {
    stage: 5,
    shortTitle: 'Cultivation & Care',
    title: 'Active Cultivation & Maintenance',
    description:
      'Weeding, mulching, organic pest management, foliar feeds, and routine daily farm activity logs.',
    rateNote: 'Ongoing operational spend',
  },
  {
    stage: 6,
    shortTitle: 'Harvest & Marketing',
    title: 'Harvest, Aggregation & Platform Marketing',
    description:
      'Harvesting, grading, weighing at KISAHOMI Aggregation Centres, and marketing both KISAHOMI core crops and outside-scope crops via the platform.',
    rateNote: 'Revenue & ROI stage',
  },
];

export const EXPENSE_CATEGORIES = [
  { value: 'site_visit_soil_leaf', label: 'Site Visit (Soil & Leaf Test)' },
  { value: 'design_mapping_pegging', label: 'Site Design, Mapping & Pegging' },
  { value: 'transport', label: 'Transport & Logistics' },
  { value: 'land_prep_labor', label: 'Land Prep & Casual Labor' },
  { value: 'manure_compost', label: 'Manure, Compost & Soil Inputs' },
  { value: 'seedlings_inputs', label: 'Seedlings & Seeds' },
  { value: 'irrigation_tools', label: 'Irrigation, Fencing & Tools' },
  { value: 'other', label: 'Other Farm Expense' },
] as const;

export function isCustomPlanEligible(acreage: number, programTrack?: string | null): boolean {
  if (programTrack === 'custom_plan') return true;
  return Number(acreage || 0) > 2;
}

export function getStageServiceFee(
  stageNumber: number,
  acreage: number,
  programTrack?: string | null,
  customQuoteKes?: number | null
): { amountKes: number | null; excludesTransport: boolean; label: string; isCustomQuote: boolean } | null {
  const isLargerThanOne = Number(acreage || 0) > 1;
  const isCustom = isCustomPlanEligible(acreage, programTrack);

  if (stageNumber === 1) {
    return {
      amountKes: isLargerThanOne ? 15000 : 10000,
      excludesTransport: false,
      label: isLargerThanOne ? 'KES 15,000 (> 1 acre rate)' : 'KES 10,000 (≤ 1 acre rate)',
      isCustomQuote: false,
    };
  }

  if (stageNumber === 2) {
    if (isCustom) {
      if (customQuoteKes !== null && customQuoteKes !== undefined && Number(customQuoteKes) > 0) {
        return {
          amountKes: Number(customQuoteKes),
          excludesTransport: true,
          label: `Custom Quote — KES ${Number(customQuoteKes).toLocaleString()} (based on farm goals & crop wishlist)`,
          isCustomQuote: true,
        };
      }
      return {
        amountKes: null,
        excludesTransport: true,
        label: 'Custom Quote — Calculated from your farm goals & crop wishlist',
        isCustomQuote: true,
      };
    }

    return {
      amountKes: isLargerThanOne ? 7500 : 5000,
      excludesTransport: true,
      label: isLargerThanOne
        ? 'KES 7,500 (> 1 acre rate, excl. transport)'
        : 'KES 5,000 (≤ 1 acre rate, excl. transport)',
      isCustomQuote: false,
    };
  }

  return null;
}

export function getCategoryLabel(category: string): string {
  const found = EXPENSE_CATEGORIES.find((c) => c.value === category);
  return found ? found.label : category.replaceAll('_', ' ');
}
