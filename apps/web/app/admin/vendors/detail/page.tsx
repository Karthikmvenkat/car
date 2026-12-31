'use client';

import { FormEvent, ReactNode, Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api-client';
import { Card, Field, Notice, inputClass, smallBtn } from '@/components/configurator/admin-ui';
import { StatusBadge } from '@/components/vendor/StatusBadge';
import { formatDate, formatDateTime } from '@/components/vendor/types';

type VendorVehicleRow = {
  id: string;
  slug: string;
  variant: string | null;
  year: number;
  registrationNumber: string | null;
  vendorApprovalStatus: string | null;
  vendorSubmittedAt: string | null;
  price: number;
  brand: { id: string; name: string };
  model: { id: string; name: string };
  images: { url: string }[];
};

type VendorDetail = {
  id: string;
  registrationId: string;
  businessName: string;
  contactPerson: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  gstNumber: string;
  mobile: string;
  email: string;
  status: string;
  termsAcceptedAt: string | null;
  internalRemarks: string | null;
  infoRequestNote: string | null;
  infoRequestedAt: string | null;
  rejectionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user: { id: string; email: string; name: string | null; role: string; status: string; createdAt: string } | null;
  brands: { brand: { id: string; name: string; slug: string; active: boolean } }[];
  requestedBrands: { id: string; name: string; active: boolean }[];
  vehicles: VendorVehicleRow[];
  vehicleCounts: { total: number; approved: number; pending: number; rejected: number; requiresCorrection: number };
};

type BrandOption = { id: string; name: string; slug: string; active: boolean };

type ApproveResult = {
  id: string;
  status: string;
  tempPassword: string | null;
  setupPath: string;
  setupUrl: string;
  emailSent: boolean;
  emailSkipped: boolean;
  emailError: string | null;
  message: string;
};

type RejectResult = {
  status: string;
  rejectionReason: string;
  emailSent: boolean;
  emailSkipped: boolean;
  emailError: string | null;
  message: string;
};

type ResetResult = {
  tempPassword: string;
  setupPath: string;
  setupUrl: string;
  emailSent: boolean;
  emailSkipped: boolean;
  emailError: string | null;
  message: string;
};

type Credentials = {
  title: string;
  email: string;
  tempPassword: string | null;
  setupUrl: string;
  setupPath: string;
  emailSent: boolean;
  emailSkipped: boolean;
  emailError: string | null;
};

type ModalKind = 'approve' | 'reject' | 'reset' | null;

function emailNote(result: { emailSent: boolean; emailSkipped?: boolean; emailError?: string | null }) {
  if (result.emailSent) return 'Notification email sent to the vendor.';
  if (result.emailSkipped) return 'Email notification was not sent because SMTP is not configured on the server — share the details manually.';
  if (result.emailError) return `Email notification failed: ${result.emailError}`;
  return '';
}

function emailTone(result: { emailSent: boolean; emailSkipped?: boolean; emailError?: string | null }): 'success' | 'warn' {
  return result.emailSent ? 'success' : 'warn';
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-xl" onClick={(event) => event.stopPropagation()}>
        <header className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h3 className="text-body-md font-semibold text-primary-text">{title}</h3>
          <button type="button" onClick={onClose} className="text-primary-muted hover:text-primary-text" aria-label="Close dialog">✕</button>
        </header>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function BrandPicker({
  brands,
  selected,
  onToggle,
  disabled,
}: {
  brands: BrandOption[];
  selected: string[];
  onToggle: (id: string) => void;
  disabled?: boolean;
}) {
  if (brands.length === 0) return <p className="text-body-sm text-primary-muted">No brands exist yet. Add brands from the Brands page first.</p>;
  return (
    <div className="grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto rounded-lg border border-gray-200 p-2 sm:grid-cols-3">
      {brands.map((brand) => {
        const checked = selected.includes(brand.id);
        const locked = disabled || (!brand.active && !checked);
        return (
          <label
            key={brand.id}
            className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-body-sm ${locked ? 'cursor-not-allowed text-primary-muted opacity-60' : 'cursor-pointer hover:bg-primary-surface'}`}
            title={!brand.active ? 'Inactive brand — activate it on the Brands page to enable it for vendors' : undefined}
          >
            <input
              type="checkbox"
              className="h-4 w-4 accent-primary-accent"
              checked={checked}
              disabled={locked}
              onChange={() => onToggle(brand.id)}
            />
            <span className="truncate">{brand.name}{!brand.active ? ' (inactive)' : ''}</span>
          </label>
        );
      })}
    </div>
  );
}

export default function AdminVendorDetailPage() {
  return (
    <Suspense fallback={<p className="py-8 text-body-sm text-primary-muted">Loading vendor…</p>}>
      <VendorDetailContent />
    </Suspense>
  );
}

function VendorDetailContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id') ?? '';
  const { token } = useAuth();
  const { user } = useAuth();
  // Only a full admin may delete a vendor; verifiers can review but not remove.
  const manager = ['SUPER_ADMIN', 'ADMIN'].includes(user?.role ?? '');
  const [detail, setDetail] = useState<VendorDetail | null>(null);
  const [brands, setBrands] = useState<BrandOption[]>([]);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [remarks, setRemarks] = useState('');
  const [infoNote, setInfoNote] = useState('');
  const [approveNote, setApproveNote] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [modal, setModal] = useState<ModalKind>(null);
  const [credentials, setCredentials] = useState<Credentials | null>(null);

  const load = useCallback(async () => {
    if (!token || !id) {
      setLoading(false);
      if (!id) setError('No vendor selected. Open a vendor from Vendor Management.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [vendor, brandList] = await Promise.all([
        api.get<VendorDetail>(`/admin/vendors/${id}`, token),
        api.get<BrandOption[]>('/brands', token),
      ]);
      setDetail(vendor);
      setBrands(brandList);
      const enabled = vendor.brands.map((entry) => entry.brand.id);
      const requestedActive = (vendor.requestedBrands ?? []).filter((brand) => brand.active).map((brand) => brand.id);
      setSelectedBrands(enabled.length > 0 ? enabled : requestedActive);
      setRemarks(vendor.internalRemarks ?? '');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load the vendor.');
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    load();
  }, [load]);

  function toggleBrand(brandId: string) {
    setSelectedBrands((current) => (current.includes(brandId) ? current.filter((entry) => entry !== brandId) : [...current, brandId]));
    setActionError('');
  }

  /**
   * Delete the vendor for good.
   *
   * Two confirmations, because this cannot be undone and it takes the
   * vendor's sign-in with it. The API refuses while the vendor still has
   * vehicles, so the button is only offered once their stock is clear —
   * an admin should not discover that rule by having a listing vanish.
   */
  async function removeVendor() {
    if (!token || !detail) return;
    const confirmed = window.confirm(
      `Delete "${detail.businessName}" permanently?\n\n` +
        'Their vendor sign-in stops working and their application record is removed. This cannot be undone.',
    );
    if (!confirmed) return;
    await runAction('delete', async () => {
      await api.delete(`/admin/vendors/${encodeURIComponent(detail.id)}`, token);
      window.location.href = '/admin/vendors';
    });
  }

  async function runAction(key: string, action: () => Promise<void>) {
    setBusy(key);
    setActionError('');
    setNotice('');
    try {
      await action();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Action failed. Please try again.');
    } finally {
      setBusy('');
    }
  }

  function handleSetStatus(status: 'PENDING' | 'UNDER_REVIEW') {
    if (!token || !detail) return;
    runAction(`status-${status}`, async () => {
      await api.put(`/admin/vendors/${detail.id}/status`, { status }, token);
      setNotice(status === 'UNDER_REVIEW' ? 'Vendor marked as Under Review.' : 'Vendor moved back to Pending Approval.');
      await load();
    });
  }

  function handleSaveRemarks(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !detail) return;
    runAction('remarks', async () => {
      await api.put(`/admin/vendors/${detail.id}/remarks`, { internalRemarks: remarks }, token);
      setNotice('Internal remarks saved.');
      await load();
    });
  }

  function handleRequestInfo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !detail) return;
    if (infoNote.trim().length < 5) {
      setActionError('Write what additional information the vendor should provide (at least 5 characters).');
      return;
    }
    runAction('info', async () => {
      const response = await api.post<{ emailSent: boolean; emailSkipped: boolean }>(
        `/admin/vendors/${detail.id}/request-info`,
        { note: infoNote.trim() },
        token,
      );
      setInfoNote('');
      setNotice(
        `Additional information requested. Vendor status is now Under Review. ${emailNote(response)}`.trim(),
      );
      await load();
    });
  }

  function handleSaveBrands() {
    if (!token || !detail) return;
    runAction('brands', async () => {
      await api.put(`/admin/vendors/${detail.id}/brands`, { brandIds: selectedBrands }, token);
      setNotice(`Brand access saved (${selectedBrands.length} brand${selectedBrands.length === 1 ? '' : 's'}).`);
      await load();
    });
  }

  async function submitApprove() {
    if (!token || !detail) return;
    const inactive = brands.filter((brand) => selectedBrands.includes(brand.id) && !brand.active);
    if (inactive.length > 0) {
      setActionError(`Inactive brands cannot be enabled: ${inactive.map((brand) => brand.name).join(', ')}. Deselect them first.`);
      return;
    }
    setBusy('approve');
    setActionError('');
    try {
      const result = await api.post<ApproveResult>(
        `/admin/vendors/${detail.id}/approve`,
        { brandIds: selectedBrands, ...(approveNote.trim() ? { note: approveNote.trim() } : {}) },
        token,
      );
      setCredentials({
        title: 'Vendor approved — Vendor Admin account created',
        email: detail.email,
        tempPassword: result.tempPassword,
        setupUrl: result.setupUrl,
        setupPath: result.setupPath,
        emailSent: result.emailSent,
        emailSkipped: result.emailSkipped,
        emailError: result.emailError,
      });
      setNotice(`${result.message} ${emailNote(result)}`.trim());
      setModal(null);
      setApproveNote('');
      await load();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Could not approve the vendor.');
    } finally {
      setBusy('');
    }
  }

  async function submitReject() {
    if (!token || !detail) return;
    if (rejectReason.trim().length < 3) {
      setActionError('Give the vendor a clear rejection reason.');
      return;
    }
    setBusy('reject');
    setActionError('');
    try {
      const result = await api.post<RejectResult>(`/admin/vendors/${detail.id}/reject`, { reason: rejectReason.trim() }, token);
      setNotice(`${result.message} ${emailNote(result)}`.trim());
      setModal(null);
      setRejectReason('');
      await load();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Could not reject the vendor.');
    } finally {
      setBusy('');
    }
  }

  async function submitReset() {
    if (!token || !detail) return;
    setBusy('reset');
    setActionError('');
    try {
      const result = await api.post<ResetResult>(`/admin/vendors/${detail.id}/reset-password`, {}, token);
      setCredentials({
        title: 'Vendor password reset',
        email: detail.email,
        tempPassword: result.tempPassword,
        setupUrl: result.setupUrl,
        setupPath: result.setupPath,
        emailSent: result.emailSent,
        emailSkipped: result.emailSkipped,
        emailError: result.emailError,
      });
      setNotice(`${result.message} ${emailNote(result)}`.trim());
      setModal(null);
      await load();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Could not reset the vendor password.');
    } finally {
      setBusy('');
    }
  }

  const copy = (text: string) => {
    if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => undefined);
  };

  if (loading && !detail) return <p className="py-8 text-body-sm text-primary-muted">Loading vendor…</p>;
  if (error) {
    return (
      <div className="space-y-4">
        <Notice tone="error">{error}</Notice>
        <Link href="/admin/vendors" className={smallBtn}>← Back to Vendor Management</Link>
      </div>
    );
  }
  if (!detail) return null;

  const pendingish = detail.status === 'PENDING' || detail.status === 'UNDER_REVIEW';
  const selectedActiveCount = brands.filter((brand) => brand.active && selectedBrands.includes(brand.id)).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/vendors" className="text-body-sm font-semibold text-primary-accent hover:underline">← Vendor Management</Link>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 text-heading-md font-heading font-bold text-primary-text">
            {detail.businessName} <StatusBadge status={detail.status} />
          </h1>
          <p className="mt-1 text-body-sm text-primary-muted">
            <span className="font-mono font-semibold">{detail.registrationId}</span> · Registered {formatDateTime(detail.createdAt)}
          </p>
        </div>
        {manager && (
          <div className="flex flex-col items-end gap-1">
            <button
              type="button"
              className={`${smallBtn} border-red-300 text-red-700 hover:bg-red-50`}
              disabled={!!busy || detail.vehicleCounts.total > 0}
              onClick={() => void removeVendor()}
              title={
                detail.vehicleCounts.total > 0
                  ? 'Remove this vendor\u2019s vehicles before deleting the vendor.'
                  : 'Delete this vendor permanently'
              }
            >
              {busy === 'delete' ? 'Deleting…' : 'Delete Vendor'}
            </button>
            {detail.vehicleCounts.total > 0 && (
              <span className="text-[11px] text-primary-muted">
                {detail.vehicleCounts.total} vehicle{detail.vehicleCounts.total === 1 ? '' : 's'} must be removed first
              </span>
            )}
          </div>
        )}
      </div>

      {notice && <Notice tone={credentials && !credentials.emailSent ? 'warn' : 'success'}>{notice}</Notice>}
      {actionError && !modal && <Notice tone="error">{actionError}</Notice>}

      {credentials && (
        <section className="rounded-xl border-2 border-lime-500/60 bg-lime-50 p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-body-md font-bold text-primary-text">{credentials.title}</h2>
            <button type="button" className={smallBtn} onClick={() => setCredentials(null)}>Dismiss</button>
          </div>
          <p className="mt-1 text-caption text-amber-900">
            Share these details securely with the vendor. The temporary password is shown only once.
          </p>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-gray-200 bg-white p-3">
              <dt className="text-caption uppercase tracking-wide text-primary-muted">Vendor Admin login email</dt>
              <dd className="mt-1 break-all font-mono text-body-sm font-semibold text-primary-text">{credentials.email}</dd>
            </div>
            {credentials.tempPassword && (
              <div className="rounded-lg border border-gray-200 bg-white p-3">
                <dt className="text-caption uppercase tracking-wide text-primary-muted">Temporary password</dt>
                <dd className="mt-1 flex items-center gap-2">
                  <code className="rounded bg-gray-100 px-2 py-1 font-mono text-body-sm font-bold text-primary-text">{credentials.tempPassword}</code>
                  <button type="button" className={smallBtn} onClick={() => copy(credentials.tempPassword ?? '')}>Copy</button>
                </dd>
              </div>
            )}
            <div className="rounded-lg border border-gray-200 bg-white p-3 sm:col-span-2">
              <dt className="text-caption uppercase tracking-wide text-primary-muted">Secure password setup link (expires automatically)</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-2">
                <code className="min-w-0 flex-1 break-all rounded bg-gray-100 px-2 py-1 font-mono text-caption text-primary-text">{credentials.setupUrl}</code>
                <button type="button" className={smallBtn} onClick={() => copy(credentials.setupUrl)}>Copy link</button>
                <a href={credentials.setupPath} target="_blank" rel="noreferrer" className={smallBtn}>Open page ↗</a>
              </dd>
            </div>
          </dl>
          {!credentials.emailSent && (
            <p className="mt-3 text-caption text-amber-900">
              {credentials.emailSkipped
                ? 'SMTP is not configured on the API server, so no email was sent. Share the login email, temporary password (or setup link) with the vendor manually, or configure SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS / SMTP_FROM to enable automatic emails.'
                : `The email could not be sent${credentials.emailError ? `: ${credentials.emailError}` : ''}. Share the details manually.`}
            </p>
          )}
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-6">
          <Card title="Vendor details">
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {[
                ['Vendor ID', detail.registrationId, true],
                ['Business Name', detail.businessName],
                ['Contact Person', detail.contactPerson],
                ['GST Number', detail.gstNumber, true],
                ['Mobile Number', detail.mobile],
                ['Email Address', detail.email],
                ['Business Address', detail.address],
                ['City', detail.city],
                ['State', detail.state],
                ['PIN Code', detail.pincode, true],
                ['Registration Date', formatDateTime(detail.createdAt)],
                ['Terms Accepted', formatDateTime(detail.termsAcceptedAt)],
              ].map(([label, value, mono]) => (
                <div key={label as string}>
                  <dt className="text-caption uppercase tracking-wide text-primary-muted">{label}</dt>
                  <dd className={`mt-0.5 break-words text-body-sm text-primary-text ${mono ? 'font-mono font-semibold' : ''}`}>{value || '—'}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 border-t border-gray-100 pt-4">
              <p className="text-caption uppercase tracking-wide text-primary-muted">Car make requested at registration</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(detail.requestedBrands ?? []).length === 0 ? (
                  <span className="text-body-sm text-primary-muted">No car make was requested</span>
                ) : (
                  (detail.requestedBrands ?? []).map((brand) => (
                    <span key={brand.id} className={`rounded-full px-2.5 py-1 text-caption font-semibold ${brand.active ? 'bg-amber-100 text-amber-900' : 'bg-gray-100 text-primary-muted line-through'}`} title={brand.active ? undefined : 'This make is currently hidden on the Brands page'}>
                      {brand.name}{!brand.active ? ' (inactive)' : ''}
                    </span>
                  ))
                )}
              </div>
            </div>
            <div className="mt-4 border-t border-gray-100 pt-4">
              <p className="text-caption uppercase tracking-wide text-primary-muted">Enabled brands</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {detail.brands.length === 0 ? (
                  <span className="text-body-sm text-primary-muted">No brands enabled yet</span>
                ) : (
                  detail.brands.map((entry) => (
                    <span key={entry.brand.id} className={`rounded-full px-2.5 py-1 text-caption font-semibold ${entry.brand.active ? 'bg-primary-surface text-primary-accent' : 'bg-gray-100 text-primary-muted line-through'}`}>
                      {entry.brand.name}
                    </span>
                  ))
                )}
              </div>
            </div>
            {detail.rejectionReason && (
              <div className="mt-4">
                <Notice tone="error"><span className="font-semibold">Rejection reason:</span> {detail.rejectionReason}</Notice>
              </div>
            )}
            {detail.infoRequestNote && (
              <div className="mt-4">
                <Notice tone="warn">
                  <span className="font-semibold">Additional information requested {formatDateTime(detail.infoRequestedAt)}:</span> {detail.infoRequestNote}
                </Notice>
              </div>
            )}
            {detail.user && (
              <div className="mt-4 rounded-lg border border-gray-200 bg-primary-sand p-3 text-body-sm">
                <p className="font-semibold text-primary-text">Vendor Admin account</p>
                <p className="mt-0.5 text-primary-muted">
                  {detail.user.email} · role {detail.user.role} · status {detail.user.status} · created {formatDate(detail.user.createdAt)}
                </p>
              </div>
            )}
          </Card>

          <Card
            title={`Submitted vehicles (${detail.vehicleCounts.total})`}
            actions={
              <div className="flex flex-wrap gap-1.5 text-caption">
                <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">Pending {detail.vehicleCounts.pending}</span>
                <span className="rounded-full bg-lime px-2 py-0.5 font-semibold text-black">Approved {detail.vehicleCounts.approved}</span>
                <span className="rounded-full bg-orange-100 px-2 py-0.5 font-semibold text-orange-900">Correction {detail.vehicleCounts.requiresCorrection}</span>
                <span className="rounded-full bg-red-100 px-2 py-0.5 font-semibold text-red-800">Rejected {detail.vehicleCounts.rejected}</span>
              </div>
            }
          >
            {detail.vehicles.length === 0 ? (
              <p className="text-body-sm text-primary-muted">This vendor has not submitted any vehicles yet.</p>
            ) : (
              <div className="-mx-5 overflow-x-auto px-5">
                <table className="w-full min-w-[560px] text-left text-body-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-caption uppercase tracking-wide text-primary-muted">
                      <th className="py-2 pr-3 font-semibold">Vehicle</th>
                      <th className="px-3 py-2 font-semibold">Registration No.</th>
                      <th className="px-3 py-2 font-semibold">Submitted</th>
                      <th className="px-3 py-2 font-semibold">Status</th>
                      <th className="py-2 pl-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {detail.vehicles.map((vehicle) => (
                      <tr key={vehicle.id}>
                        <td className="py-2.5 pr-3 font-semibold text-primary-text">
                          {vehicle.year} {vehicle.brand.name} {vehicle.model.name}
                          {vehicle.variant ? ` ${vehicle.variant}` : ''}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-caption">{vehicle.registrationNumber || '—'}</td>
                        <td className="px-3 py-2.5 text-primary-muted">{formatDate(vehicle.vendorSubmittedAt)}</td>
                        <td className="px-3 py-2.5"><StatusBadge status={vehicle.vendorApprovalStatus} /></td>
                        <td className="py-2.5 pl-3 text-right">
                          <Link href={`/admin/vendor-vehicles/detail?id=${vehicle.id}`} className="font-semibold text-primary-accent hover:underline">Review →</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          {pendingish && (
            <Card title="Verification & decision">
              <div className="space-y-3">
                {detail.status === 'PENDING' ? (
                  <button type="button" className={`${smallBtn} w-full`} onClick={() => handleSetStatus('UNDER_REVIEW')} disabled={!!busy}>
                    {busy === 'status-UNDER_REVIEW' ? 'Updating…' : 'Mark Under Review'}
                  </button>
                ) : (
                  <button type="button" className={`${smallBtn} w-full`} onClick={() => handleSetStatus('PENDING')} disabled={!!busy}>
                    {busy === 'status-PENDING' ? 'Updating…' : 'Move back to Pending Approval'}
                  </button>
                )}
                <button
                  type="button"
                  className="w-full rounded-lg bg-primary-accent px-3 py-2 text-body-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
                  onClick={() => { setActionError(''); setModal('approve'); }}
                  disabled={!!busy}
                >
                  Approve Vendor…
                </button>
                <button
                  type="button"
                  className="w-full rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-body-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                  onClick={() => { setActionError(''); setModal('reject'); }}
                  disabled={!!busy}
                >
                  Reject Application…
                </button>
                <p className="text-caption text-primary-muted">
                  Approving creates the Vendor Admin account, enables the selected brands and sends the vendor their login details.
                </p>
              </div>
            </Card>
          )}

          {detail.status === 'REJECTED' && (
            <Card title="Reconsider application">
              <p className="text-body-sm text-primary-muted">
                This application was rejected. You can approve it later if the vendor resolves the issue.
              </p>
              <button
                type="button"
                className="mt-3 w-full rounded-lg bg-primary-accent px-3 py-2 text-body-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
                onClick={() => { setActionError(''); setModal('approve'); }}
                disabled={!!busy}
              >
                Approve Vendor…
              </button>
            </Card>
          )}

          {detail.status === 'APPROVED' && (
            <Card title="Vendor Admin account">
              <p className="text-body-sm text-primary-muted">
                Login: <span className="font-mono font-semibold text-primary-text">{detail.email}</span>
              </p>
              <p className="mt-1 text-body-sm text-primary-muted">
                Forgot or lost access? Generate a new temporary password and secure setup link.
              </p>
              <button
                type="button"
                className={`${smallBtn} mt-3 w-full`}
                onClick={() => { setActionError(''); setModal('reset'); }}
                disabled={!!busy}
              >
                Reset Vendor Password…
              </button>
            </Card>
          )}

          <Card title="Brands enabled for vendor">
            <BrandPicker brands={brands} selected={selectedBrands} onToggle={toggleBrand} disabled={!!busy} />
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-caption text-primary-muted">{selectedBrands.length} selected</span>
              <button type="button" className={smallBtn} onClick={handleSaveBrands} disabled={!!busy}>
                {busy === 'brands' ? 'Saving…' : 'Save Brand Access'}
              </button>
            </div>
            <p className="mt-2 text-caption text-primary-muted">
              Vendors can only add vehicles for these makes. New makes are never created by vendors; they must contact the Master Admin.
            </p>
          </Card>

          {pendingish && (
            <Card title="Request additional information">
              <form onSubmit={handleRequestInfo} className="space-y-3">
                <Field label="Message to vendor" required hint="Emailed to the vendor. The vendor status moves to Under Review.">
                  <textarea className={`${inputClass} min-h-[84px]`} maxLength={2000} value={infoNote} onChange={(event) => { setInfoNote(event.target.value); setActionError(''); }} disabled={!!busy} placeholder="e.g. Please share a clear copy of your GST certificate and dealership authorisation letter." />
                </Field>
                <button type="submit" className={smallBtn} disabled={!!busy || infoNote.trim().length < 5}>
                  {busy === 'info' ? 'Sending…' : 'Send Information Request'}
                </button>
              </form>
            </Card>
          )}

          <Card title="Internal remarks">
            <form onSubmit={handleSaveRemarks} className="space-y-3">
              <Field label="Admin-only notes" hint="Never shown to the vendor.">
                <textarea className={`${inputClass} min-h-[84px]`} maxLength={2000} value={remarks} onChange={(event) => setRemarks(event.target.value)} disabled={!!busy} placeholder="Call notes, document verification details…" />
              </Field>
              <button type="submit" className={smallBtn} disabled={!!busy}>
                {busy === 'remarks' ? 'Saving…' : 'Save Remarks'}
              </button>
            </form>
          </Card>
        </div>
      </div>

      {modal === 'approve' && (
        <Modal title="Approve vendor" onClose={() => { if (busy !== 'approve') { setModal(null); setActionError(''); } }}>
          <div className="space-y-4">
            <p className="text-body-sm text-primary-muted">
              Approving <span className="font-semibold text-primary-text">{detail.businessName}</span> creates the Vendor Admin login
              for <span className="font-mono font-semibold text-primary-text">{detail.email}</span>. Select at least one active brand the vendor may list.
            </p>
            {(detail.requestedBrands ?? []).length > 0 && (
              <p className="text-body-sm text-primary-muted">
                <span className="font-semibold text-primary-text">Car make requested by vendor:</span>{' '}
                {(detail.requestedBrands ?? []).map((brand) => brand.name).join(', ')}. Active requested makes are pre-selected below — adjust the selection before approving.
              </p>
            )}
            {actionError && <Notice tone="error">{actionError}</Notice>}
            <div>
              <p className="mb-1.5 text-caption font-medium text-primary-text">Brands to enable <span className="text-red-600">*</span></p>
              <BrandPicker brands={brands} selected={selectedBrands} onToggle={toggleBrand} disabled={busy === 'approve'} />
              <p className="mt-1.5 text-caption text-primary-muted">{selectedActiveCount} active brand{selectedActiveCount === 1 ? '' : 's'} selected</p>
            </div>
            <Field label="Approval note (optional)" hint="Stored in the audit log; not emailed.">
              <textarea className={`${inputClass} min-h-[64px]`} maxLength={1000} value={approveNote} onChange={(event) => setApproveNote(event.target.value)} disabled={busy === 'approve'} />
            </Field>
            <div className="flex justify-end gap-2">
              <button type="button" className={smallBtn} onClick={() => { setModal(null); setActionError(''); }} disabled={busy === 'approve'}>Cancel</button>
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-lg bg-primary-accent px-4 py-2 text-body-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
                onClick={submitApprove}
                disabled={busy === 'approve' || selectedActiveCount === 0}
              >
                {busy === 'approve' ? 'Approving…' : 'Approve & Create Vendor Account'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {modal === 'reject' && (
        <Modal title="Reject vendor application" onClose={() => { if (busy !== 'reject') { setModal(null); setActionError(''); } }}>
          <div className="space-y-4">
            {actionError && <Notice tone="error">{actionError}</Notice>}
            <Field label="Rejection reason" required hint="Included in the rejection email sent to the vendor.">
              <textarea className={`${inputClass} min-h-[96px]`} maxLength={1000} value={rejectReason} onChange={(event) => { setRejectReason(event.target.value); setActionError(''); }} disabled={busy === 'reject'} placeholder="e.g. GST number could not be verified." />
            </Field>
            <div className="flex justify-end gap-2">
              <button type="button" className={smallBtn} onClick={() => { setModal(null); setActionError(''); }} disabled={busy === 'reject'}>Cancel</button>
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-lg bg-[#E10600] px-4 py-2 text-body-sm font-semibold text-white hover:bg-[#c20500] disabled:opacity-50"
                onClick={submitReject}
                disabled={busy === 'reject' || rejectReason.trim().length < 3}
              >
                {busy === 'reject' ? 'Rejecting…' : 'Reject & Notify Vendor'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {modal === 'reset' && (
        <Modal title="Reset vendor password" onClose={() => { if (busy !== 'reset') { setModal(null); setActionError(''); } }}>
          <div className="space-y-4">
            {actionError && <Notice tone="error">{actionError}</Notice>}
            <p className="text-body-sm text-primary-muted">
              A new temporary password and a secure password setup link (valid for 2 hours) will be generated for{' '}
              <span className="font-mono font-semibold text-primary-text">{detail.email}</span>. The current password stops working immediately.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className={smallBtn} onClick={() => { setModal(null); setActionError(''); }} disabled={busy === 'reset'}>Cancel</button>
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-lg bg-primary-accent px-4 py-2 text-body-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
                onClick={submitReset}
                disabled={busy === 'reset'}
              >
                {busy === 'reset' ? 'Resetting…' : 'Reset Password'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
