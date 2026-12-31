'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';

/** The body types the home page can show a tile for, in the order it shows them. */
const BODY_TYPES = ['SUV', 'Sedan', 'Hatchback', 'Coupe', 'MPV'];

type Listing = {
  id: string;
  make: string;
  model: string;
  variant: string | null;
  year: number;
  bodyStyle: string;
  imageUrl: string | null;
};

export default function ShowcasePage() {
  const { token } = useAuth();
  const [cars, setCars] = useState<Listing[]>([]);
  const [pins, setPins] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [listings, saved] = await Promise.all([
        api.get<Listing[]>('/configurator/vehicles'),
        api.get<Record<string, string>>('/admin/configurator/showcase', token ?? undefined),
      ]);
      setCars(listings);
      setPins(saved ?? {});
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load the catalogue.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  // Only body types the catalogue actually holds get a tile, so only those
  // are worth choosing a photo for.
  const byType = useMemo(() => {
    const out = new Map<string, Listing[]>();
    for (const type of BODY_TYPES) {
      const matches = cars.filter((car) => car.bodyStyle?.toLowerCase() === type.toLowerCase());
      if (matches.length) out.set(type, matches);
    }
    return out;
  }, [cars]);

  function chosen(type: string) {
    const pinned = cars.find((car) => car.id === pins[type]);
    if (pinned) return pinned;
    // What the tile falls back to while nothing is pinned: the first car the
    // home page would have picked for itself.
    return (byType.get(type) ?? []).find((car) => car.imageUrl) ?? (byType.get(type) ?? [])[0];
  }

  async function save() {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const saved = await api.put<Record<string, string>>(
        '/admin/configurator/showcase',
        { values: pins },
        token ?? undefined,
      );
      setPins(saved ?? {});
      setNotice('Home page photos saved.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save.');
    } finally {
      setSaving(false);
    }
  }

  const label = (car: Listing) =>
    `${car.year} ${car.make} ${car.model}${car.variant ? ` ${car.variant}` : ''}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-primary-text">Body Type Photos</h1>
          <p className="text-sm text-primary-muted">
            Choose the car shown on each “Explore by Body Type” tile on the home page.
          </p>
        </div>
        <button className="btn-primary" onClick={() => void save()} disabled={saving || loading}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {notice && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{notice}</p>}

      {loading ? (
        <p className="text-sm text-primary-muted">Loading the catalogue…</p>
      ) : byType.size === 0 ? (
        <p className="rounded-lg border border-primary-border bg-white p-6 text-sm text-primary-muted">
          No published cars yet. Once cars are published, each body type they cover can be given a
          photo here.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...byType.entries()].map(([type, options]) => {
            const car = chosen(type);
            const pinned = Boolean(pins[type]);
            return (
              <div key={type} className="rounded-2xl border border-primary-border bg-white p-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-primary-text">{type}</h2>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      pinned ? 'bg-green-100 text-green-800' : 'bg-primary-bg text-primary-muted'
                    }`}
                  >
                    {pinned ? 'Pinned' : 'Automatic'}
                  </span>
                </div>

                <div className="mt-3 flex h-32 items-center justify-center overflow-hidden rounded-lg bg-primary-sand">
                  {car?.imageUrl ? (
                    // Fit the whole car in the frame rather than cropping its nose off.
                    <img src={car.imageUrl} alt="" className="h-full w-full object-contain p-2" />
                  ) : (
                    <span className="text-xs text-primary-muted">No photo on this car</span>
                  )}
                </div>

                <select
                  className="input mt-3 w-full text-sm"
                  value={pins[type] ?? ''}
                  onChange={(event) =>
                    setPins((current) => {
                      const next = { ...current };
                      if (event.target.value) next[type] = event.target.value;
                      else delete next[type];
                      return next;
                    })
                  }
                >
                  <option value="">Automatic — newest {type.toLowerCase()}</option>
                  {options.map((option) => (
                    <option key={option.id} value={option.id}>
                      {label(option)}
                      {option.imageUrl ? '' : ' (no photo)'}
                    </option>
                  ))}
                </select>

                {car && <p className="mt-2 text-xs text-primary-muted">Showing {label(car)}</p>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
