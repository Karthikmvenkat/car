'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api, assetUrl } from '@/lib/api-client';
import { useVendorAuth } from '@/components/vendor/VendorAuthContext';
import { StatusBadge } from '@/components/vendor/StatusBadge';
import { VNotice, VPageHeader, vBtnGhost, vBtnPrimary, vCard } from '@/components/vendor/vendor-ui';
import { VendorVehicle, VendorVehicleList, formatDate, formatInr, formatVehicleName } from '@/components/vendor/types';

export default function VendorMyVehiclesPage() {
  const { token } = useVendorAuth();
  const [data, setData] = useState<VendorVehicleList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      setData(await api.get<VendorVehicleList>('/vendor/vehicles', token));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load your vehicles.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete(vehicle: VendorVehicle) {
    if (!token) return;
    const label = formatVehicleName(vehicle) || 'this vehicle';
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return;
    setBusyId(vehicle.id);
    setError('');
    setNotice('');
    try {
      await api.delete(`/vendor/vehicles/${vehicle.id}`, token);
      setNotice(`${label} was deleted.`);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete the vehicle.');
    } finally {
      setBusyId('');
    }
  }

  const vehicles = data?.vehicles ?? [];

  return (
    <div>
      <VPageHeader
        title="Stock List"
        description="Every vehicle you submit is reviewed by the Master Admin team. Approved vehicles are published on the PrimeDrive4U customer website."
        actions={
          <>
            <Link href="/vendor/bulk-upload" className={vBtnGhost}>Bulk Upload (Excel)</Link>
            <Link href="/vendor/vehicles/new" className={vBtnPrimary}>+ Add Vehicle</Link>
          </>
        }
      />

      {error && <div className="mb-4"><VNotice tone="error">{error}</VNotice></div>}
      {notice && <div className="mb-4"><VNotice tone="success">{notice}</VNotice></div>}

      <section className={vCard}>
        {loading && !data ? (
          <p className="px-5 py-10 text-sm text-white/45">Loading your vehicles…</p>
        ) : vehicles.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm font-semibold text-white">No vehicles yet</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-white/45">
              Add a vehicle manually or upload an Excel sheet to submit your inventory for approval.
            </p>
            <Link href="/vendor/vehicles/new" className={`${vBtnPrimary} mt-5`}>+ Add Vehicle</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-white/40">
                  <th className="px-5 py-3 font-semibold">Vehicle</th>
                  <th className="px-3 py-3 font-semibold">Registration No.</th>
                  <th className="px-3 py-3 font-semibold">Price</th>
                  <th className="px-3 py-3 font-semibold">Submitted</th>
                  <th className="px-3 py-3 font-semibold">Approval Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {vehicles.map((vehicle) => {
                  const thumb = assetUrl(vehicle.images?.[0]?.url);
                  const locked = vehicle.vendorApprovalStatus === 'APPROVED';
                  return (
                    <tr key={vehicle.id} className="align-top">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-black/40">
                            {thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={thumb} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <span className="text-[10px] text-white/30">{vehicle.images?.length ?? 0} img</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-white">{formatVehicleName(vehicle)}</p>
                            <p className="text-xs text-white/45">
                              {[vehicle.fuelType, vehicle.transmission, vehicle.bodyStyle, vehicle.exteriorColor].filter(Boolean).join(' · ')}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4 font-mono text-xs text-white/75">{vehicle.registrationNumber || '—'}</td>
                      <td className="px-3 py-4 text-white/85">{formatInr(vehicle.price)}</td>
                      <td className="px-3 py-4 text-xs text-white/55">{formatDate(vehicle.vendorSubmittedAt || vehicle.createdAt)}</td>
                      <td className="px-3 py-4">
                        <StatusBadge status={vehicle.vendorApprovalStatus} />
                        {vehicle.vendorReviewNote && ['REJECTED', 'REQUIRES_CORRECTION'].includes(vehicle.vendorApprovalStatus ?? '') && (
                          <p className="mt-1.5 max-w-[240px] text-xs leading-5 text-orange-300">Admin note: {vehicle.vendorReviewNote}</p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {locked ? (
                            <span className="text-xs text-white/35">Locked</span>
                          ) : (
                            <>
                              <Link href={`/vendor/vehicles/edit?id=${vehicle.id}`} className={vBtnGhost}>Edit</Link>
                              <button
                                type="button"
                                onClick={() => handleDelete(vehicle)}
                                disabled={busyId === vehicle.id}
                                className="inline-flex items-center justify-center rounded-xl border border-[#E10600]/40 bg-[#E10600]/10 px-3 py-2 text-xs font-semibold text-[#ff8a84] transition-colors hover:bg-[#E10600]/25 hover:text-white disabled:opacity-40"
                              >
                                {busyId === vehicle.id ? 'Deleting…' : 'Delete'}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
