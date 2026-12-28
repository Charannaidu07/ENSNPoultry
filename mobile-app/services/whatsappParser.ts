/**
 * Pure TypeScript WhatsApp / Trader Rate Sheet parser mirrored from backend
 * so traders can preview parsed rates even while offline.
 */
const MARKET_MAP: Record<string, string> = {
  chittoor: 'chittoor',
  palamaner: 'palamaner',
  punganur: 'punganur',
  kuppam: 'kuppam',
  madanapalle: 'madanapalle',
  tirupati: 'tirupati',
  nagari: 'nagari',
  puttur: 'puttur',
  srikalahasti: 'srikalahasti',
  kadapa: 'kadapa',
  nellore: 'nellore',
  anantapur: 'anantapur',
  vellore: 'vellore',
  gudiyatham: 'gudiyatham',
  ambur: 'ambur',
  ranipet: 'ranipet',
  arcot: 'arcot',
  tirupattur: 'tirupattur',
  krishnagiri: 'krishnagiri',
  hosur: 'hosur',
  palladam: 'palladam',
  namakkal: 'namakkal',
  salem: 'salem',
  coimbatore: 'coimbatore',
};

export interface ParsedLine {
  marketSlug: string;
  productSlug: string;
  rateValue: number;
  unit: string;
  label: string;
}

export function parseRateMessageLocal(message: string): { date: string; records: ParsedLine[] } {
  const dateMatch = message.match(/date\s*[:\-]\s*(\d{2}[-/]\d{2}[-/]\d{4})/i);
  const extractedDate = dateMatch ? dateMatch[1] : new Date().toISOString().slice(0, 10);
  let currentMarket = 'chittoor';
  const records: ParsedLine[] = [];

  for (const raw of message.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || /^date/i.test(line) || /broiler rates/i.test(line)) continue;
    const m = line.match(/^([A-Za-z0-9 &\-/()]+?)\s*[:\-=]\s*(?:₹|Rs\.?|INR)?\s*(\d+(?:\.\d{1,2})?)$/i);
    if (!m) continue;
    const label = m[1].trim();
    const low = label.toLowerCase();
    const value = parseFloat(m[2]);

    for (const [k, slug] of Object.entries(MARKET_MAP)) {
      if (low.includes(k)) {
        currentMarket = slug;
        break;
      }
    }

    let productSlug = '';
    let unit = 'INR/kg';
    if (low.includes('paper')) productSlug = 'broiler-paper';
    else if (low.includes('billing')) productSlug = 'broiler-billing';
    else if (low.includes('lifting')) productSlug = 'broiler-farm-lifting';
    else if (low.includes('doc') || low.includes('chick')) {
      productSlug = 'doc-broiler';
      unit = 'INR/bird';
    } else if (low.includes('egg') || low.includes('necc')) {
      productSlug = 'egg-necc';
      unit = 'INR/egg';
    } else {
      continue;
    }

    records.push({ marketSlug: currentMarket, productSlug, rateValue: value, unit, label });
  }

  return { date: extractedDate, records };
}
