/**
 * Pure static metadata & TypeScript types ONLY.
 * ZERO hardcoded, random, or sample prices exist anywhere in this file.
 */
export type ConfidenceStatus =
  | 'official'
  | 'corroborated'
  | 'reported'
  | 'conflicting'
  | 'outdated'
  | 'flagged'
  | 'pending';

export interface CategoryMeta {
  slug: string;
  name: string;
  icon: string;
  unit: string;
  subcategories: string[];
}

export interface PriceAlertItem {
  id: string;
  marketSlug: string;
  marketName: string;
  productSlug: string;
  productName: string;
  condition: 'above' | 'below' | 'change_pct';
  threshold: number;
  dailySummaryTime: string;
  active: boolean;
}

export interface FarmBatch {
  id: string;
  batchNumber: string;
  shedName: string;
  breed: string;
  placementDate: string;
  chicksPlaced: number;
  chickCostPerBird: number;
  mortality: number;
  avgWeightKg: number;
  feedPurchasedKg: number;
  feedConsumedKg: number;
  feedCostTotal: number;
  medicineCost: number;
  otherExpenses: number;
  salesKg: number;
  salesRate: number;
  salesDeductions: number;
  vaccinations: { name: string; day: number; done: boolean }[];
}

export const CATEGORIES: CategoryMeta[] = [
  { slug: 'broilers', name: 'Broilers', icon: 'pricetag', unit: 'INR/kg', subcategories: ['Paper', 'Billing', 'Farm loading', 'Live', 'Wholesale'] },
  { slug: 'broiler-chicks', name: 'Chicks', icon: 'nutrition', unit: 'INR/bird', subcategories: ['Day-old chicks', 'Company-wise', 'Hatchery-wise', 'Country chicks'] },
  { slug: 'layers', name: 'Layers', icon: 'albums', unit: 'INR/kg', subcategories: ['Layer chicks', 'Commercial layers', 'Spent hens / Cull'] },
  { slug: 'parents', name: 'Parent Stock', icon: 'ribbon', unit: 'INR/bird', subcategories: ['Parent chicks', 'Breeder birds', 'Spent parents', 'Hatching eggs'] },
  { slug: 'eggs', name: 'Eggs', icon: 'ellipse', unit: 'INR/egg', subcategories: ['NECC', 'Farm-gate', 'Wholesale', 'Retail', 'Brown eggs'] },
  { slug: 'feed', name: 'Feed & Raw', icon: 'cube', unit: 'INR/tonne', subcategories: ['Pre-starter', 'Starter', 'Finisher', 'Maize', 'Soya DOC', 'Rice bran'] },
  { slug: 'other-poultry', name: 'Other Poultry', icon: 'apps', unit: 'INR/kg', subcategories: ['Country chicken', 'Litter', 'Ducks', 'Quail'] },
];

export const INITIAL_BATCHES: FarmBatch[] = [];
