import {
  FUEL_TYPES,
  REGISTRATION_NUMBER_REGEX,
  TRANSMISSION_TYPES,
  VEHICLE_CATEGORIES,
  compactRegistration,
  normalizeRegistrationNumber,
} from './vendor.constants';

export interface VendorBrandOption {
  id: string;
  name: string;
  slug: string;
  models: { id: string; name: string }[];
}

export interface VehicleRuleInput {
  make?: unknown;
  model?: unknown;
  variant?: unknown;
  year?: unknown;
  registrationNumber?: unknown;
  fuelType?: unknown;
  transmission?: unknown;
  category?: unknown;
  seatingCapacity?: unknown;
  colour?: unknown;
  price?: unknown;
  description?: unknown;
  availability?: unknown;
  imageUrls?: unknown;
}

export interface NormalizedVehicle {
  brandId: string;
  modelId: string;
  brandName: string;
  modelName: string;
  variant: string;
  year: number;
  registrationNumber: string;
  fuelType: string;
  transmission: string;
  category: string;
  seatingCapacity: number | null;
  colour: string;
  price: number;
  description: string | null;
  availability: boolean;
  imageUrls: string[];
}

export interface VehicleRuleContext {
  brands: VendorBrandOption[];
  /** compact registration number -> vehicle id */
  registeredNumbers: Map<string, string>;
  excludeVehicleId?: string;
  maxYear: number;
}

const text = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return String(value).trim();
};

const compactLower = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase();

function parseWhole(value: unknown): { ok: boolean; value: number | null } {
  if (value === null || value === undefined || value === '') return { ok: true, value: null };
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || !Number.isInteger(value)) return { ok: false, value: null };
    return { ok: true, value };
  }
  const raw = String(value).trim().replace(/,/g, '');
  if (!/^-?\d+$/.test(raw)) return { ok: false, value: null };
  const parsed = Number(raw);
  return { ok: true, value: Number.isSafeInteger(parsed) ? parsed : null };
}

function matchOption(options: string[], value: string): string | null {
  const wanted = compactLower(value);
  return options.find((option) => option.toLowerCase() === wanted) ?? null;
}

function parseAvailability(value: unknown): { ok: boolean; value: boolean } {
  if (value === null || value === undefined || value === '') return { ok: true, value: true };
  if (typeof value === 'boolean') return { ok: true, value };
  const raw = compactLower(String(value));
  if (['true', 'yes', 'y', '1', 'available', 'in stock', 'instock'].includes(raw)) return { ok: true, value: true };
  if (['false', 'no', 'n', '0', 'unavailable', 'not available', 'sold'].includes(raw)) return { ok: true, value: false };
  return { ok: false, value: true };
}

function parseImageUrls(value: unknown): { ok: boolean; urls: string[] } {
  if (value === null || value === undefined || value === '') return { ok: true, urls: [] };
  const list = Array.isArray(value)
    ? value.map(text)
    : String(value)
        .split(/[\n,]+/)
        .map((part) => part.trim());
  const urls = list.filter(Boolean);
  if (urls.length > 6) return { ok: false, urls: [] };
  for (const url of urls) {
    if (!/^https?:\/\/[^\s]+$/i.test(url)) return { ok: false, urls: [] };
  }
  return { ok: true, urls };
}

/**
 * Single source of truth for vendor vehicle validation. Used by the manual
 * Add Vehicle form, the Excel validator/commit and admin edits so the rules
 * can never drift between entry points.
 */
export function validateVendorVehicle(
  raw: VehicleRuleInput,
  ctx: VehicleRuleContext,
): { errors: string[]; value: NormalizedVehicle | null } {
  const errors: string[] = [];

  const makeName = text(raw.make);
  const modelName = text(raw.model);
  let brand: VendorBrandOption | undefined;
  if (!makeName) {
    errors.push('Make / Brand is required.');
  } else {
    brand = ctx.brands.find((candidate) => candidate.name.toLowerCase() === compactLower(makeName));
    if (!brand) {
      errors.push(
        `Brand "${makeName}" is not enabled for your account. You can only add brands assigned by the Master Admin — contact the Master Admin to enable this brand.`,
      );
    }
  }

  let model: { id: string; name: string } | undefined;
  if (!modelName) {
    errors.push('Model is required.');
  } else if (brand) {
    model = brand.models.find((candidate) => candidate.name.toLowerCase() === compactLower(modelName));
    if (!model) {
      errors.push(`Model "${modelName}" does not belong to Make "${brand.name}".`);
    }
  }

  const variant = text(raw.variant);
  if (!variant) errors.push('Variant is required.');
  else if (variant.length > 80) errors.push('Variant must be 80 characters or fewer.');

  const yearParsed = parseWhole(raw.year);
  let year: number | null = null;
  if (!yearParsed.ok || !yearParsed.value) {
    errors.push('Manufacturing year is required and must be a whole number.');
  } else if (yearParsed.value < 1950 || yearParsed.value > ctx.maxYear) {
    errors.push(`Manufacturing year must be between 1950 and ${ctx.maxYear}.`);
  } else {
    year = yearParsed.value;
  }

  const registrationRaw = text(raw.registrationNumber);
  let registrationNumber = '';
  if (!registrationRaw) {
    errors.push('Registration number is required.');
  } else {
    registrationNumber = normalizeRegistrationNumber(registrationRaw);
    if (!REGISTRATION_NUMBER_REGEX.test(registrationNumber)) {
      errors.push('Registration number must be 5–20 letters/digits (example: TN 01 AB 1234).');
    } else {
      const existingId = ctx.registeredNumbers.get(compactRegistration(registrationNumber));
      if (existingId && existingId !== ctx.excludeVehicleId) {
        errors.push(`A vehicle with registration number ${registrationNumber} already exists.`);
      }
    }
  }

  const fuelRaw = text(raw.fuelType);
  const fuelType = fuelRaw ? matchOption(FUEL_TYPES, fuelRaw) : null;
  if (!fuelRaw) errors.push('Fuel type is required.');
  else if (!fuelType) errors.push(`Fuel type must be one of: ${FUEL_TYPES.join(', ')}.`);

  const transmissionRaw = text(raw.transmission);
  const transmission = transmissionRaw ? matchOption(TRANSMISSION_TYPES, transmissionRaw) : null;
  if (!transmissionRaw) errors.push('Transmission is required.');
  else if (!transmission) errors.push(`Transmission must be one of: ${TRANSMISSION_TYPES.join(', ')}.`);

  const categoryRaw = text(raw.category);
  const category = categoryRaw ? matchOption(VEHICLE_CATEGORIES, categoryRaw) : null;
  if (!categoryRaw) errors.push('Vehicle category is required.');
  else if (!category) errors.push(`Vehicle category must be one of: ${VEHICLE_CATEGORIES.join(', ')}.`);

  const seatsParsed = parseWhole(raw.seatingCapacity);
  let seatingCapacity: number | null = null;
  if (!seatsParsed.ok) errors.push('Seating capacity must be a whole number.');
  else if (seatsParsed.value !== null) {
    if (seatsParsed.value < 2 || seatsParsed.value > 12) errors.push('Seating capacity must be between 2 and 12.');
    else seatingCapacity = seatsParsed.value;
  }

  const colour = text(raw.colour);
  if (!colour) errors.push('Vehicle colour is required.');
  else if (colour.length < 2 || colour.length > 40) errors.push('Vehicle colour must be 2–40 characters.');

  const priceParsed = parseWhole(raw.price);
  let price: number | null = null;
  if (!priceParsed.ok || priceParsed.value === null) {
    errors.push('Price is required and must be a whole number (INR).');
  } else if (priceParsed.value < 1) {
    errors.push('Price must be greater than zero.');
  } else if (priceParsed.value > 100000000) {
    errors.push('Price looks too high; enter an amount up to 10,00,00,000.');
  } else {
    price = priceParsed.value;
  }

  const description = text(raw.description);
  if (description.length > 4000) errors.push('Description must be 4000 characters or fewer.');

  const availability = parseAvailability(raw.availability);
  if (!availability.ok) errors.push('Availability must be Available or Not available.');

  const images = parseImageUrls(raw.imageUrls);
  if (!images.ok) errors.push('Image URLs must be up to 6 http(s) links separated by commas.');

  if (errors.length || !brand || !model || !year || !fuelType || !transmission || !category || price === null) {
    return { errors, value: null };
  }

  return {
    errors: [],
    value: {
      brandId: brand.id,
      modelId: model.id,
      brandName: brand.name,
      modelName: model.name,
      variant,
      year,
      registrationNumber,
      fuelType,
      transmission,
      category,
      seatingCapacity,
      colour,
      price,
      description: description || null,
      availability: availability.value,
      imageUrls: images.urls,
    },
  };
}
