'use client';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api-client';
import { canManageConfigurator } from '@/lib/admin-auth';

type BrandRow = {
  id: string;
  name: string;
  active?: boolean;
  _count?: { vehicles: number };
};

export function BrandVisibility() {
  const { token, user } = useAuth();
  const [rows, setRows] = useState<BrandRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      setRows(await api.get<BrandRow[]>('/brands', token));
      setError('');
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not load brands.',
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!canManageConfigurator(user?.role)) return null;

  async function toggle(row: BrandRow) {
    if (!token || saving) return;
    const next = row.active === false;
    const previous = rows;
    setSaving(row.id);
    setError('');
    setRows(rows.map((brand) => (brand.id === row.id ? { ...brand, active: next } : brand)));
    try {
      await api.put(`/brands/${row.id}`, { active: next }, token);
    } catch (cause) {
      setRows(previous);
      setError(
        cause instanceof Error ? cause.message : 'Could not update the brand.',
      );
    } finally {
      setSaving('');
    }
  }

  return (
    <section className="surface p-5 space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Show brands on the home page</h2>
        <p className="mt-1 text-sm text-primary-muted">
          Switch a brand off to remove it from “Explore by Brand”. Its cars stay
          live on the site. Brands with no live cars never appear there.
        </p>
      </div>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      {loading ? (
        <p role="status" className="text-sm text-primary-muted">
          Loading brands…
        </p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {rows.map((row) => {
            const shown = row.active !== false;
            return (
              <li
                key={row.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-primary-border px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{row.name}</p>
                  <p className="text-xs text-primary-muted">
                    {row._count?.vehicles ?? 0} live cars
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={shown}
                  aria-label={`Show ${row.name} on the home page`}
                  disabled={saving === row.id}
                  onClick={() => void toggle(row)}
                  className={`relative h-6 w-11 shrink-0 rounded-full p-0 transition-colors disabled:opacity-60 ${
                    shown ? 'bg-moss' : 'bg-primary-border'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                      shown ? 'left-[22px]' : 'left-0.5'
                    }`}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
