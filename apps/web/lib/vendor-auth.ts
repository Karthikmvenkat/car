export const VENDOR_TOKEN_KEY = 'vendor_token';

export function getVendorToken(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(VENDOR_TOKEN_KEY) || localStorage.getItem(VENDOR_TOKEN_KEY);
}

export function saveVendorToken(token: string, remember: boolean) {
  clearVendorToken();
  (remember ? localStorage : sessionStorage).setItem(VENDOR_TOKEN_KEY, token);
}

export function clearVendorToken() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(VENDOR_TOKEN_KEY);
  sessionStorage.removeItem(VENDOR_TOKEN_KEY);
}

export function isVendorPortalPath(pathname?: string | null) {
  return !!pathname && (pathname === '/vendor' || pathname.startsWith('/vendor/'));
}
