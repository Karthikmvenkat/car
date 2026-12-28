'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api-client';
import { useVendorAuth } from '@/components/vendor/VendorAuthContext';
import { StatusBadge } from '@/components/vendor/StatusBadge';
import { VNotice, VPageHeader, vBtnGhost, vBtnPrimary, vCard } from '@/components/vendor/vendor-ui';
import { VendorVehicle, VendorVehicleList, formatDateTime, formatVehicleName } from '@/components/vendor/types';
import { cn } from '@/lib/utils';

const FILTERS: { value: string; label: string; match: (vehicle: VendorVehicle) => boolean }[] = [
  { value: 'ALL', label: 'All', match: () => true },
  { value: 'PENDING', label: 'Pending Approval', match: (v) => v.vendorApprovalStatus === 'PENDING' || v.vendorApprovalStatus === 'UNDER_REVIEW' },
  { value: 'UNDER_REVIEW', label: 'Under Review', match: (v) => v.vendorApprovalStatus === 'UNDER_REVIEW' },
  { value: 'APPROVED', label: 'Approved', match: (v) => v.vendorApprovalStatus === 'APPROVED' },
  { value: 'REJECTED', label: 'Rejected', match: (v) => v.vendorApprovalStatus === 'REJECTED' },
  { value: 'REQUIRES_CORRECTION', label: 'Requires Correction', match: (v) => v.vendorApprovalStatus === 'REQUIRES_CORRECTION' },
];

export default function VendorApprovalStatusPage() {
  const { token } = useVendorAuth();
  const [data, setData] = useState<VendorVehicleList | null>(null);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      setData(await api.get<VendorVehicleList>('/vendor/vehicles', token));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load approval status.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const vehicles = useMemo(() => data?.vehicles ?? [], [data]);
  const activeFilter = FILTERS.find((item) => item.value === filter) ?? FILTERS[0];
  const filtered = useMemo(() => vehicles.filter(activeFilter.match), [vehicles, activeFilter]);
  const counts = data?.counts;

  const countFor = (value: string) => {
    if (!counts) return '';
    if (value === 'ALL') return counts.total;
    if (value === 'PENDING') return counts.pending;
    if (value === 'UNDER_REVIEW') return vehicles.filter((v) => v.vendorApprovalStatus === 'UNDER_REVIEW').length;
    if (value === 'APPROVED') return counts.approved;
    if (value === 'REJECTED') return counts.rejected;
    if (value === 'REQUIRES_CORRECTION') return counts.requiresCorrection;
    return '';
  };

  return (
    <div>
      <VPageHeader
        title="Vehicle Approval Status"
        description="Track where each vehicle stands with the Master Admin team. Rejected and correction-requested vehicles show the admin's note so you can fix and resubmit them."
        actions={
          <>
            <Link href="/vendor/vehicles" className={vBtnGhost}>My Vehicles</Link>
            <Link href="/vendor/vehicles/new" className={vBtnPrimary}>+ Add Vehicle</Link>
          </>
        }
      />

      {error && <div className="mb-4"><VNotice tone="error">{error}</VNotice></div>}

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
              filter === item.value
                ? 'border-lime bg-lime text-black'
                : 'border-white/15 bg-white/[0.03] text-white/65 hover:border-white/30 hover:text-white',
            )}
          >
            {item.label}
            {data && <span className={cn('rounded-full px-1.5 text-[10px] font-bold', filter === item.value ? 'bg-black/15 text-black' : 'bg-white/10 text-white/60')}>{countFor(item.value)}</span>}
          </button>
        ))}
      </div>

      <section className={vCard}>
        {loading && !data ? (
          <p className="px-5 py-10 text-sm text-white/45">Loading approval status…</p>
        ) : filtered.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-white/45">No vehicles in this status.</p>
        ) : (
          <ul className="divide-y divide-white/10">
            {filtered.map((vehicle) => {
              const status = vehicle.vendorApprovalStatus ?? 'PENDING';
              const showNote = vehicle.vendorReviewNote && ['REJECTED', 'REQUIRES_CORRECTION'].includes(status);
              return (
                <li key={vehicle.id} className="flex flex-wrap items-start gap-4 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <p className="text-sm font-semibold text-white">{formatVehicleName(vehicle) || 'Vehicle'}</p>
                      <StatusBadge status={status} />
                    </div>
                    <p className="mt-1 text-xs text-white/45">
                      {vehicle.registrationNumber || '—'} · Submitted {formatDateTime(vehicle.vendorSubmittedAt || vehicle.createdAt)}
                      {status === 'APPROVED' && vehicle.publicationStatus === 'UNPUBLISHED' && ' · Approved (not yet published — marked unavailable)'}
                    </p>
                    {status === 'PENDING' && (
                      <p className="mt-1.5 text-xs text-white/55">Waiting for the Master Admin team to verify this vehicle.</p>
                    )}
                    {status === 'UNDER_REVIEW' && (
                      <p className="mt-1.5 text-xs text-sky-300">The Master Admin team is verifying your submission.</p>
                    )}
                    {status === 'APPROVED' && (
                      <p className="mt-1.5 text-xs text-lime">Verified and approved. Available vehicles are live on the PrimeDrive4U customer website.</p>
                    )}
                    {showNote && (
                      <p className="mt-1.5 rounded-lg border border-orange-400/25 bg-orange-400/10 px-3 py-2 text-xs leading-5 text-orange-200">
                        <span className="font-semibold">{status === 'REJECTED' ? 'Rejection reason: ' : 'Correction requested: '}</span>
                        {vehicle.vendorReviewNote}
                      </p>
                    )}
                  </div>
                  {status !== 'APPROVED' && (
                    <Link href={`/vendor/vehicles/edit?id=${vehicle.id}`} className={vBtnGhost}>
                      {status === 'REJECTED' || status === 'REQUIRES_CORRECTION' ? 'Edit & Resubmit' : 'Edit'}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
