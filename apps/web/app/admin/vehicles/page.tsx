'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api, assetUrl } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import { canManageConfigurator } from '@/lib/admin-auth';
import type { AdminVehicleListItem } from '@/lib/configurator-types';
import { Notice, inputClass, smallBtn } from '@/components/configurator/admin-ui';
import { ExportButton } from '@/components/admin/ExportButton';

const isDraft = (v: AdminVehicleListItem) => v.publicationStatus === 'UNPUBLISHED';

/**
 * Stock is called low under five cars and healthy at five or more, shown in
 * red and green. The number is always written out beside the colour, because
 * colour alone is no use to anyone who cannot distinguish the two.
 */
const LOW_STOCK_THRESHOLD = 5;

function stockTone(count: number) {
  return count < LOW_STOCK_THRESHOLD
    ? 'font-bold text-red-600'
    : 'font-bold text-green-700';
}

export default function AdminVehiclesPage() {
  const { token, user } = useAuth();
  const [vehicles, setVehicles] = useState<AdminVehicleListItem[] | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [publication, setPublication] = useState('all');
  const [deleting, setDeleting] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  async function deleteVehicle(vehicle: AdminVehicleListItem) {
    if (!token || deleting || !canManageConfigurator(user?.role)) return;
    if (!window.confirm(`Delete ${vehicle.year} ${vehicle.make} ${vehicle.model}? This permanently removes the car. Existing quotation PDFs will be retained.`)) return;
    setDeleting(vehicle.id); setError(''); setNotice('');
    try {
      await api.delete(`/vehicles/${encodeURIComponent(vehicle.id)}`, token);
      setVehicles(current => current?.filter(item => item.id !== vehicle.id) ?? null);
      setSelected(current => current.filter(id => id !== vehicle.id));
      setNotice(`${vehicle.year} ${vehicle.make} ${vehicle.model} deleted.`);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete car.');
    } finally { setDeleting(''); }
  }

  async function deleteSelected() {
    if (!token || bulkDeleting || selected.length === 0 || !canManageConfigurator(user?.role)) return;
    const count = selected.length;
    if (!window.confirm(`Delete ${count} selected vehicle${count === 1 ? '' : 's'}? This permanently removes them. Existing quotation PDFs will be retained.`)) return;
    setBulkDeleting(true); setError(''); setNotice('');
    try {
      const result = await api.post<{ deleted: number; failed: { id: string; reason: string }[] }>(
        '/vehicles/delete-many',
        { ids: selected },
        token,
      );
      setSelected([]);
      const failed = result.failed ?? [];
      if (result.deleted > 0) {
        setNotice(`${result.deleted} vehicle${result.deleted === 1 ? '' : 's'} deleted.`);
      }
      if (failed.length > 0) {
        // Name the cars rather than repeating one reason per row, and say the
        // reason once. A failure belongs in the error notice, not the green
        // one that says things went well.
        const nameOf = (id: string) => {
          const car = (vehicles ?? []).find((v) => v.id === id);
          return car ? `${car.year} ${car.make} ${car.model}` : 'A car';
        };
        const reasons = Array.from(new Set(failed.map((f) => f.reason)));
        setError(
          `${failed.length} car${failed.length === 1 ? '' : 's'} could not be deleted — ` +
            `${failed.map((f) => nameOf(f.id)).join(', ')}. ${reasons.join(' ')}`,
        );
      }
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete selected cars.');
    } finally { setBulkDeleting(false); }
  }

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setVehicles(await api.get<AdminVehicleListItem[]>('/admin/configurator/vehicles', token));
      setError('');
    } catch (e: any) {
      setError(e.message || 'Could not load vehicles');
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const draftCount = (vehicles ?? []).filter(isDraft).length;
  const filtered = (vehicles ?? []).filter((v) => {
    const text = `${v.make} ${v.model} ${v.variant ?? ''} ${v.year}`.toLowerCase();
    const matchesStatus =
      publication === 'all' || (publication === 'PUBLISHED' && v.publicationStatus === 'PUBLISHED') || (publication === 'UNPUBLISHED' && isDraft(v));
    return text.includes(search.toLowerCase()) && matchesStatus;
  });
  const manageAllowed = canManageConfigurator(user?.role);
  const allSelected = filtered.length > 0 && filtered.every((v) => selected.includes(v.id));
  const toggleAll = () => setSelected(allSelected ? [] : filtered.map((v) => v.id));
  const toggleOne = (id: string) =>
    setSelected((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-md font-semibold text-primary-text">Vehicle Inventory</h1>
          <p className="text-body-sm text-primary-muted">
            {vehicles
              ? `${vehicles.length} vehicle(s) in inventory${draftCount ? ` · ${draftCount} unpublished` : ''}`
              : 'Loading…'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        <ExportButton list="vehicles" />
        <Link href="/admin/vehicles/new" className="btn-primary inline-flex items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add Vehicle
        </Link>
        </div>
      </div>

      {error && <Notice tone="error">{error}</Notice>}
      {notice && <p role="status" className="text-green-700">{notice}</p>}

      <div className="flex flex-col sm:flex-row gap-3">
        <input className={inputClass} placeholder="Search make, model, variant…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className={`${inputClass} sm:w-48`} value={publication} onChange={(e) => setPublication(e.target.value)}>
          <option value="all">All</option>
          <option value="PUBLISHED">Published</option>
          <option value="UNPUBLISHED">Unpublished</option>
        </select>
      </div>

      {manageAllowed && selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5">
          <span className="text-body-sm font-medium text-red-800">{selected.length} selected</span>
          <button
            type="button"
            onClick={() => void deleteSelected()}
            disabled={bulkDeleting}
            className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-3 py-1.5 text-body-sm font-medium text-white hover:bg-red-800 disabled:opacity-60"
          >
            {bulkDeleting ? 'Deleting…' : `Delete ${selected.length} selected`}
          </button>
          <button type="button" onClick={() => setSelected([])} disabled={bulkDeleting} className="text-body-sm text-red-700 underline disabled:opacity-60">
            Clear selection
          </button>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-body-sm">
            <thead className="bg-gray-50 text-caption uppercase tracking-wider text-primary-muted">
              <tr>
                {manageAllowed && (
                  <th className="px-3 py-3 w-10">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-red-600"
                      checked={allSelected}
                      disabled={filtered.length === 0}
                      onChange={toggleAll}
                      aria-label="Select all vehicles"
                    />
                  </th>
                )}
                <th className="text-left px-4 py-3 font-medium">Vehicle</th>
                <th className="text-left px-4 py-3 font-medium">Added by</th>
                <th className="text-left px-4 py-3 font-medium">Site</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {vehicles && filtered.length === 0 && (
                <tr>
                  <td colSpan={manageAllowed ? 5 : 4} className="px-4 py-10 text-center text-primary-muted">
                    No vehicles yet. <Link href="/admin/vehicles/new" className="underline">Add the first one</Link>.
                  </td>
                </tr>
              )}
              {filtered.map((v) => (
                <tr key={v.id} className="hover:bg-gray-50">
                  {manageAllowed && (
                    <td className="px-3 py-3">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-red-600"
                        checked={selected.includes(v.id)}
                        disabled={!!deleting || bulkDeleting}
                        onChange={() => toggleOne(v.id)}
                        aria-label={`Select ${v.year} ${v.make} ${v.model}`}
                      />
                    </td>
                  )}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative w-16 h-11 rounded-md bg-gray-100 overflow-hidden flex-shrink-0">
                        {v.thumbnailUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={assetUrl(v.thumbnailUrl)!} alt="" className="w-full h-full object-cover" />
                        )}
                        {v.thumbnailIsAi && (
                          <span className="absolute bottom-0 inset-x-0 bg-black/60 text-[9px] text-white text-center">AI image</span>
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-primary-text">{v.year} {v.make} {v.model}</p>
                        <p className="text-caption text-primary-muted">{[v.variant, v.market, `${v.colourCount} colours`].filter(Boolean).join(' · ')}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-caption">
                    {v.source === 'VENDOR' ? (
                      <Link
                        href={`/admin/vendors/detail?id=${encodeURIComponent(v.vendorId ?? '')}`}
                        className="font-medium text-primary-accent hover:underline"
                      >
                        {v.vendorName}
                      </Link>
                    ) : (
                      <p className="font-medium text-primary-text">Master Admin</p>
                    )}
                    {typeof v.stockCount === 'number' && (
                      <p className="text-primary-muted">
                        {v.source === 'VENDOR' ? 'Vendor · ' : ''}
                        <span className={stockTone(v.stockCount)}>
                          {v.stockCount} car{v.stockCount === 1 ? '' : 's'}
                        </span>{' '}
                        in stock
                      </p>
                    )}
                    {v.entryMethod && (
                      <span className="mt-1 inline-flex rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-primary-muted">
                        {v.entryMethod === 'SPREADSHEET' ? 'Excel upload' : 'Added by hand'}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-caption">
                    {v.publicationStatus === 'PUBLISHED' ? (
                      <Link href={`/vehicles/${v.slug}`} className="text-green-700 underline">Live</Link>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2 py-1 font-medium text-amber-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden />
                        Unpublished
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {v.make === 'Kia' && v.model === 'Sonet' && <Link href="/vehicles/2024-kia-sonet" className={`${smallBtn} mr-2`}>Colour preview</Link>}
                    <Link href={`/admin/vehicles/pipeline?id=${v.id}`} className={smallBtn}>
                      {isDraft(v) ? 'Review & publish' : 'Review'}
                    </Link>
                    {canManageConfigurator(user?.role) && <button type="button" className={`${smallBtn} ml-2 text-red-700`} disabled={!!deleting} aria-label={`Delete ${v.year} ${v.make} ${v.model}`} onClick={() => void deleteVehicle(v)}>{deleting === v.id ? 'Deleting…' : 'Delete'}</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
