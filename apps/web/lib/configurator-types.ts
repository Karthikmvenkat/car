// Types mirroring the NestJS configurator API (apps/api/src/modules/configurator).

export type PaintFinish = 'solid' | 'metallic' | 'pearl' | 'matte';

export interface RenderingParameters {
  baseColor: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  iridescence?: number;
  finish?: PaintFinish;
  /** Manufacturer colour photo stored with the colour (photo-preview mode). */
  imageUrl?: string;
}

export interface Colour {
  id: string;
  name: string;
  manufacturerPaintCode: string | null;
  previewHex: string;
  finish: PaintFinish;
  renderingParameters: RenderingParameters | null;
  availabilityStatus: 'AVAILABLE' | 'DISCONTINUED' | 'UNVERIFIED';
  sortOrder: number;
}

export interface AdminVehicle {
  id: string;
  slug: string;
  variant: string | null;
  year: number;
  generation: string | null;
  market: string | null;
  registrationState: string | null;
  bodyStyle: string;
  fuelType: string;
  transmission: string;
  drivetrain: string | null;
  price: number;
  currency: string;
  priceVerified: boolean;
  manufacturerUrl: string | null;
  description: string | null;
  specifications: Record<string, unknown> | null;
  interiorOptions: string[];
  wheelOptions: string[];
  publicationStatus: 'PUBLISHED' | 'UNPUBLISHED';
  brand: { id: string; name: string };
  model: { id: string; name: string };
  colours: Colour[];
  features?: Array<{ name: string; category: string | null }>;
}

export interface AdminVehicleListItem {
  id: string;
  slug: string;
  make: string;
  model: string;
  year: number;
  variant: string | null;
  market: string | null;
  publicationStatus: 'PUBLISHED' | 'UNPUBLISHED';
  colourCount: number;
  /** Who listed the car: the Master Admin, or one of the vendors. */
  source?: 'ADMIN' | 'VENDOR';
  vendorId?: string | null;
  vendorName?: string | null;
  /** That vendor's whole stock, so a row reads in context. */
  vendorStockCount?: number | null;
  /** How it reached the catalogue. Null for cars added before this was kept. */
  entryMethod?: 'MANUAL' | 'SPREADSHEET' | null;
  thumbnailUrl: string | null;
  thumbnailIsAi: boolean;
  updatedAt: string;
}

export interface PublicColour {
  imageUrl?: string | null;
  id: string;
  name: string;
  paintCode: string | null;
  hex: string;
  finish: PaintFinish;
  verified: boolean;
}

export interface PublicVehicle {
  locations?: Array<{ id: string; name: string; city: string }>;
  images?: Array<{ id: string; url: string; alt: string }>;
  features?: string[];
  id: string;
  slug: string;
  make: string;
  model: string;
  year: number;
  variant: string | null;
  generation: string | null;
  market: string | null;
  bodyType: string;
  fuelType: string;
  transmission: string;
  drivetrain: string | null;
  interiorOptions: string[];
  wheelOptions: string[];
  description: string | null;
  price: { amount: number; currency: string; verified: boolean; label: string } | null;
  specifications: Record<string, unknown> | null;
  specificationsSource: { url: string } | null;
  colours: PublicColour[];
  aiPreviews: Array<{ id: string; label: string; assetUrl: string; aiGenerated: true; disclaimer: string }>;
  variants: Array<{ slug: string; variant: string | null; year: number; fuelType: string; transmission: string; price: number; currency: string; priceVerified: boolean }>;
}

export function formatPrice(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency', currency, maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}
