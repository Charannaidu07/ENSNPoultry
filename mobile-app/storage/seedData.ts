export type VerificationStatus =
  | 'verified'
  | 'reported'
  | 'pending'
  | 'outdated'
  | 'conflicting'
  | 'flagged'
  | 'sample';

export type UserRole = 'guest' | 'farmer' | 'trader' | 'admin';

export interface MarketInfo {
  slug: string;
  name: string;
  state: string;
  stateCode: string;
  district: string;
  priority: 1 | 2 | 3;
  paperRate: number;
  billingRate: number;
  prevPaperRate: number;
  prevBillingRate: number;
  docRate: number;
  eggRate: number;
  distanceKmFromChittoor: number;
}

export interface RateRecord {
  id: string;
  marketSlug: string;
  market: string;
  state: string;
  categorySlug: string;
  category: string;
  productSlug: string;
  product: string;
  rateType: string;
  company?: string;
  rateValue: number;
  minRate?: number;
  maxRate?: number;
  previousRate: number;
  unit: string;
  effectiveDate: string;
  publishedTime: string;
  updatedTime: string;
  source: string;
  verificationStatus: VerificationStatus;
  minOrderQty?: number;
  deliveryCharge?: number;
  conditions?: string;
}

export interface CompanyInfo {
  slug: string;
  name: string;
  type: string;
  categories: string[];
  headquarters: string;
  chickRate?: number;
  feedRate?: number;
  moq?: number;
  deliveryCharge?: number;
  note: string;
}

export interface CategoryMeta {
  slug: string;
  name: string;
  icon: string;
  unit: string;
  subcategories: string[];
}

export interface HistoryPoint {
  date: string;
  paper: number;
  billing: number;
  egg: number;
  doc: number;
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

export interface SubmittedRateItem {
  id: string;
  marketSlug: string;
  productSlug: string;
  rateValue: number;
  unit: string;
  effectiveDate: string;
  notes: string;
  status: VerificationStatus;
  createdAt: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { slug: 'broilers', name: 'Broilers', icon: 'pricetag', unit: 'INR/kg', subcategories: ['Paper', 'Billing', 'Farm lifting', 'Wholesale', 'Retail'] },
  { slug: 'broiler-chicks', name: 'Broiler chicks', icon: 'nutrition', unit: 'INR/bird', subcategories: ['Day-old chicks', 'Company-wise', 'Hatchery-wise'] },
  { slug: 'layers', name: 'Layers', icon: 'albums', unit: 'INR/bird', subcategories: ['Layer chicks', 'Commercial layers', 'Spent hens'] },
  { slug: 'parents', name: 'Parents', icon: 'ribbon', unit: 'INR/bird', subcategories: ['Parent chicks', 'Breeder stock', 'Spent parent birds'] },
  { slug: 'eggs', name: 'Eggs', icon: 'ellipse', unit: 'INR/egg', subcategories: ['NECC', 'Farm-gate', 'Wholesale', 'Retail', 'Brown eggs'] },
  { slug: 'hatching-eggs', name: 'Hatching eggs', icon: 'egg', unit: 'INR/egg', subcategories: ['Broiler HE', 'Layer HE'] },
  { slug: 'country-chicken', name: 'Country chicken', icon: 'flame', unit: 'INR/kg', subcategories: ['Chicks', 'Live birds', 'Meat'] },
  { slug: 'feed', name: 'Feed', icon: 'cube', unit: 'INR/bag', subcategories: ['Pre-starter', 'Starter', 'Finisher', 'Layer mash', 'Breeder feed'] },
  { slug: 'raw-materials', name: 'Raw materials', icon: 'leaf', unit: 'INR/quintal', subcategories: ['Maize', 'Soya DOC', 'Rice bran', 'Broken rice', 'Oil'] },
  { slug: 'poultry-equipment', name: 'Equipment', icon: 'construct', unit: 'INR/unit', subcategories: ['Feeders', 'Drinkers', 'Brooders'] },
  { slug: 'poultry-waste', name: 'Poultry waste', icon: 'trash-bin', unit: 'INR/tonne', subcategories: ['Litter', 'Manure'] },
  { slug: 'other-poultry', name: 'Other poultry', icon: 'apps', unit: 'INR/kg', subcategories: ['Quail', 'Ducks', 'Turkey'] },
];

export const MARKETS: MarketInfo[] = [
  // Priority 1 – Andhra Pradesh
  { slug: 'chittoor', name: 'Chittoor', state: 'Andhra Pradesh', stateCode: 'AP', district: 'Chittoor', priority: 1, paperRate: 118, billingRate: 112, prevPaperRate: 115, prevBillingRate: 108, docRate: 35, eggRate: 5.65, distanceKmFromChittoor: 0 },
  { slug: 'palamaner', name: 'Palamaner', state: 'Andhra Pradesh', stateCode: 'AP', district: 'Chittoor', priority: 1, paperRate: 116, billingRate: 110, prevPaperRate: 114, prevBillingRate: 107, docRate: 34, eggRate: 5.60, distanceKmFromChittoor: 40 },
  { slug: 'punganur', name: 'Punganur', state: 'Andhra Pradesh', stateCode: 'AP', district: 'Chittoor', priority: 1, paperRate: 115, billingRate: 109, prevPaperRate: 113, prevBillingRate: 107, docRate: 34, eggRate: 5.55, distanceKmFromChittoor: 70 },
  { slug: 'kuppam', name: 'Kuppam', state: 'Andhra Pradesh', stateCode: 'AP', district: 'Chittoor', priority: 1, paperRate: 119, billingRate: 113, prevPaperRate: 116, prevBillingRate: 110, docRate: 35, eggRate: 5.70, distanceKmFromChittoor: 110 },
  { slug: 'madanapalle', name: 'Madanapalle', state: 'Andhra Pradesh', stateCode: 'AP', district: 'Annamayya', priority: 1, paperRate: 117, billingRate: 111, prevPaperRate: 115, prevBillingRate: 108, docRate: 35, eggRate: 5.58, distanceKmFromChittoor: 95 },
  { slug: 'tirupati', name: 'Tirupati', state: 'Andhra Pradesh', stateCode: 'AP', district: 'Tirupati', priority: 1, paperRate: 120, billingRate: 114, prevPaperRate: 117, prevBillingRate: 111, docRate: 36, eggRate: 5.75, distanceKmFromChittoor: 72 },
  { slug: 'nagari', name: 'Nagari', state: 'Andhra Pradesh', stateCode: 'AP', district: 'Chittoor', priority: 1, paperRate: 119, billingRate: 113, prevPaperRate: 116, prevBillingRate: 110, docRate: 35, eggRate: 5.72, distanceKmFromChittoor: 60 },
  { slug: 'puttur', name: 'Puttur', state: 'Andhra Pradesh', stateCode: 'AP', district: 'Tirupati', priority: 1, paperRate: 119, billingRate: 113, prevPaperRate: 117, prevBillingRate: 110, docRate: 35, eggRate: 5.70, distanceKmFromChittoor: 58 },
  { slug: 'srikalahasti', name: 'Srikalahasti', state: 'Andhra Pradesh', stateCode: 'AP', district: 'Tirupati', priority: 1, paperRate: 120, billingRate: 114, prevPaperRate: 118, prevBillingRate: 111, docRate: 36, eggRate: 5.75, distanceKmFromChittoor: 110 },
  { slug: 'kadapa', name: 'Kadapa', state: 'Andhra Pradesh', stateCode: 'AP', district: 'YSR Kadapa', priority: 1, paperRate: 115, billingRate: 109, prevPaperRate: 114, prevBillingRate: 108, docRate: 34, eggRate: 5.50, distanceKmFromChittoor: 195 },
  { slug: 'nellore', name: 'Nellore', state: 'Andhra Pradesh', stateCode: 'AP', district: 'SPSR Nellore', priority: 1, paperRate: 119, billingRate: 113, prevPaperRate: 117, prevBillingRate: 110, docRate: 36, eggRate: 5.72, distanceKmFromChittoor: 198 },
  { slug: 'anantapur', name: 'Anantapur', state: 'Andhra Pradesh', stateCode: 'AP', district: 'Anantapur', priority: 1, paperRate: 114, billingRate: 108, prevPaperRate: 113, prevBillingRate: 107, docRate: 33, eggRate: 5.45, distanceKmFromChittoor: 270 },
  // Priority 1 – Tamil Nadu
  { slug: 'vellore', name: 'Vellore', state: 'Tamil Nadu', stateCode: 'TN', district: 'Vellore', priority: 1, paperRate: 120, billingRate: 115, prevPaperRate: 118, prevBillingRate: 112, docRate: 36, eggRate: 5.75, distanceKmFromChittoor: 36 },
  { slug: 'gudiyatham', name: 'Gudiyatham', state: 'Tamil Nadu', stateCode: 'TN', district: 'Vellore', priority: 1, paperRate: 119, billingRate: 113, prevPaperRate: 117, prevBillingRate: 110, docRate: 35, eggRate: 5.68, distanceKmFromChittoor: 38 },
  { slug: 'ambur', name: 'Ambur', state: 'Tamil Nadu', stateCode: 'TN', district: 'Tirupattur', priority: 1, paperRate: 120, billingRate: 114, prevPaperRate: 118, prevBillingRate: 112, docRate: 35, eggRate: 5.70, distanceKmFromChittoor: 65 },
  { slug: 'ranipet', name: 'Ranipet', state: 'Tamil Nadu', stateCode: 'TN', district: 'Ranipet', priority: 1, paperRate: 121, billingRate: 115, prevPaperRate: 118, prevBillingRate: 112, docRate: 36, eggRate: 5.76, distanceKmFromChittoor: 44 },
  { slug: 'arcot', name: 'Arcot', state: 'Tamil Nadu', stateCode: 'TN', district: 'Ranipet', priority: 1, paperRate: 120, billingRate: 114, prevPaperRate: 118, prevBillingRate: 111, docRate: 35, eggRate: 5.72, distanceKmFromChittoor: 48 },
  { slug: 'tirupattur', name: 'Tirupattur', state: 'Tamil Nadu', stateCode: 'TN', district: 'Tirupattur', priority: 1, paperRate: 118, billingRate: 112, prevPaperRate: 116, prevBillingRate: 110, docRate: 35, eggRate: 5.64, distanceKmFromChittoor: 98 },
  { slug: 'krishnagiri', name: 'Krishnagiri', state: 'Tamil Nadu', stateCode: 'TN', district: 'Krishnagiri', priority: 1, paperRate: 118, billingRate: 112, prevPaperRate: 116, prevBillingRate: 109, docRate: 35, eggRate: 5.62, distanceKmFromChittoor: 138 },
  { slug: 'hosur', name: 'Hosur', state: 'Tamil Nadu', stateCode: 'TN', district: 'Krishnagiri', priority: 1, paperRate: 122, billingRate: 116, prevPaperRate: 119, prevBillingRate: 113, docRate: 37, eggRate: 5.82, distanceKmFromChittoor: 165 },
  { slug: 'palladam', name: 'Palladam', state: 'Tamil Nadu', stateCode: 'TN', district: 'Tiruppur', priority: 1, paperRate: 114, billingRate: 108, prevPaperRate: 112, prevBillingRate: 106, docRate: 33, eggRate: 5.45, distanceKmFromChittoor: 355 },
  { slug: 'namakkal', name: 'Namakkal', state: 'Tamil Nadu', stateCode: 'TN', district: 'Namakkal', priority: 1, paperRate: 113, billingRate: 107, prevPaperRate: 112, prevBillingRate: 106, docRate: 33, eggRate: 5.30, distanceKmFromChittoor: 280 },
  { slug: 'salem', name: 'Salem', state: 'Tamil Nadu', stateCode: 'TN', district: 'Salem', priority: 1, paperRate: 116, billingRate: 110, prevPaperRate: 114, prevBillingRate: 108, docRate: 34, eggRate: 5.48, distanceKmFromChittoor: 230 },
  { slug: 'coimbatore', name: 'Coimbatore', state: 'Tamil Nadu', stateCode: 'TN', district: 'Coimbatore', priority: 1, paperRate: 118, billingRate: 112, prevPaperRate: 116, prevBillingRate: 110, docRate: 35, eggRate: 5.55, distanceKmFromChittoor: 390 },
  // Priority 2 – South India
  { slug: 'hyderabad', name: 'Hyderabad', state: 'Telangana', stateCode: 'TS', district: 'Hyderabad', priority: 2, paperRate: 122, billingRate: 116, prevPaperRate: 120, prevBillingRate: 113, docRate: 36, eggRate: 5.70, distanceKmFromChittoor: 550 },
  { slug: 'bengaluru', name: 'Bengaluru', state: 'Karnataka', stateCode: 'KA', district: 'Bengaluru Urban', priority: 2, paperRate: 124, billingRate: 118, prevPaperRate: 121, prevBillingRate: 115, docRate: 37, eggRate: 5.88, distanceKmFromChittoor: 185 },
  { slug: 'chennai', name: 'Chennai', state: 'Tamil Nadu', stateCode: 'TN', district: 'Chennai', priority: 2, paperRate: 125, billingRate: 119, prevPaperRate: 122, prevBillingRate: 116, docRate: 38, eggRate: 5.95, distanceKmFromChittoor: 155 },
  { slug: 'kochi', name: 'Kochi', state: 'Kerala', stateCode: 'KL', district: 'Ernakulam', priority: 2, paperRate: 128, billingRate: 122, prevPaperRate: 126, prevBillingRate: 119, docRate: 39, eggRate: 6.10, distanceKmFromChittoor: 520 },
  { slug: 'puducherry', name: 'Puducherry', state: 'Puducherry', stateCode: 'PY', district: 'Puducherry', priority: 2, paperRate: 121, billingRate: 115, prevPaperRate: 119, prevBillingRate: 113, docRate: 36, eggRate: 5.78, distanceKmFromChittoor: 170 },
  { slug: 'vijayawada', name: 'Vijayawada', state: 'Andhra Pradesh', stateCode: 'AP', district: 'NTR', priority: 2, paperRate: 120, billingRate: 114, prevPaperRate: 118, prevBillingRate: 112, docRate: 36, eggRate: 5.68, distanceKmFromChittoor: 440 },
  // Priority 3 – All India hubs
  { slug: 'pune', name: 'Pune', state: 'Maharashtra', stateCode: 'MH', district: 'Pune', priority: 3, paperRate: 116, billingRate: 110, prevPaperRate: 115, prevBillingRate: 109, docRate: 34, eggRate: 5.55, distanceKmFromChittoor: 990 },
  { slug: 'mumbai', name: 'Mumbai', state: 'Maharashtra', stateCode: 'MH', district: 'Mumbai', priority: 3, paperRate: 126, billingRate: 120, prevPaperRate: 124, prevBillingRate: 118, docRate: 38, eggRate: 6.05, distanceKmFromChittoor: 1120 },
  { slug: 'barwala', name: 'Barwala', state: 'Haryana', stateCode: 'HR', district: 'Panchkula', priority: 3, paperRate: 108, billingRate: 103, prevPaperRate: 106, prevBillingRate: 101, docRate: 31, eggRate: 5.20, distanceKmFromChittoor: 2250 },
  { slug: 'delhi', name: 'Delhi', state: 'Delhi', stateCode: 'DL', district: 'New Delhi', priority: 3, paperRate: 118, billingRate: 112, prevPaperRate: 116, prevBillingRate: 110, docRate: 35, eggRate: 5.80, distanceKmFromChittoor: 2050 },
  { slug: 'kolkata', name: 'Kolkata', state: 'West Bengal', stateCode: 'WB', district: 'Kolkata', priority: 3, paperRate: 128, billingRate: 122, prevPaperRate: 125, prevBillingRate: 119, docRate: 38, eggRate: 6.15, distanceKmFromChittoor: 1620 },
  { slug: 'ahmedabad', name: 'Ahmedabad', state: 'Gujarat', stateCode: 'GJ', district: 'Ahmedabad', priority: 3, paperRate: 115, billingRate: 109, prevPaperRate: 113, prevBillingRate: 107, docRate: 34, eggRate: 5.50, distanceKmFromChittoor: 1580 },
];

export const ALL_INDIA_STATES_UTS = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa',
  'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland',
  'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands (UT)', 'Chandigarh (UT)',
  'Dadra and Nagar Haveli and Daman and Diu (UT)', 'Delhi (UT)',
  'Jammu and Kashmir (UT)', 'Ladakh (UT)', 'Lakshadweep (UT)', 'Puducherry (UT)',
];

export const COMPANIES: CompanyInfo[] = [
  { slug: 'suguna-foods', name: 'Suguna Foods', type: 'Integrator', categories: ['Chicks', 'Broilers', 'Feed'], headquarters: 'Coimbatore, TN', chickRate: 38, feedRate: 2090, moq: 500, deliveryCharge: 1.0, note: 'Proposed coverage — not a confirmed data partner' },
  { slug: 'venkys', name: "Venkateshwara Hatcheries (Venky's)", type: 'Integrator', categories: ['Chicks', 'Parent stock', 'Feed'], headquarters: 'Pune, MH', chickRate: 40, feedRate: 2140, moq: 1000, deliveryCharge: 1.5, note: 'Proposed coverage — not a confirmed data partner' },
  { slug: 'srinivasa-farms', name: 'Srinivasa Farms', type: 'Integrator', categories: ['Chicks', 'Layers', 'Breeders'], headquarters: 'Hyderabad, TS', chickRate: 37, feedRate: 2080, moq: 500, deliveryCharge: 1.25, note: 'Proposed coverage — not a confirmed data partner' },
  { slug: 'sneha-farms', name: 'Sneha Farms', type: 'Integrator', categories: ['Broilers', 'Chicks', 'Feed'], headquarters: 'Hyderabad, TS', chickRate: 37, feedRate: 2070, moq: 500, deliveryCharge: 1.0, note: 'Proposed coverage — not a confirmed data partner' },
  { slug: 'srinivasa-hatcheries', name: 'Srinivasa Hatcheries', type: 'Hatchery', categories: ['Chicks', 'Breeder stock'], headquarters: 'Vijayawada, AP', chickRate: 36, moq: 500, deliveryCharge: 1.0, note: 'Proposed coverage — not a confirmed data partner' },
  { slug: 'skylark', name: 'Skylark', type: 'Integrator', categories: ['Chicks', 'Feed', 'Broilers'], headquarters: 'Jind, HR', chickRate: 35.5, feedRate: 2060, moq: 1000, deliveryCharge: 1.5, note: 'Proposed coverage — not a confirmed data partner' },
  { slug: 'ib-group', name: 'IB Group', type: 'Integrator', categories: ['Chicks', 'Feed', 'Broilers'], headquarters: 'Rajnandgaon, CG', chickRate: 36.5, feedRate: 1970, moq: 500, deliveryCharge: 1.25, note: 'Proposed coverage — not a confirmed data partner' },
  { slug: 'godrej-agrovet', name: 'Godrej Agrovet', type: 'Feed Mill', categories: ['Poultry feed'], headquarters: 'Mumbai, MH', feedRate: 2110, moq: 20, deliveryCharge: 40, note: 'Proposed coverage — not a confirmed data partner' },
  { slug: 'local-hatcheries', name: 'Local Hatcheries', type: 'Regional Hatchery', categories: ['Regional chicks', 'Hatching eggs'], headquarters: 'Chittoor & Vellore', chickRate: 33, moq: 200, deliveryCharge: 0.5, note: 'Regional rates vary — confirm directly with hatchery' },
];

export function buildSampleRates(marketSlug = 'chittoor'): RateRecord[] {
  const m = MARKETS.find((x) => x.slug === marketSlug) || MARKETS[0];
  const todayStr = new Date().toISOString().slice(0, 10);
  const offset = m.billingRate - 112;

  return [
    // Broilers
    { id: 'r1', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'broilers', category: 'Broilers', productSlug: 'broiler-paper', product: 'Broiler Paper Rate', rateType: 'Paper', rateValue: m.paperRate, previousRate: m.prevPaperRate, unit: 'INR/kg', effectiveDate: todayStr, publishedTime: '07:00 AM', updatedTime: '07:15 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r2', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'broilers', category: 'Broilers', productSlug: 'broiler-billing', product: 'Broiler Billing Rate', rateType: 'Billing', rateValue: m.billingRate, minRate: m.billingRate - 2, maxRate: m.billingRate + 2, previousRate: m.prevBillingRate, unit: 'INR/kg', effectiveDate: todayStr, publishedTime: '07:10 AM', updatedTime: '07:25 AM', source: 'demo (illustrative)', verificationStatus: 'sample', conditions: 'Range varies by company, bird weight & credit terms' },
    { id: 'r3', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'broilers', category: 'Broilers', productSlug: 'broiler-farm-lifting', product: 'Farm Lifting Rate', rateType: 'Farm lifting', rateValue: m.billingRate - 2, previousRate: m.prevBillingRate - 2, unit: 'INR/kg', effectiveDate: todayStr, publishedTime: '07:15 AM', updatedTime: '07:30 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r4', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'broilers', category: 'Broilers', productSlug: 'broiler-wholesale', product: 'Broiler Wholesale', rateType: 'Wholesale', rateValue: m.paperRate + 6, previousRate: m.prevPaperRate + 5, unit: 'INR/kg', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:10 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r5', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'broilers', category: 'Broilers', productSlug: 'broiler-retail', product: 'Broiler Retail (Dressed)', rateType: 'Retail', rateValue: 180 + offset, previousRate: 176 + offset, unit: 'INR/kg', effectiveDate: todayStr, publishedTime: '08:30 AM', updatedTime: '08:30 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    // Broiler Chicks
    { id: 'r6', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'broiler-chicks', category: 'Broiler chicks', productSlug: 'doc-broiler', product: 'Day-Old Chicks (DOC)', rateType: 'DOC', rateValue: m.docRate, previousRate: m.docRate - 1, unit: 'INR/bird', effectiveDate: todayStr, publishedTime: '07:30 AM', updatedTime: '07:30 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r7', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'broiler-chicks', category: 'Broiler chicks', productSlug: 'doc-company', product: 'Suguna DOC', company: 'Suguna Foods', rateType: 'Company', rateValue: 38, previousRate: 36.5, unit: 'INR/bird', effectiveDate: todayStr, publishedTime: '07:45 AM', updatedTime: '07:45 AM', source: 'demo (illustrative)', verificationStatus: 'sample', minOrderQty: 500, deliveryCharge: 1.0 },
    { id: 'r8', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'broiler-chicks', category: 'Broiler chicks', productSlug: 'doc-hatchery', product: 'Local Hatchery DOC', company: 'Local Hatcheries', rateType: 'Hatchery', rateValue: 33, previousRate: 32, unit: 'INR/bird', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample', minOrderQty: 200, deliveryCharge: 0.5 },
    // Layers
    { id: 'r9', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'layers', category: 'Layers', productSlug: 'layer-chicks', product: 'Layer Chicks', rateType: 'Layer DOC', rateValue: 44, previousRate: 43, unit: 'INR/bird', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r10', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'layers', category: 'Layers', productSlug: 'commercial-layers', product: 'Commercial Layers', rateType: 'Point-of-lay', rateValue: 265, previousRate: 260, unit: 'INR/bird', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r11', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'layers', category: 'Layers', productSlug: 'spent-hens', product: 'Spent Hens (Cull Birds)', rateType: 'Cull', rateValue: 76, previousRate: 74, unit: 'INR/kg', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    // Parents
    { id: 'r12', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'parents', category: 'Parents', productSlug: 'parent-chicks', product: 'Parent Chicks', rateType: 'Parent', rateValue: 145, previousRate: 142, unit: 'INR/bird', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r13', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'parents', category: 'Parents', productSlug: 'breeder-stock', product: 'Breeder Stock', rateType: 'Breeder', rateValue: 420, previousRate: 415, unit: 'INR/bird', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r14', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'parents', category: 'Parents', productSlug: 'spent-parent-birds', product: 'Spent Parent Birds', rateType: 'Cull', rateValue: 88, previousRate: 86, unit: 'INR/kg', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    // Eggs
    { id: 'r15', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'eggs', category: 'Eggs', productSlug: 'egg-necc', product: 'NECC Egg Rate', rateType: 'NECC', rateValue: m.eggRate, previousRate: Number((m.eggRate - 0.10).toFixed(2)), unit: 'INR/egg', effectiveDate: todayStr, publishedTime: '06:30 AM', updatedTime: '06:40 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r16', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'eggs', category: 'Eggs', productSlug: 'egg-farm-gate', product: 'Farm-Gate Egg', rateType: 'Farm-gate', rateValue: Number((m.eggRate - 0.20).toFixed(2)), previousRate: Number((m.eggRate - 0.25).toFixed(2)), unit: 'INR/egg', effectiveDate: todayStr, publishedTime: '06:45 AM', updatedTime: '06:45 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r17', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'eggs', category: 'Eggs', productSlug: 'egg-wholesale', product: 'Wholesale Egg', rateType: 'Wholesale', rateValue: Number((m.eggRate + 0.25).toFixed(2)), previousRate: Number((m.eggRate + 0.15).toFixed(2)), unit: 'INR/egg', effectiveDate: todayStr, publishedTime: '07:00 AM', updatedTime: '07:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r18', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'eggs', category: 'Eggs', productSlug: 'egg-retail', product: 'Retail Egg', rateType: 'Retail', rateValue: Number((m.eggRate + 0.85).toFixed(2)), previousRate: Number((m.eggRate + 0.75).toFixed(2)), unit: 'INR/egg', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r19', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'eggs', category: 'Eggs', productSlug: 'egg-brown', product: 'Brown Egg', rateType: 'Brown', rateValue: 7.80, previousRate: 7.60, unit: 'INR/egg', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    // Hatching Eggs
    { id: 'r20', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'hatching-eggs', category: 'Hatching eggs', productSlug: 'hatching-broiler', product: 'Broiler Hatching Eggs', rateType: 'Broiler HE', rateValue: 24.5, previousRate: 24.0, unit: 'INR/egg', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r21', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'hatching-eggs', category: 'Hatching eggs', productSlug: 'hatching-layer', product: 'Layer Hatching Eggs', rateType: 'Layer HE', rateValue: 16.0, previousRate: 15.8, unit: 'INR/egg', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    // Country Chicken
    { id: 'r22', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'country-chicken', category: 'Country chicken', productSlug: 'country-chicks', product: 'Country Chicks', rateType: 'Chicks', rateValue: 32, previousRate: 31, unit: 'INR/bird', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r23', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'country-chicken', category: 'Country chicken', productSlug: 'country-live', product: 'Country Live Birds', rateType: 'Live', rateValue: 245, previousRate: 240, unit: 'INR/kg', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r24', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'country-chicken', category: 'Country chicken', productSlug: 'country-meat', product: 'Country Chicken Meat', rateType: 'Meat', rateValue: 380, previousRate: 375, unit: 'INR/kg', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    // Feed
    { id: 'r25', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'feed', category: 'Feed', productSlug: 'feed-pre-starter', product: 'Pre-Starter (50kg Bag)', rateType: 'Pre-starter', rateValue: 2180, previousRate: 2160, unit: 'INR/bag', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r26', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'feed', category: 'Feed', productSlug: 'feed-starter', product: 'Starter (50kg Bag)', rateType: 'Starter', rateValue: 2090, previousRate: 2070, unit: 'INR/bag', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r27', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'feed', category: 'Feed', productSlug: 'feed-finisher', product: 'Finisher (50kg Bag)', rateType: 'Finisher', rateValue: 1980, previousRate: 1965, unit: 'INR/bag', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r28', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'feed', category: 'Feed', productSlug: 'feed-layer-mash', product: 'Layer Mash (50kg Bag)', rateType: 'Layer mash', rateValue: 1620, previousRate: 1610, unit: 'INR/bag', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r29', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'feed', category: 'Feed', productSlug: 'feed-breeder', product: 'Breeder Feed (50kg Bag)', rateType: 'Breeder', rateValue: 1840, previousRate: 1825, unit: 'INR/bag', effectiveDate: todayStr, publishedTime: '08:00 AM', updatedTime: '08:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    // Raw Materials
    { id: 'r30', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'raw-materials', category: 'Raw materials', productSlug: 'raw-maize', product: 'Maize', rateType: 'Commodity', rateValue: 2380, previousRate: 2350, unit: 'INR/quintal', effectiveDate: todayStr, publishedTime: '09:00 AM', updatedTime: '09:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r31', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'raw-materials', category: 'Raw materials', productSlug: 'raw-soya-doc', product: 'Soya DOC', rateType: 'Commodity', rateValue: 38500, previousRate: 38900, unit: 'INR/tonne', effectiveDate: todayStr, publishedTime: '09:00 AM', updatedTime: '09:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r32', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'raw-materials', category: 'Raw materials', productSlug: 'raw-rice-bran', product: 'Rice Bran (DORB)', rateType: 'Commodity', rateValue: 1540, previousRate: 1525, unit: 'INR/quintal', effectiveDate: todayStr, publishedTime: '09:00 AM', updatedTime: '09:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r33', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'raw-materials', category: 'Raw materials', productSlug: 'raw-broken-rice', product: 'Broken Rice', rateType: 'Commodity', rateValue: 2620, previousRate: 2600, unit: 'INR/quintal', effectiveDate: todayStr, publishedTime: '09:00 AM', updatedTime: '09:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r34', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'raw-materials', category: 'Raw materials', productSlug: 'raw-oil', product: 'Poultry Grade Oil', rateType: 'Commodity', rateValue: 96, previousRate: 94, unit: 'INR/kg', effectiveDate: todayStr, publishedTime: '09:00 AM', updatedTime: '09:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    // Equipment
    { id: 'r35', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'poultry-equipment', category: 'Equipment', productSlug: 'eq-feeder', product: 'Hanging Feeder (10kg)', rateType: 'Equipment', rateValue: 420, previousRate: 420, unit: 'INR/unit', effectiveDate: todayStr, publishedTime: '09:00 AM', updatedTime: '09:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r36', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'poultry-equipment', category: 'Equipment', productSlug: 'eq-drinker', product: 'Bell / Nipple Drinker', rateType: 'Equipment', rateValue: 360, previousRate: 350, unit: 'INR/unit', effectiveDate: todayStr, publishedTime: '09:00 AM', updatedTime: '09:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r37', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'poultry-equipment', category: 'Equipment', productSlug: 'eq-brooder', product: 'Gas / Electric Brooder', rateType: 'Equipment', rateValue: 2850, previousRate: 2850, unit: 'INR/unit', effectiveDate: todayStr, publishedTime: '09:00 AM', updatedTime: '09:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    // Waste
    { id: 'r38', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'poultry-waste', category: 'Poultry waste', productSlug: 'waste-litter', product: 'Poultry Litter', rateType: 'Waste', rateValue: 1800, previousRate: 1750, unit: 'INR/tonne', effectiveDate: todayStr, publishedTime: '09:00 AM', updatedTime: '09:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r39', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'poultry-waste', category: 'Poultry waste', productSlug: 'waste-manure', product: 'Dry Poultry Manure', rateType: 'Waste', rateValue: 2600, previousRate: 2550, unit: 'INR/tonne', effectiveDate: todayStr, publishedTime: '09:00 AM', updatedTime: '09:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    // Other poultry
    { id: 'r40', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'other-poultry', category: 'Other poultry', productSlug: 'other-quail', product: 'Japanese Quail', rateType: 'Live', rateValue: 45, previousRate: 44, unit: 'INR/bird', effectiveDate: todayStr, publishedTime: '09:00 AM', updatedTime: '09:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r41', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'other-poultry', category: 'Other poultry', productSlug: 'other-duck', product: 'Live Ducks', rateType: 'Live', rateValue: 195, previousRate: 190, unit: 'INR/kg', effectiveDate: todayStr, publishedTime: '09:00 AM', updatedTime: '09:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
    { id: 'r42', marketSlug: m.slug, market: m.name, state: m.state, categorySlug: 'other-poultry', category: 'Other poultry', productSlug: 'other-turkey', product: 'Live Turkey', rateType: 'Live', rateValue: 260, previousRate: 255, unit: 'INR/kg', effectiveDate: todayStr, publishedTime: '09:00 AM', updatedTime: '09:00 AM', source: 'demo (illustrative)', verificationStatus: 'sample' },
  ];
}

export function buildHistoricalSeries(marketSlug = 'chittoor', days = 365): HistoryPoint[] {
  const m = MARKETS.find((x) => x.slug === marketSlug) || MARKETS[0];
  const baseOffset = m.billingRate - 112;
  const now = new Date();
  const points: HistoryPoint[] = [];

  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(now);
    dt.setDate(now.getDate() - i);
    const wave = Math.sin(i / 7.5) * 6.5 + Math.cos(i / 21) * 4.5;
    const seasonal = Math.sin((dt.getMonth() + 1) * (Math.PI / 6)) * 5;
    let billing = Math.round(108 + baseOffset + wave + seasonal);
    billing = Math.max(82, Math.min(138, billing));
    let paper = billing + 6 + (i % 3 === 0 ? 1 : 0);
    if (i === 0) {
      billing = m.billingRate;
      paper = m.paperRate;
    } else if (i === 1) {
      billing = m.prevBillingRate;
      paper = m.prevPaperRate;
    }
    const egg = Number((m.eggRate + Math.sin(i / 9) * 0.45).toFixed(2));
    const doc = Math.max(24, Math.round(m.docRate + Math.cos(i / 8) * 4));
    points.push({
      date: dt.toISOString().slice(0, 10),
      paper,
      billing,
      egg: i === 0 ? m.eggRate : egg,
      doc: i === 0 ? m.docRate : doc,
    });
  }
  return points;
}

export const INITIAL_ALERTS: PriceAlertItem[] = [
  {
    id: 'al-1',
    marketSlug: 'chittoor',
    marketName: 'Chittoor',
    productSlug: 'broiler-billing',
    productName: 'Broiler Billing Rate',
    condition: 'above',
    threshold: 112,
    dailySummaryTime: '07:30',
    active: true,
  },
  {
    id: 'al-2',
    marketSlug: 'vellore',
    marketName: 'Vellore',
    productSlug: 'doc-broiler',
    productName: 'Day-Old Chicks (DOC)',
    condition: 'below',
    threshold: 35,
    dailySummaryTime: '08:00',
    active: true,
  },
];

export const INITIAL_BATCHES: FarmBatch[] = [
  {
    id: 'batch-1',
    batchNumber: 'B-2026-01',
    shedName: 'Shed 1',
    breed: 'Cobb 400 (Sample)',
    placementDate: new Date(Date.now() - 28 * 86400000).toISOString().slice(0, 10),
    chicksPlaced: 5000,
    chickCostPerBird: 35,
    mortality: 112,
    avgWeightKg: 1.78,
    feedPurchasedKg: 14500,
    feedConsumedKg: 13200,
    feedCostTotal: 598000,
    medicineCost: 14500,
    otherExpenses: 22000,
    salesKg: 8200,
    salesRate: 112,
    salesDeductions: 6500,
    vaccinations: [
      { name: 'Marek / IBD (Day 1)', day: 1, done: true },
      { name: 'Lasota F1 (Day 7)', day: 7, done: true },
      { name: 'Gumboro IBD (Day 14)', day: 14, done: true },
      { name: 'Lasota Booster (Day 21)', day: 21, done: true },
      { name: 'Pre-lifting Electrolytes (Day 32)', day: 32, done: false },
    ],
  },
];
