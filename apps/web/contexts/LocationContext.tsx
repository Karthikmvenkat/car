'use client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { api } from '@/lib/api-client';
export type PublicLocation = { id: string; name: string; city: string };
const context = createContext({
  locations: [] as PublicLocation[],
  selectedId: '',
  loading: true,
  error: '',
  select: (_id: string) => {},
});
export const useLocations = () => useContext(context);
const key = 'chakra-location-id';
export function notifyLocationsChanged() {
  window.dispatchEvent(new Event('locations-updated'));
  try {
    localStorage.setItem('chakra-locations-updated', String(Date.now()));
  } catch {}
}
export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [locations, setLocations] = useState<PublicLocation[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const generation = useRef(0);
  const select = useCallback((id: string) => {
    generation.current++;
    setSelectedId(id);
    try {
      localStorage.setItem(key, id);
    } catch {}
  }, []);
  useEffect(() => {
    let mounted = true;
    const refresh = async () => {
      const current = ++generation.current;
      let saved = '';
      try {
        saved = localStorage.getItem(key) || '';
      } catch {}
      try {
        const rows = await api.get<PublicLocation[]>('/locations');
        if (!mounted || current !== generation.current) return;
        setLocations(rows);
        setError('');
        const next = rows.some((row) => row.id === saved) ? saved : '';
        setSelectedId(next);
        if (saved && !next) {
          try {
            localStorage.removeItem(key);
          } catch {}
        }
      } catch {
        if (mounted && current === generation.current) {
          setSelectedId(saved);
          setError('Locations unavailable. Refresh to retry.');
        }
      } finally {
        if (mounted && current === generation.current) setLoading(false);
      }
    };
    const changed = (event: StorageEvent) => {
      if (event.key === key || event.key === 'chakra-locations-updated')
        void refresh();
    };
    void refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', changed);
    window.addEventListener('locations-updated', refresh);
    return () => {
      mounted = false;
      generation.current++;
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', changed);
      window.removeEventListener('locations-updated', refresh);
    };
  }, []);
  return (
    <context.Provider value={{ locations, selectedId, loading, error, select }}>
      {children}
    </context.Provider>
  );
}
