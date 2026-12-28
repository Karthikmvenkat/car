export type VendorVehicleStatusValue =
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'REQUIRES_CORRECTION';

export type VendorVehicleImage = {
  id: string;
  url: string;
  storageKey?: string | null;
  alt?: string | null;
  isPrimary: boolean;
  order: number;
};

export type VendorVehicle = {
  id: string;
  slug: string;
  variant: string | null;
  year: number;
  price: number;
  currency: string;
  fuelType: string | null;
  transmission: string | null;
  bodyStyle: string | null;
  exteriorColor: string | null;
  seatingCapacity: number | null;
  registrationNumber: string | null;
  description: string | null;
  vendorApprovalStatus: VendorVehicleStatusValue | null;
  vendorReviewNote: string | null;
  vendorSubmittedAt: string | null;
  vendorAvailable: boolean;
  publicationStatus?: string;
  status?: string;
  createdAt: string;
  updatedAt: string;
  brand: { id: string; name: string };
  model: { id: string; name: string };
  images: VendorVehicleImage[];
};

export type VendorCounts = {
  total: number;
  approved: number;
  pending: number;
  rejected: number;
  requiresCorrection: number;
};

export type VendorVehicleList = {
  vehicles: VendorVehicle[];
  counts: VendorCounts;
};

export type VendorBrandOption = {
  id: string;
  name: string;
  slug: string;
  models: { id: string; name: string }[];
};

export type VendorPortalMeta = {
  brands: VendorBrandOption[];
  options: { fuelTypes: string[]; transmissionTypes: string[]; categories: string[] };
  maxYear: number;
};

export type VendorProfile = {
  id: string;
  registrationId: string;
  businessName: string;
  contactPerson: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  gstNumber: string;
  mobile: string;
  email: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  brands: { id: string; name: string }[];
};

export type BulkRow = {
  row: number;
  sheet?: string;
  make: string;
  model: string;
  variant: string;
  year: number | string;
  registrationNumber: string;
  fuelType: string;
  transmission: string;
  category: string;
  seatingCapacity: number | string;
  colour: string;
  price: number | string;
  description: string;
  availability: number | string | boolean;
  imageUrls: string;
  status: 'valid' | 'invalid' | 'duplicate';
  errors: string[];
};

export type BulkValidationResult = {
  total: number;
  valid: number;
  invalid: number;
  duplicate: number;
  fileName: string;
  rows: BulkRow[];
};

export function formatVehicleName(vehicle: { year?: number | null; brand?: { name: string } | null; model?: { name: string } | null; variant?: string | null }) {
  return [vehicle.year, vehicle.brand?.name, vehicle.model?.name, vehicle.variant].filter(Boolean).join(' ');
}

export function formatDate(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function formatInr(value?: number | null) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return `₹${Number(value).toLocaleString('en-IN')}`;
}
