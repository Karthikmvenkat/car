export const VENDOR_MANAGER_ROLES = ['SUPER_ADMIN', 'ADMIN'];
export const VENDOR_VERIFIER_ROLES = ['SUPER_ADMIN', 'ADMIN', 'INVENTORY_MANAGER'];

export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const PINCODE_REGEX = /^[1-9][0-9]{5}$/;
export const MOBILE_REGEX = /^[6-9][0-9]{9}$/;
export const REGISTRATION_NUMBER_REGEX = /^[A-Z0-9][A-Z0-9 -]{3,19}$/;

export const FUEL_TYPES = ['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid', 'LPG'];
export const TRANSMISSION_TYPES = ['Manual', 'Automatic', 'AMT', 'CVT', 'DCT'];
export const VEHICLE_CATEGORIES = [
  'Hatchback', 'Sedan', 'SUV', 'MUV', 'MPV', 'Coupe', 'Convertible', 'Pickup', 'Van',
];

export const VENDOR_REGISTRATION_MESSAGE =
  'Your vendor registration has been submitted successfully. Our Master Admin team will verify your business details. Once approved, your Vendor Admin login credentials will be sent to your registered email address.';

export const maxVehicleYear = () => new Date().getFullYear() + 1;

export const normalizeGst = (value: string) => value.replace(/\s+/g, '').toUpperCase();

export const normalizeMobile = (value: string) =>
  value
    .replace(/[\s()-]/g, '')
    .replace(/^\+?91(?=\d{10}$)/, '');

export const normalizeRegistrationNumber = (value: string) =>
  value.trim().toUpperCase().replace(/\s+/g, ' ');

export const compactRegistration = (value: string) =>
  value.replace(/[^A-Za-z0-9]/g, '').toUpperCase();

/** Options surfaced to the vendor forms so the API and UI stay in sync. */
export const VENDOR_VEHICLE_OPTIONS = {
  fuelTypes: FUEL_TYPES,
  transmissionTypes: TRANSMISSION_TYPES,
  categories: VEHICLE_CATEGORIES,
};
