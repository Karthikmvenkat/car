'use client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { usePathname } from 'next/navigation';
import { API_URL, getApiBase } from '@/lib/api-client';

export type SiteBranding = {
  siteName: string;
  websiteTitle: string;
  adminTitle: string;
  version: number;
  hasIcon: boolean;
};
const defaults: SiteBranding = {
  siteName: 'PrimeDrive4U',
  websiteTitle: 'PrimeDrive4U — Your Automotive Partner',
  adminTitle: 'PrimeDrive4U Admin',
  version: 0,
  hasIcon: false,
};
const defaultIcon = '/branding/primedrive-icon.svg';
const context = createContext({
  ...defaults,
  iconUrl: defaultIcon,
  updateBranding: (_value: SiteBranding) => {},
});
export const useSiteBranding = () => useContext(context);
export function SiteBrandingProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [branding, setBranding] = useState(defaults);
  const pathname = usePathname();
  const requestId = useRef(0);
  const originalTitles = useRef(new Map<string, string>());
  const lastApplied = useRef('');
  const iconUrl = branding.hasIcon
    ? `${API_URL}/site-branding/icon?v=${branding.version}`
    : defaultIcon;
  const reload = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const response = await fetch(`${await getApiBase()}/site-branding`, {
        cache: 'no-store',
        credentials: 'omit',
      });
      if (!response.ok) return;
      const value: SiteBranding = await response.json();
      if (id === requestId.current)
        setBranding((previous) =>
          value.version >= previous.version ? value : previous,
        );
    } catch {
      /* Keep the current branding if the API is temporarily unavailable. */
    }
  }, []);
  const updateBranding = useCallback((value: SiteBranding) => {
    requestId.current++;
    setBranding(value);
    try {
      localStorage.setItem('site-branding-version', String(value.version));
    } catch {}
  }, []);
  useEffect(() => {
    void reload();
    const onFocus = () => void reload();
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'site-branding-version') void reload();
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener('storage', onStorage);
    return () => {
      requestId.current++;
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('storage', onStorage);
    };
  }, [reload]);
  useEffect(() => {
    const apply = () => {
      // Next may update head metadata before the pathname hook commits.
      const path = window.location.pathname || pathname || '/';
      if (document.title !== lastApplied.current)
        originalTitles.current.set(path, document.title);
      const original =
        originalTitles.current.get(path) || defaults.websiteTitle;
      const title = path.startsWith('/admin')
        ? branding.adminTitle
        : path === '/' || original === defaults.websiteTitle
          ? branding.websiteTitle
          : original.replace(/PrimeDrive4U|\bCarPal\b/g, () => branding.siteName);
      lastApplied.current = title;
      if (document.title !== title) document.title = title;
      let links = Array.from(
        document.head.querySelectorAll<HTMLLinkElement>('link[rel="icon"]'),
      );
      if (!links.length) {
        const link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
        links = [link];
      }
      for (const link of links) {
        if (link.getAttribute('href') !== iconUrl)
          link.setAttribute('href', iconUrl);
        const type = branding.hasIcon ? 'image/png' : 'image/svg+xml';
        if (link.type !== type) link.type = type;
      }
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['href', 'rel', 'type'],
    });
    return () => observer.disconnect();
  }, [branding, iconUrl, pathname]);
  return (
    <context.Provider value={{ ...branding, iconUrl, updateBranding }}>
      {children}
    </context.Provider>
  );
}
