'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { api, assetUrl } from '@/lib/api-client';
import { Card, Notice, inputClass, smallBtn } from '@/components/configurator/admin-ui';
import { StatusBadge } from '@/components/vendor/StatusBadge';
import { formatDate, formatInr } from '@/components/vendor/types';
import { cn } from '@/lib/utils';
import { ExportButton } from '@/components/admin/ExportButton';

type AdminVehicleRow = {
  id: string;
  slug: string;
  variant: string | null;
  year: number;
  registrationNumber: string | null;
  price: number;
  vendorApprovalStatus: string | null;
  vendorSubmittedAt: string | null;
  createdAt: string;
  vendor: { id: string; registrationId: string; businessName: string; contactPerson: string; email: string };
  brand: { id: string; name: string };
  model: { id: string; name: string };
  images: { url: string }[];
};

type AdminVehicleList = {
  vehicles: AdminVehicleRow[];
  counts: { total: number; PENDING: number; UNDER_REVIEW: number; APPROVED: number; REJECTED: number; REQUIRES_CORRECTION: number };
};

const TABS: { value: string; label: string; countKey: keyof AdminVehicleList['counts'] }[] = [
  { value: '', label: 'All', countKey: 'total' },
  { value: 'PENDING', label: 'Pending Approval', countKey: 'PENDING' },
  { value: 'UNDER_REVIEW', label: 'Under Review', countKey: 'UNDER_REVIEW' },
  { value: 'APPROVED', label: 'Approved', countKey: 'APPROVED' },
  { value: 'REJECTED', label: 'Rejected', countKey: 'REJECTED' },
  { value: 'REQUIRES_CORRECTION', label: 'Requires Correction', countKey: 'REQUIRES_CORRECTION' },
];

export default function AdminVendorVehiclesPage() {
  const { token, user } = useAuth();
  const canVerify = ['SUPER_ADMIN', 'ADMIN', 'INVENTORY_MANAGER'].includes(user?.role ?? '');
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [data, setData] = useState<AdminVehicleList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      if (search.trim()) params.set('search', search.trim());
      const query = params.toString();
      setData(await api.get<AdminVehicleList>(`/admin/vendor-vehicles${query ? `?${query}` : ''}`, token));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load vendor vehicle submissions.');
    } finally {
      setLoading(false);
    }
  }, [token, status, search]);

  useEffect(() => {
    load();
  }, [load]);

  const vehicles = data?.vehicles ?? [];
  const counts = data?.counts;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-heading-md font-heading font-bold text-primary-text">Vendor Vehicle Verification</h1>
          <p className="mt-1 text-body-sm text-primary-muted">
            Review vehicles submitted by vendors. Only vehicles approved here are published on the PrimeDrive4U customer website.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportButton list="vendor-vehicles" />
          <Link href="/admin/vendors" className={smallBtn}>← Vendor Management</Link>
        </div>
      </div>

      {!canVerify && (
        <Notice tone="warn">Vehicle verification is restricted to Super Admin, Administrator and Inventory Manager roles.</Notice>
      )}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {TABS.map((tab) => (
              <button
                key={tab.value || 'ALL'}
                type="button"
                onClick={() => setStatus(tab.value)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-body-sm font-semibold transition-colors',
                  status === tab.value
                    ? 'bg-primary-accent text-white'
                    : 'bg-gray-100 text-primary-text hover:bg-primary-surface',
                )}
              >
                {tab.label}
                {counts && (
                  <span className={cn('rounded-full px-1.5 text-[11px] font-bold', status === tab.value ? 'bg-white/20 text-white' : 'bg-white text-primary-muted')}>
                    {counts[tab.countKey] ?? 0}
                  </span>
                )}
              </button>
            ))}
          </div>
          <form
            className="flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setSearch(searchInput);
            }}
          >
            <input
              className={`${inputClass} w-56 sm:w-64`}
              placeholder="Search vendor, make, model, reg no…"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              aria-label="Search vendor vehicles"
            />
            <button type="submit" className={smallBtn}>Search</button>
            {(search || searchInput) && (
              <button
                type="button"
                className={smallBtn}
                onClick={() => {
                  setSearchInput('');
                  setSearch('');
                }}
              >
                Clear
              </button>
            )}
          </form>
        </div>
      </Card>

      {error && <Notice tone="error">{error}</Notice>}

      <Card>
        {loading && !data ? (
          <p className="py-8 text-center text-body-sm text-primary-muted">Loading vehicle submissions…</p>
        ) : vehicles.length === 0 ? (
          <p className="py-8 text-center text-body-sm text-primary-muted">
            {search || status ? 'No vehicle submissions match your filters.' : 'No vehicles have been submitted by vendors yet.'}
          </p>
        ) : (
          <div className="-mx-5 overflow-x-auto px-5">
            <table className="w-full min-w-[1080px] text-left text-body-sm">
              <thead>
                <tr className="border-b border-gray-200 text-caption uppercase tracking-wide text-primary-muted">
                  <th className="py-2.5 pr-3 font-semibold">Vehicle ID</th>
                  <th className="px-3 py-2.5 font-semibold">Vendor Name</th>
                  <th className="px-3 py-2.5 font-semibold">Make</th>
                  <th className="px-3 py-2.5 font-semibold">Model</th>
                  <th className="px-3 py-2.5 font-semibold">Year</th>
                  <th className="px-3 py-2.5 font-semibold">Registration Number</th>
                  <th className="px-3 py-2.5 font-semibold">Submission Date</th>
                  <th className="px-3 py-2.5 font-semibold">Approval Status</th>
                  <th className="py-2.5 pl-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {vehicles.map((vehicle) => {
                  const thumb = assetUrl(vehicle.images?.[0]?.url);
                  return (
                    <tr key={vehicle.id} className="align-middle hover:bg-primary-sand/60">
                      <td className="py-3 pr-3">
                        <span className="block max-w-[110px] truncate font-mono text-caption font-semibold text-primary-text" title={vehicle.id}>{vehicle.id}</span>
                        <span className="block text-caption text-primary-muted">{formatInr(vehicle.price)}</span>
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-semibold text-primary-text">{vehicle.vendor.businessName}</p>
                        <p className="text-caption text-primary-muted">{vehicle.vendor.registrationId}</p>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex h-9 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-200 bg-gray-50">
                            {thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={thumb} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <span className="text-[9px] uppercase text-primary-muted">No img</span>
                            )}
                          </div>
                          <span className="font-semibold text-primary-text">{vehicle.brand.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <p className="text-primary-text">{vehicle.model.name}</p>
                        {vehicle.variant && <p className="text-caption text-primary-muted">{vehicle.variant}</p>}
                      </td>
                      <td className="px-3 py-3 text-primary-text">{vehicle.year}</td>
                      <td className="px-3 py-3 font-mono text-caption text-primary-text">{vehicle.registrationNumber || '—'}</td>
                      <td className="px-3 py-3 text-primary-muted">{formatDate(vehicle.vendorSubmittedAt || vehicle.createdAt)}</td>
                      <td className="px-3 py-3"><StatusBadge status={vehicle.vendorApprovalStatus} /></td>
                      <td className="py-3 pl-3 text-right">
                        <Link
                          href={`/admin/vendor-vehicles/detail?id=${vehicle.id}`}
                          className="inline-flex items-center rounded-lg bg-primary-accent px-3 py-1.5 text-caption font-semibold text-white hover:bg-primary-hover"
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
