/**
 * Official-colour brand emblems bundled in apps/web/public/brands.
 * Replace a file there, or point a slug at another asset, to swap a mark.
 * A make not listed here falls back to its stored remote logo URL, then to initials.
 */
export const COLOUR_BRAND_LOGOS: Record<string, string> = {
  audi: '/brands/audi.svg',
  bajaj: '/brands/bajaj.svg',
  bmw: '/brands/bmw.svg',
  force: '/brands/force.svg',
  honda: '/brands/honda.svg',
  hyundai: '/brands/hyundai.svg',
  kia: '/brands/kia.svg',
  lexus: '/brands/lexus.svg',
  mahindra: '/brands/mahindra.svg',
  'maruti-suzuki': '/brands/maruti-suzuki.svg',
  'mercedes-benz': '/brands/mercedes-benz.png',
  'mg-motor': '/brands/mg-motor.svg',
  nissan: '/brands/nissan.svg',
  porsche: '/brands/porsche.png',
  'range-rover': '/brands/range-rover.svg',
  renault: '/brands/renault.svg',
  skoda: '/brands/skoda.svg',
  tata: '/brands/tata.svg',
  'tata-motors': '/brands/tata.svg',
  tesla: '/brands/tesla.svg',
  toyota: '/brands/toyota.svg',
  volkswagen: '/brands/volkswagen.svg',
};

export function brandLogoSlug(nameOrSlug?: string | null) {
  return (nameOrSlug || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Bundled colour emblem first, then any stored remote logo, then nothing. */
export function brandLogoSrc(nameOrSlug?: string | null, logoUrl?: string | null) {
  const bundled = COLOUR_BRAND_LOGOS[brandLogoSlug(nameOrSlug)];
  return bundled || logoUrl || null;
}
