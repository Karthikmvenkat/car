import { safeFetch } from '../security/safe-fetch';
import { INDIA_MODEL_PAGES } from './india-model-pages';

type Cell = { value: string; present: boolean | null };
type Row = { section: string; label: string; value: string; present: boolean | null };
type Details = { specifications: Record<string, string>; features: string[] };

export type VehicleDetailsLookup = Details & {
  sourceUrl: string;
  sourceName: string;
  message: string;
};

const cache = new Map<string, { expires: number; details: Details; sourceUrl: string; variantLevel: boolean }>();
const variantUrlCache = new Map<string, { expires: number; urls: Map<string, string> }>();

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&quot;': '"',
  '&#x27;': "'",
  '&#39;': "'",
  '&nbsp;': ' ',
  '&gt;': '>',
  '&lt;': '<',
};

function clean(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(amp|quot|#x27|#39|nbsp|gt|lt);/g, (match) => ENTITIES[match] ?? match)
    .replace(/\s+/g, ' ')
    .trim();
}

function readCell(raw: string): Cell {
  const present = /\bicon-check\b/.test(raw) ? true : /\bicon-deletearrow\b|\bicon-close\b|\bicon-cross\b/.test(raw) ? false : null;
  const value = clean(raw);
  return { value, present: present ?? (value ? true : null) };
}

/** Read the labelled spec tables from a CarDekho model or variant page. */
export function parseSpecRows(html: string): Row[] {
  const rows: Row[] = [];
  const sectionPattern = /<h3\b[^>]*>\s*<span>([\s\S]*?)<\/span>\s*<\/h3>\s*<table\b[^>]*>([\s\S]*?)<\/table>/gi;
  for (const section of html.matchAll(sectionPattern)) {
    const name = clean(section[1]);
    for (const tr of section[2].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...tr[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((cell) => readCell(cell[1]));
      if (cells.length < 2) continue;
      const label = clean(cells[0].value);
      if (!label || /report incorrect/i.test(label)) continue;
      rows.push({ section: name, label, value: cells[1].value, present: cells[1].present });
    }
  }
  return rows;
}

function findRow(rows: Row[], label: RegExp | string): Row | undefined {
  const pattern = typeof label === 'string' ? new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') : label;
  return rows.find((row) => pattern.test(row.label));
}

function findValue(rows: Row[], ...labels: Array<RegExp | string>): string {
  for (const label of labels) {
    const row = findRow(rows, label);
    if (row?.value) return row.value;
  }
  return '';
}

function findFlag(rows: Row[], ...labels: Array<RegExp | string>): string {
  for (const label of labels) {
    const row = findRow(rows, label);
    if (!row) continue;
    if (row.present === true) return 'Yes';
    if (row.present === false) return 'No';
    if (/^yes$/i.test(row.value)) return 'Yes';
    if (/^no$/i.test(row.value)) return 'No';
  }
  return '';
}

/** Text values such as "Single Pane" still count as an included feature. */
function hasFeature(rows: Row[], label: RegExp): boolean {
  const row = findRow(rows, label);
  return row?.present === true || (row?.present === null && Boolean(row?.value));
}

function featureValue(rows: Row[], label: RegExp): string {
  return findRow(rows, label)?.value ?? '';
}

function mapSpecifications(rows: Row[]): Record<string, string> {
  const specifications: Record<string, string> = {};
  const put = (key: string, value: string) => {
    if (value) specifications[key] = value;
  };

  put('engineCapacity', findValue(rows, 'Displacement', /engine displacement/i));
  put('engineType', findValue(rows, 'Engine Type'));
  put('maxPower', findValue(rows, 'Max Power'));
  put('maxTorque', findValue(rows, 'Max Torque'));
  put('cylinders', findValue(rows, 'No. of Cylinders', /number of cylinders/i));
  put('valves', findValue(rows, 'Valves Per Cylinder'));
  const turbo = findFlag(rows, 'Turbo Charger');
  if (turbo) put('induction', turbo === 'Yes' ? 'Turbocharged' : 'Naturally aspirated');
  put('mileage', findValue(rows, /mileage/i));
  put('topSpeed', findValue(rows, /top speed/i));
  put('acceleration', findValue(rows, /acceleration|0-100/i));
  put('length', findValue(rows, 'Length'));
  put('width', findValue(rows, 'Width'));
  put('height', findValue(rows, 'Height'));
  put('wheelbase', findValue(rows, /wheel ?base/i));
  put('groundClearance', findValue(rows, /ground clearance/i));
  put('kerbWeight', findValue(rows, /kerb weight/i));
  put('bootSpace', findValue(rows, /boot space/i));
  put('fuelTank', findValue(rows, /fuel tank capacity/i));
  put('airbags', findValue(rows, /no\. of airbags|number of airbags/i));
  put('abs', findFlag(rows, /anti-lock braking system/i));
  put('ebd', findFlag(rows, /electronic brakeforce distribution/i));
  put('esc', findFlag(rows, /electronic stability control/i));
  put('ncapRating', findValue(rows, /ncap|safety rating/i));
  put('seatingCapacity', findValue(rows, 'Seating Capacity'));
  put('doors', findValue(rows, /no\. of doors|number of doors/i));
  put('wheelSize', findValue(rows, 'Wheel Size'));
  put('tyreSize', findValue(rows, 'Tyre Size'));
  const screen = findValue(rows, 'Touchscreen Size');
  if (screen) put('infotainment', /touchscreen/i.test(screen) ? screen : `${screen} touchscreen`);
  else if (hasFeature(rows, /^touchscreen$/i)) put('infotainment', 'Touchscreen');
  put('warranty', findValue(rows, /warranty/i));

  return specifications;
}

function mapFeatures(rows: Row[]): string[] {
  const features = new Set<string>();
  const add = (name: string) => features.add(name);

  if (hasFeature(rows, /anti-lock braking system/i)) add('ABS');
  if (hasFeature(rows, /electronic brakeforce distribution/i)) add('EBD');
  if (hasFeature(rows, /electronic stability control/i)) add('ESC');
  if (hasFeature(rows, /traction control/i)) add('Traction Control');
  if (hasFeature(rows, /hill assist|hill hold/i)) add('Hill Hold Assist');
  if (hasFeature(rows, /hill descent/i)) add('Hill Descent Control');

  const parking = featureValue(rows, /parking sensors/i).toLowerCase();
  if (parking.includes('rear') || parking.includes('both')) add('Rear Parking Sensors');
  if (parking.includes('front') || parking.includes('both')) add('Front Parking Sensors');

  if (hasFeature(rows, /360.*camera|360 view camera|surround view/i)) add('360° Camera');
  if (hasFeature(rows, /rear camera|rear view camera/i)) add('Rear Camera');
  if (findValue(rows, /no\. of airbags|number of airbags/i) || hasFeature(rows, /driver airbag/i)) add('Airbags');
  if (hasFeature(rows, /tyre pressure|tpms/i)) add('TPMS');
  if (hasFeature(rows, /isofix/i)) add('ISOFIX');

  if (hasFeature(rows, /automatic climate control/i)) add('Automatic Climate Control');
  if (hasFeature(rows, /rear ac vent/i)) add('Rear AC Vents');
  if (hasFeature(rows, /adaptive cruise/i)) add('Adaptive Cruise Control');
  if (hasFeature(rows, /cruise control/i)) add('Cruise Control');
  if (hasFeature(rows, /keyless entry|key less entry/i)) add('Keyless Entry');
  if (hasFeature(rows, /engine start\/stop button|push button start/i)) add('Push Button Start');
  if (hasFeature(rows, /ventilated seat/i)) add('Ventilated Seats');
  if (hasFeature(rows, /heated seat/i)) add('Heated Seats');
  if (hasFeature(rows, /electric.*adjustable seat|power.*driver seat/i)) add('Electrically Adjustable Seats');
  if (hasFeature(rows, /memory seat/i)) add('Memory Seats');

  const sunroof = featureValue(rows, /^sunroof$/i);
  if (/panoramic/i.test(sunroof)) add('Panoramic Sunroof');
  else if (hasFeature(rows, /^sunroof$/i)) add('Sunroof');

  if (hasFeature(rows, /^touchscreen$/i) || findValue(rows, 'Touchscreen Size')) add('Touchscreen Infotainment');
  if (hasFeature(rows, /android auto/i)) add('Android Auto');
  if (hasFeature(rows, /apple carplay/i)) add('Apple CarPlay');
  if (hasFeature(rows, /wireless.*android auto/i)) add('Wireless Android Auto');
  if (hasFeature(rows, /wireless.*apple carplay/i)) add('Wireless Apple CarPlay');
  if (hasFeature(rows, /bluetooth/i)) add('Bluetooth');
  if (hasFeature(rows, /^navigation/i)) add('Navigation');
  if (hasFeature(rows, /digital cluster/i)) add('Digital Instrument Cluster');
  if (hasFeature(rows, /wireless.*charging|wireless phone charging/i)) add('Wireless Charging');
  if (hasFeature(rows, /connected car|live location|remote vehicle/i)) add('Connected Car Technology');

  if (hasFeature(rows, /led headlamp/i)) add('LED Headlights');
  if (hasFeature(rows, /led drl|daytime running/i)) add('DRLs');
  if (/alloy/i.test(featureValue(rows, /wheels? type/i))) add('Alloy Wheels');
  if (hasFeature(rows, /roof rails/i)) add('Roof Rails');
  if (hasFeature(rows, /fog lights|fog lamps/i)) add('Fog Lamps');
  if (hasFeature(rows, /automatic headlamps/i)) add('Automatic Headlamps');
  if (hasFeature(rows, /rain sensing wiper/i)) add('Rain-Sensing Wipers');

  return [...features];
}

export function extractVehicleDetails(html: string): Details {
  const rows = parseSpecRows(html);
  return { specifications: mapSpecifications(rows), features: mapFeatures(rows) };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pathPart(value: string): string {
  return value.trim().replace(/[?#%]/g, '').replace(/[\\/]/g, '-').replace(/\s+/g, '_');
}

/** "Sonet HTX" on a Sonet page becomes "HTX" for the variant URL. */
export function variantLabel(model: string, variant: string): string {
  const prefix = new RegExp(`^${escapeRegExp(model.trim())}\\s+`, 'i');
  return variant.trim().replace(prefix, '');
}

export function variantPageUrl(make: string, model: string, variant: string): string {
  const makePart = pathPart(make);
  const modelPart = pathPart(model);
  const label = pathPart(variantLabel(model, variant));
  return `https://www.cardekho.com/overview/${makePart}_${modelPart}/${makePart}_${modelPart}_${label}.htm`;
}

function countDetails(details: Details): number {
  return Object.keys(details.specifications).length + details.features.length;
}

async function readPage(url: string): Promise<Details> {
  const html = (await safeFetch(url, { allowedHosts: ['www.cardekho.com'], maxBytes: 4_000_000, timeoutMs: 15000 })).toString('utf8');
  return extractVehicleDetails(html);
}

/** Variant names mapped to their exact Cardekho overview URLs from JSON-LD. */
export function extractVariantUrls(html: string): Map<string, string> {
  const urls = new Map<string, string>();
  const blocks = html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi);
  const visit = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) { node.forEach(visit); return; }
    const record = node as Record<string, unknown>;
    if (Array.isArray(record.hasVariant)) {
      for (const variant of record.hasVariant) {
        if (!variant || typeof variant !== 'object') continue;
        const item = variant as Record<string, unknown>;
        if (typeof item.name !== 'string' || typeof item.url !== 'string') continue;
        if (!/^https:\/\/www\.cardekho\.com\/overview\//.test(item.url)) continue;
        urls.set(item.name.trim().toLowerCase(), item.url);
      }
    }
    Object.values(record).forEach(visit);
  };
  for (const block of blocks) {
    try { visit(JSON.parse(block[1])); } catch { /* skip malformed blocks */ }
  }
  return urls;
}

async function loadVariantUrls(make: string, model: string, page: string): Promise<Map<string, string>> {
  const key = `${make}|${model}`.toLowerCase();
  const cached = variantUrlCache.get(key);
  if (cached && cached.expires > Date.now()) return cached.urls;
  const html = (await safeFetch(`https://www.cardekho.com/${page}`, { allowedHosts: ['www.cardekho.com'], maxBytes: 4_000_000, timeoutMs: 15000 })).toString('utf8');
  const urls = extractVariantUrls(html);
  if (urls.size) variantUrlCache.set(key, { expires: Date.now() + 6 * 60 * 60 * 1000, urls });
  return urls;
}

function matchVariantUrl(urls: Map<string, string>, make: string, model: string, variant: string): string {
  const label = variantLabel(model, variant);
  const candidates = [
    `${make} ${model} ${label}`,
    `${make} ${variant}`,
    variant,
  ].map((value) => value.trim().replace(/\s+/g, ' ').toLowerCase());
  for (const candidate of candidates) {
    const url = urls.get(candidate);
    if (url) return url;
  }
  return '';
}

export async function lookupVehicleDetails(
  make: string,
  model: string,
  year: number,
  variant: string,
): Promise<VehicleDetailsLookup> {
  const cleanMake = make.trim();
  const cleanModel = model.trim();
  const cleanVariant = variant.trim();
  // The dealer sheet stores make/model in capitals, so match the catalogue
  // case-insensitively (same as the photo lookup).
  const pageKey = Object.keys(INDIA_MODEL_PAGES).find(
    (key) => key.toLowerCase() === `${cleanMake}|${cleanModel}`.toLowerCase(),
  );
  const page = pageKey ? INDIA_MODEL_PAGES[pageKey] : undefined;
  if (!page) {
    return {
      specifications: {},
      features: [],
      sourceUrl: '',
      sourceName: 'CarDekho',
      message: 'No manufacturer data source is configured for this model. Enter specs and features manually.',
    };
  }

  const label = cleanVariant ? variantLabel(cleanModel, cleanVariant) : '';
  const cacheKey = `${cleanMake}|${cleanModel}|${label}`;
  const cached = cache.get(cacheKey);
  let details: Details;
  let sourceUrl: string;
  let variantLevel: boolean;

  if (cached && cached.expires > Date.now()) {
    ({ details, sourceUrl, variantLevel } = cached);
  } else {
    details = { specifications: {}, features: [] };
    sourceUrl = '';
    variantLevel = false;

    // Cardekho has an exact page per variant; fall back to the model page when
    // the variant page is missing or has no readable tables.
    if (label) {
      const url = variantPageUrl(cleanMake, cleanModel, cleanVariant);
      try {
        const variantDetails = await readPage(url);
        if (countDetails(variantDetails)) {
          details = variantDetails;
          sourceUrl = url;
          variantLevel = true;
        }
      } catch {
        // fall through to the variant directory and model page
      }

      if (!variantLevel) {
        try {
          const urls = await loadVariantUrls(cleanMake, cleanModel, page);
          const mapped = matchVariantUrl(urls, cleanMake, cleanModel, cleanVariant);
          if (mapped && mapped !== url) {
            const variantDetails = await readPage(mapped);
            if (countDetails(variantDetails)) {
              details = variantDetails;
              sourceUrl = mapped;
              variantLevel = true;
            }
          }
        } catch {
          // fall through to the model page
        }
      }
    }

    if (!variantLevel) {
      sourceUrl = `https://www.cardekho.com/${page}/specs`;
      details = await readPage(sourceUrl);
    }

    if (countDetails(details)) cache.set(cacheKey, { expires: Date.now() + 6 * 60 * 60 * 1000, details, sourceUrl, variantLevel });
  }

  const found = countDetails(details);
  const title = [cleanMake, cleanModel, label].filter(Boolean).join(' ');
  return {
    ...details,
    sourceUrl,
    sourceName: 'CarDekho',
    message: found
      ? variantLevel
        ? `Auto-filled from ${title} manufacturer data. Check this ${year || ''} model year and edit anything that differs.`
        : `Auto-filled from ${cleanMake} ${cleanModel} current-model data. Exact ${label || 'trim'} details may differ — check and edit.`
      : `No specification data was found for ${cleanMake} ${cleanModel}. Enter specs and features manually.`,
  };
}
