'use client';

import { FormEvent, ReactNode, Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { api, assetUrl } from '@/lib/api-client';
import { Card, Field, Notice, inputClass, smallBtn } from '@/components/configurator/admin-ui';
import { StatusBadge } from '@/components/vendor/StatusBadge';
import { formatDateTime, formatInr } from '@/components/vendor/types';

const FUEL_TYPES = ['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid', 'LPG'];
const TRANSMISSIONS = ['Manual', 'Automatic', 'AMT', 'CVT', 'DCT'];
const CATEGORIES = ['Hatchback', 'Sedan', 'SUV', 'MUV', 'MPV', 'Coupe', 'Convertible', 'Pickup', 'Van'];
const REG_RE = /^[A-Z0-9][A-Z0-9 -]{3,19}$/;

type AdminVehicleDetail = {
  id: string;
  slug: string;
  variant: string | null;
  year: number;
  registrationNumber: string | null;
  seatingCapacity: number | null;
  fuelType: string | null;
  transmission: string | null;
  category: string | null;
  colour: string | null;
  price: number;
  currency: string;
  description: string | null;
  vendorApprovalStatus: string | null;
  vendorReviewNote: string | null;
  vendorSubmittedAt: string | null;
  vendorAvailable: boolean;
  publicationStatus: string;
  status: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  brand: { id: string; name: string };
  model: { id: string; name: string };
  images: { id: string; url: string; alt: string | null; isPrimary: boolean; order: number }[];
  features: { id: string; name: string }[];
  vendor: {
    id: string; registrationId: string; businessName: string; contactPerson: string;
    email: string; mobile: string; gstNumber: string; city: string; state: string; status: string;
  };
};

type ActionResponse = AdminVehicleDetail & {
  message?: string;
  emailSent?: boolean;
  emailSkipped?: boolean;
  emailError?: string | null;
};

type EditForm = {
  variant: string;
  year: string;
  registrationNumber: string;
  fuelType: string;
  transmission: string;
  category: string;
  seatingCapacity: string;
  colour: string;
  price: string;
  description: string;
  availability: boolean;
};

type ModalKind = 'approve' | 'reject' | 'correction' | null;

function emailLine(result: { emailSent?: boolean; emailSkipped?: boolean; emailError?: string | null }) {
  if (result.emailSent) return 'Notification email sent to the vendor.';
  if (result.emailSkipped) return 'Email not sent — SMTP is not configured, so share the outcome with the vendor if needed.';
  if (result.emailError) return `Email failed: ${result.emailError}`;
  return '';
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

export default function AdminVendorVehicleDetailPage() {
  return (
    <Suspense fallback={<p className="py-8 text-body-sm text-primary-muted">Loading vehicle…</p>}>
      <VehicleDetailContent />
    </Suspense>
  );
}

function VehicleDetailContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id') ?? '';
  const { token } = useAuth();
  const [detail, setDetail] = useState<AdminVehicleDetail | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState<EditForm | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof EditForm, string>>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [noticeTone, setNoticeTone] = useState<'success' | 'warn'>('success');
  const [busy, setBusy] = useState('');
  const [modal, setModal] = useState<ModalKind>(null);
  const [modalText, setModalText] = useState('');
  const [modalError, setModalError] = useState('');

  const fillForm = (data: AdminVehicleDetail) => {
    setForm({
      variant: data.variant ?? '',
      year: String(data.year),
      registrationNumber: data.registrationNumber ?? '',
      fuelType: data.fuelType ?? FUEL_TYPES[0],
      transmission: data.transmission ?? TRANSMISSIONS[0],
      category: data.category ?? CATEGORIES[0],
      seatingCapacity: data.seatingCapacity ? String(data.seatingCapacity) : '',
      colour: data.colour ?? '',
      price: String(data.price ?? ''),
      description: data.description ?? '',
      availability: data.vendorAvailable !== false,
    });
  };

  const load = useCallback(async () => {
    if (!token || !id) {
      setLoading(false);
      if (!id) setError('No vehicle selected. Open a submission from Vehicle Verification.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await api.get<AdminVehicleDetail>(`/admin/vendor-vehicles/${id}`, token);
      setDetail(response);
      fillForm(response);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load the vehicle submission.');
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    load();
  }, [load]);

  function showNotice(message: string, tone: 'success' | 'warn') {
    setNotice(message);
    setNoticeTone(tone);
  }

  async function markUnderReview() {
    if (!token || !detail) return;
    setBusy('under-review');
    setActionError('');
    setNotice('');
    try {
      const response = await api.post<AdminVehicleDetail>(`/admin/vendor-vehicles/${detail.id}/under-review`, {}, token);
      setDetail(response);
      showNotice('Vehicle marked as Under Review.', 'success');
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Could not update the status.');
    } finally {
      setBusy('');
    }
  }

  function openModal(kind: Exclude<ModalKind, null>) {
    setModal(kind);
    setModalText('');
    setModalError('');
    setActionError('');
  }

  async function submitModal() {
    if (!token || !detail || !modal) return;
    const text = modalText.trim();
    if (modal === 'reject' && text.length < 3) {
      setModalError('Give the vendor a clear rejection reason (at least 3 characters).');
      return;
    }
    if (modal === 'correction' && text.length < 3) {
      setModalError('Describe the corrections the vendor needs to make (at least 3 characters).');
      return;
    }
    const endpoint = modal === 'approve' ? 'approve' : modal === 'reject' ? 'reject' : 'request-correction';
    const body = modal === 'approve' ? (text ? { note: text } : {}) : { reason: text };
    setBusy(modal);
    setModalError('');
    try {
      const response = await api.post<ActionResponse>(`/admin/vendor-vehicles/${detail.id}/${endpoint}`, body, token);
      setDetail(response);
      fillForm(response);
      const fallback = modal === 'approve' ? 'Vehicle approved.' : modal === 'reject' ? 'Vehicle rejected.' : 'Correction request sent.';
      showNotice(`${response.message ?? fallback} ${emailLine(response)}`.trim(), response.emailSent ? 'success' : 'warn');
      setModal(null);
      setModalText('');
    } catch (cause) {
      setModalError(cause instanceof Error ? cause.message : 'Action failed. Please try again.');
    } finally {
      setBusy('');
    }
  }

  const updateForm = <K extends keyof EditForm>(key: K, value: EditForm[K]) => {
    setForm((current) => (current ? { ...current, [key]: value } : current));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setActionError('');
  };

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !detail || !form) return;
    const next: Partial<Record<keyof EditForm, string>> = {};
    if (form.variant.trim().length < 1) next.variant = 'Enter the variant.';
    const year = Number(form.year);
    if (!Number.isInteger(year) || year < 1950 || year > 2100) next.year = 'Enter a valid year.';
    const reg = form.registrationNumber.trim().toUpperCase();
    if (!REG_RE.test(reg)) next.registrationNumber = 'Enter a valid registration number (e.g. TN 01 AB 1234).';
    if (form.seatingCapacity.trim()) {
      const seats = Number(form.seatingCapacity);
      if (!Number.isInteger(seats) || seats < 2 || seats > 12) next.seatingCapacity = 'Seating must be between 2 and 12.';
    }
    if (form.colour.trim().length < 2) next.colour = 'Enter the vehicle colour.';
    const price = Number(form.price);
    if (!Number.isInteger(price) || price < 1) next.price = 'Enter a valid price in whole rupees.';
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setActionError('Please fix the highlighted fields.');
      return;
    }
    setBusy('edit');
    setActionError('');
    setNotice('');
    try {
      const payload = {
        variant: form.variant.trim(),
        year,
        registrationNumber: reg,
        fuelType: form.fuelType,
        transmission: form.transmission,
        category: form.category,
        ...(form.seatingCapacity.trim() ? { seatingCapacity: Number(form.seatingCapacity) } : {}),
        colour: form.colour.trim(),
        price,
        description: form.description.trim(),
        availability: form.availability,
      };
      const response = await api.put<AdminVehicleDetail>(`/admin/vendor-vehicles/${detail.id}`, payload, token);
      setDetail(response);
      fillForm(response);
      setEditOpen(false);
      showNotice('Vehicle details updated.', 'success');
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Could not update the vehicle.');
    } finally {
      setBusy('');
    }
  }

  if (loading && !detail) return <p className="py-8 text-body-sm text-primary-muted">Loading vehicle submission…</p>;
  if (error) {
    return (
      <div className="space-y-4">
        <Notice tone="error">{error}</Notice>
        <Link href="/admin/vendor-vehicles" className={smallBtn}>← Back to Vehicle Verification</Link>
      </div>
    );
  }
  if (!detail) return null;

  const status = detail.vendorApprovalStatus ?? 'PENDING';
  const isApproved = status === 'APPROVED';
  const isPublished = detail.publicationStatus === 'PUBLISHED';
  const title = [detail.year, detail.brand.name, detail.model.name, detail.variant].filter(Boolean).join(' ');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/admin/vendor-vehicles" className="text-body-sm font-semibold text-primary-accent hover:underline">← Vehicle Verification</Link>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 text-heading-md font-heading font-bold text-primary-text">
            {title} <StatusBadge status={status} />
          </h1>
          <p className="mt-1 text-body-sm text-primary-muted">
            Vehicle ID <span className="font-mono font-semibold text-primary-text">{detail.id}</span> · Submitted {formatDateTime(detail.vendorSubmittedAt)}
          </p>
        </div>
        {isApproved && isPublished && (
          <a href={`/configurator?vehicle=${encodeURIComponent(detail.slug)}`} target="_blank" rel="noreferrer" className={smallBtn}>
            View on customer site ↗
          </a>
        )}
      </div>

      {notice && <Notice tone={noticeTone}>{notice}</Notice>}
      {actionError && <Notice tone="error">{actionError}</Notice>}

      {status === 'REQUIRES_CORRECTION' && detail.vendorReviewNote && (
        <Notice tone="warn">
          <span className="font-semibold">Correction requested from vendor:</span> {detail.vendorReviewNote}
        </Notice>
      )}
      {status === 'REJECTED' && detail.vendorReviewNote && (
        <Notice tone="error">
          <span className="font-semibold">Rejection reason:</span> {detail.vendorReviewNote}
        </Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-6">
          <Card title="Vehicle details">
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ['Make', detail.brand.name],
                ['Model', detail.model.name],
                ['Variant', detail.variant || '—'],
                ['Manufacturing Year', String(detail.year)],
                ['Registration Number', detail.registrationNumber || '—'],
                ['Fuel Type', detail.fuelType || '—'],
                ['Transmission', detail.transmission || '—'],
                ['Vehicle Category', detail.category || '—'],
                ['Seating Capacity', detail.seatingCapacity ? String(detail.seatingCapacity) : '—'],
                ['Vehicle Colour', detail.colour || '—'],
                ['Price (₹)', formatInr(detail.price)],
                ['Availability', detail.vendorAvailable ? 'Available' : 'Not available'],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-caption uppercase tracking-wide text-primary-muted">{label}</dt>
                  <dd className="mt-0.5 break-words text-body-sm font-medium text-primary-text">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 border-t border-gray-100 pt-4">
              <p className="text-caption uppercase tracking-wide text-primary-muted">Description</p>
              <p className="mt-1 whitespace-pre-line text-body-sm text-primary-text">{detail.description || 'No description provided.'}</p>
            </div>
            <div className="mt-4 grid gap-2 border-t border-gray-100 pt-4 text-body-sm sm:grid-cols-3">
              <p><span className="text-primary-muted">Publication:</span> <span className="font-semibold text-primary-text">{detail.publicationStatus}</span></p>
              <p><span className="text-primary-muted">Inventory status:</span> <span className="font-semibold text-primary-text">{detail.status}</span></p>
              <p><span className="text-primary-muted">Published at:</span> <span className="font-semibold text-primary-text">{detail.publishedAt ? formatDateTime(detail.publishedAt) : '—'}</span></p>
            </div>
          </Card>

          <Card title={`Vehicle images (${detail.images.length})`}>
            {detail.images.length === 0 ? (
              <Notice tone="warn">The vendor has not uploaded any images for this vehicle. Request a correction before approving.</Notice>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {detail.images.map((image) => {
                  const src = assetUrl(image.url);
                  return (
                    <a key={image.id} href={src ?? '#'} target="_blank" rel="noreferrer" className="group relative block overflow-hidden rounded-lg border border-gray-200 bg-gray-50" title="Open full image">
                      {src && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt={image.alt ?? ''} className="aspect-[4/3] w-full object-cover transition-transform group-hover:scale-[1.02]" />
                      )}
                      {image.isPrimary && (
                        <span className="absolute left-2 top-2 rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold uppercase text-black">Cover</span>
                      )}
                    </a>
                  );
                })}
              </div>
            )}
          </Card>

          {editOpen && form && (
            <Card
              title="Edit vehicle details"
              actions={<button type="button" className={smallBtn} onClick={() => { setEditOpen(false); fillForm(detail); setErrors({}); }} disabled={busy === 'edit'}>Close</button>}
            >
              <form onSubmit={saveEdit} noValidate className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Field label="Variant" required>
                    <input className={inputClass} value={form.variant} maxLength={80} onChange={(e) => updateForm('variant', e.target.value)} disabled={busy === 'edit'} />
                    {errors.variant && <span className="mt-1 block text-caption text-red-600">{errors.variant}</span>}
                  </Field>
                  <Field label="Manufacturing Year" required>
                    <input className={inputClass} type="number" min={1950} max={2100} value={form.year} onChange={(e) => updateForm('year', e.target.value)} disabled={busy === 'edit'} />
                    {errors.year && <span className="mt-1 block text-caption text-red-600">{errors.year}</span>}
                  </Field>
                  <Field label="Registration Number" required>
                    <input className={`${inputClass} uppercase`} value={form.registrationNumber} maxLength={20} onChange={(e) => updateForm('registrationNumber', e.target.value.toUpperCase())} disabled={busy === 'edit'} />
                    {errors.registrationNumber && <span className="mt-1 block text-caption text-red-600">{errors.registrationNumber}</span>}
                  </Field>
                  <Field label="Fuel Type" required>
                    <select className={inputClass} value={form.fuelType} onChange={(e) => updateForm('fuelType', e.target.value)} disabled={busy === 'edit'}>
                      {[...new Set([form.fuelType, ...FUEL_TYPES].filter(Boolean))].map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </Field>
                  <Field label="Transmission" required>
                    <select className={inputClass} value={form.transmission} onChange={(e) => updateForm('transmission', e.target.value)} disabled={busy === 'edit'}>
                      {[...new Set([form.transmission, ...TRANSMISSIONS].filter(Boolean))].map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </Field>
                  <Field label="Vehicle Category" required>
                    <select className={inputClass} value={form.category} onChange={(e) => updateForm('category', e.target.value)} disabled={busy === 'edit'}>
                      {[...new Set([form.category, ...CATEGORIES].filter(Boolean))].map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </Field>
                  <Field label="Seating Capacity">
                    <input className={inputClass} type="number" min={2} max={12} value={form.seatingCapacity} onChange={(e) => updateForm('seatingCapacity', e.target.value)} disabled={busy === 'edit'} />
                    {errors.seatingCapacity && <span className="mt-1 block text-caption text-red-600">{errors.seatingCapacity}</span>}
                  </Field>
                  <Field label="Vehicle Colour" required>
                    <input className={inputClass} value={form.colour} maxLength={40} onChange={(e) => updateForm('colour', e.target.value)} disabled={busy === 'edit'} />
                    {errors.colour && <span className="mt-1 block text-caption text-red-600">{errors.colour}</span>}
                  </Field>
                  <Field label="Price (₹)" required>
                    <input className={inputClass} type="number" min={1} step={1} value={form.price} onChange={(e) => updateForm('price', e.target.value)} disabled={busy === 'edit'} />
                    {errors.price && <span className="mt-1 block text-caption text-red-600">{errors.price}</span>}
                  </Field>
                </div>
                <Field label="Description">
                  <textarea className={`${inputClass} min-h-[84px]`} maxLength={4000} value={form.description} onChange={(e) => updateForm('description', e.target.value)} disabled={busy === 'edit'} />
                </Field>
                <label className="flex items-center gap-2 text-body-sm text-primary-text">
                  <input type="checkbox" className="h-4 w-4 accent-primary-accent" checked={form.availability} onChange={(e) => updateForm('availability', e.target.checked)} disabled={busy === 'edit'} />
                  Vehicle is available (approved + available vehicles are published on the customer website)
                </label>
                <div className="flex justify-end gap-2">
                  <button type="button" className={smallBtn} onClick={() => { setEditOpen(false); fillForm(detail); setErrors({}); }} disabled={busy === 'edit'}>Cancel</button>
                  <button type="submit" className="inline-flex items-center justify-center rounded-lg bg-primary-accent px-4 py-2 text-body-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50" disabled={busy === 'edit'}>
                    {busy === 'edit' ? 'Saving…' : 'Save Details'}
                  </button>
                </div>
              </form>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card title="Verification & approval">
            <div className="space-y-2.5">
              {status === 'PENDING' && (
                <button type="button" className={`${smallBtn} w-full`} onClick={markUnderReview} disabled={!!busy}>
                  {busy === 'under-review' ? 'Updating…' : 'Mark Under Review'}
                </button>
              )}
              <button
                type="button"
                className="w-full rounded-lg bg-primary-accent px-3 py-2 text-body-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
                onClick={() => openModal('approve')}
                disabled={!!busy || isApproved}
              >
                {isApproved ? 'Vehicle Approved' : 'Approve Vehicle…'}
              </button>
              {!isApproved && (
                <>
                  <button
                    type="button"
                    className="w-full rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-body-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                    onClick={() => openModal('correction')}
                    disabled={!!busy}
                  >
                    Request Correction…
                  </button>
                  <button
                    type="button"
                    className="w-full rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-body-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                    onClick={() => openModal('reject')}
                    disabled={!!busy}
                  >
                    Reject Vehicle…
                  </button>
                </>
              )}
              <button
                type="button"
                className={`${smallBtn} w-full`}
                onClick={() => { setEditOpen((value) => !value); setActionError(''); fillForm(detail); setErrors({}); }}
                disabled={!!busy}
              >
                {editOpen ? 'Close Edit Form' : 'Edit / Correct Vehicle Details'}
              </button>
            </div>
            <p className="mt-3 text-caption text-primary-muted">
              {isApproved
                ? isPublished
                  ? 'This vehicle is approved and live on the customer website.'
                  : 'Approved, but kept off the customer website because the vendor marked it not available.'
                : 'Approving publishes the vehicle on the PrimeDrive4U customer website when it is marked available. Vendors cannot approve their own vehicles.'}
            </p>
          </Card>

          <Card title="Submitted by vendor">
            <dl className="space-y-2.5 text-body-sm">
              <div>
                <dt className="text-caption uppercase tracking-wide text-primary-muted">Business Name</dt>
                <dd className="mt-0.5 font-semibold text-primary-text">{detail.vendor.businessName}</dd>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-caption uppercase tracking-wide text-primary-muted">Vendor ID</dt>
                  <dd className="mt-0.5 font-mono text-caption font-semibold text-primary-text">{detail.vendor.registrationId}</dd>
                </div>
                <div>
                  <dt className="text-caption uppercase tracking-wide text-primary-muted">Vendor status</dt>
                  <dd className="mt-1"><StatusBadge status={detail.vendor.status} /></dd>
                </div>
              </div>
              <div>
                <dt className="text-caption uppercase tracking-wide text-primary-muted">Contact Person</dt>
                <dd className="mt-0.5 text-primary-text">{detail.vendor.contactPerson}</dd>
              </div>
              <div>
                <dt className="text-caption uppercase tracking-wide text-primary-muted">Email / Mobile</dt>
                <dd className="mt-0.5 break-all text-primary-text">{detail.vendor.email} · {detail.vendor.mobile}</dd>
              </div>
              <div>
                <dt className="text-caption uppercase tracking-wide text-primary-muted">GST Number</dt>
                <dd className="mt-0.5 font-mono text-caption text-primary-text">{detail.vendor.gstNumber}</dd>
              </div>
              <div>
                <dt className="text-caption uppercase tracking-wide text-primary-muted">Location</dt>
                <dd className="mt-0.5 text-primary-text">{detail.vendor.city}, {detail.vendor.state}</dd>
              </div>
            </dl>
            <Link href={`/admin/vendors/detail?id=${detail.vendor.id}`} className={`${smallBtn} mt-4 w-full`}>
              Open Vendor Profile →
            </Link>
          </Card>
        </div>
      </div>

      {modal && (
        <Modal
          title={modal === 'approve' ? 'Approve vehicle' : modal === 'reject' ? 'Reject vehicle' : 'Request correction'}
          onClose={() => { if (!busy) { setModal(null); setModalError(''); } }}
        >
          <div className="space-y-4">
            {modal === 'approve' && (
              <p className="text-body-sm text-primary-muted">
                Approving <span className="font-semibold text-primary-text">{title}</span> from{' '}
                <span className="font-semibold text-primary-text">{detail.vendor.businessName}</span>{' '}
                will publish it on the PrimeDrive4U customer website.
                {!detail.vendorAvailable && ' The vendor marked this vehicle as not available, so it will be approved but kept off the website until marked available.'}
              </p>
            )}
            {modal === 'reject' && (
              <p className="text-body-sm text-primary-muted">
                Rejecting blocks this vehicle from the website and emails the vendor your reason. The vendor can correct the details and resubmit.
              </p>
            )}
            {modal === 'correction' && (
              <p className="text-body-sm text-primary-muted">
                The vehicle moves to Requires Correction, stays off the website, and the vendor is emailed your note so they can fix and resubmit it.
              </p>
            )}
            {modalError && <Notice tone="error">{modalError}</Notice>}
            <Field
              label={modal === 'approve' ? 'Approval note (optional)' : modal === 'reject' ? 'Rejection reason' : 'Corrections required'}
              required={modal !== 'approve'}
              hint={modal === 'approve' ? 'Stored in the audit log; not emailed.' : 'Included in the email sent to the vendor.'}
            >
              <textarea
                className={`${inputClass} min-h-[96px]`}
                maxLength={1000}
                value={modalText}
                onChange={(event) => { setModalText(event.target.value); setModalError(''); }}
                disabled={!!busy}
                placeholder={modal === 'reject' ? 'e.g. Photos do not match the registration number.' : modal === 'correction' ? 'e.g. Upload clear front and rear photos; correct the variant name.' : 'Optional internal note…'}
              />
            </Field>
            <div className="flex justify-end gap-2">
              <button type="button" className={smallBtn} onClick={() => { setModal(null); setModalError(''); }} disabled={!!busy}>Cancel</button>
              <button
                type="button"
                className={
                  modal === 'reject'
                    ? 'inline-flex items-center justify-center rounded-lg bg-[#E10600] px-4 py-2 text-body-sm font-semibold text-white hover:bg-[#c20500] disabled:opacity-50'
                    : modal === 'correction'
                      ? 'inline-flex items-center justify-center rounded-lg bg-amber-500 px-4 py-2 text-body-sm font-semibold text-black hover:bg-amber-400 disabled:opacity-50'
                      : 'inline-flex items-center justify-center rounded-lg bg-primary-accent px-4 py-2 text-body-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50'
                }
                onClick={submitModal}
                disabled={!!busy || (modal !== 'approve' && modalText.trim().length < 3)}
              >
                {busy === modal
                  ? 'Working…'
                  : modal === 'approve'
                    ? 'Approve & Publish'
                    : modal === 'reject'
                      ? 'Reject & Notify Vendor'
                      : 'Send Correction Request'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
