'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api-client';
import { Card, Notice, inputClass, smallBtn } from '@/components/configurator/admin-ui';
import { StatusBadge } from '@/components/vendor/StatusBadge';
import { formatDate } from '@/components/vendor/types';
import { cn } from '@/lib/utils';
import { ExportButton } from '@/components/admin/ExportButton';

type AdminVendorRow = {
  id: string;
  registrationId: string;
  businessName: string;
  contactPerson: string;
  gstNumber: string;
  mobile: string;
  email: string;
  city: string | null;
  status: string;
  createdAt: string;
  brands: { brand: { id: string; name: string } }[];
  requestedBrands: { id: string; name: string }[];
  _count: { vehicles: number };
};

type AdminVendorList = {
  vendors: AdminVendorRow[];
  counts: { PENDING: number; UNDER_REVIEW: number; APPROVED: number; REJECTED: number; total: number };
  pendingVehicles: number;
};

const TABS: { value: string; label: string; countKey: keyof AdminVendorList['counts'] }[] = [
  { value: '', label: 'All', countKey: 'total' },
  { value: 'PENDING', label: 'Pending Approval', countKey: 'PENDING' },
  { value: 'UNDER_REVIEW', label: 'Under Review', countKey: 'UNDER_REVIEW' },
  { value: 'APPROVED', label: 'Approved', countKey: 'APPROVED' },
  { value: 'REJECTED', label: 'Rejected', countKey: 'REJECTED' },
];

export default function AdminVendorsPage() {
  const { token, user } = useAuth();
  const manager = ['SUPER_ADMIN', 'ADMIN'].includes(user?.role ?? '');
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [data, setData] = useState<AdminVendorList | null>(null);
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
      setData(await api.get<AdminVendorList>(`/admin/vendors${query ? `?${query}` : ''}`, token));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load vendors.');
    } finally {
      setLoading(false);
    }
  }, [token, status, search]);

  useEffect(() => {
    load();
  }, [load]);

  const vendors = data?.vendors ?? [];
  const counts = data?.counts;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-heading-md font-heading font-bold text-primary-text">Vendor Management</h1>
          <p className="mt-1 text-body-sm text-primary-muted">
            Verify vendor registrations, assign the brands each vendor may list, and approve or reject applications.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!!data?.pendingVehicles && (
            <Link href="/admin/vendor-vehicles" className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-body-sm font-semibold text-amber-900 hover:bg-amber-100">
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[11px] font-bold text-white">{data.pendingVehicles}</span>
              vehicle submission{data.pendingVehicles === 1 ? '' : 's'} awaiting verification
            </Link>
          )}
          <ExportButton list="vendors" />
          <Link href="/admin/vendor-vehicles" className={smallBtn}>Vehicle Verification →</Link>
        </div>
      </div>

      {!manager && (
        <Notice tone="warn">Vendor management is restricted to Super Admin and Administrator roles.</Notice>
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
              placeholder="Search name, GST, email, mobile, ID…"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              aria-label="Search vendors"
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
          <p className="py-8 text-center text-body-sm text-primary-muted">Loading vendors…</p>
        ) : vendors.length === 0 ? (
          <p className="py-8 text-center text-body-sm text-primary-muted">
            {search || status ? 'No vendors match your filters.' : 'No vendor registrations yet. New applications from the public “Become a Vendor” form will appear here.'}
          </p>
        ) : (
          <div className="-mx-5 overflow-x-auto px-5">
            <table className="w-full min-w-[1000px] text-left text-body-sm">
              <thead>
                <tr className="border-b border-gray-200 text-caption uppercase tracking-wide text-primary-muted">
                  <th className="py-2.5 pr-3 font-semibold">Vendor ID</th>
                  <th className="px-3 py-2.5 font-semibold">Business Name</th>
                  <th className="px-3 py-2.5 font-semibold">Contact Person</th>
                  <th className="px-3 py-2.5 font-semibold">GST Number</th>
                  <th className="px-3 py-2.5 font-semibold">Mobile Number</th>
                  <th className="px-3 py-2.5 font-semibold">Email Address</th>
                  <th className="px-3 py-2.5 font-semibold">Registration Date</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                  <th className="py-2.5 pl-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {vendors.map((vendor) => (
                  <tr key={vendor.id} className="align-middle hover:bg-primary-sand/60">
                    <td className="py-3 pr-3 font-mono text-caption font-semibold text-primary-text">{vendor.registrationId}</td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-primary-text">{vendor.businessName}</p>
                      <p className="text-caption text-primary-muted">
                        {vendor.brands.length
                          ? vendor.brands.map((entry) => entry.brand.name).join(', ')
                          : vendor.requestedBrands?.length
                            ? `Requested: ${vendor.requestedBrands.map((brand) => brand.name).join(', ')}`
                            : 'No brands assigned'} · {vendor._count.vehicles} vehicle{vendor._count.vehicles === 1 ? '' : 's'}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-primary-text">{vendor.contactPerson}</td>
                    <td className="px-3 py-3 font-mono text-caption text-primary-text">{vendor.gstNumber}</td>
                    <td className="px-3 py-3 text-primary-text">{vendor.mobile}</td>
                    <td className="px-3 py-3 text-primary-text">{vendor.email}</td>
                    <td className="px-3 py-3 text-primary-muted">{formatDate(vendor.createdAt)}</td>
                    <td className="px-3 py-3"><StatusBadge status={vendor.status} /></td>
                    <td className="py-3 pl-3 text-right">
                      <Link
                        href={`/admin/vendors/detail?id=${vendor.id}`}
                        className="inline-flex items-center rounded-lg bg-primary-accent px-3 py-1.5 text-caption font-semibold text-white hover:bg-primary-hover"
                      >
                        View / Verify
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
