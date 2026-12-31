'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api-client';
import { Field, Notice, inputClass } from '@/components/configurator/admin-ui';
import { StatusBadge } from '@/components/vendor/StatusBadge';
import { PasswordInput } from '@/components/PasswordInput';
import { useAuth } from '@/contexts/AuthContext';

type BrandChoice = { id: string; name: string; active?: boolean };

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi',
  'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];

const GST_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PIN_RE = /^[1-9][0-9]{5}$/;
const MOBILE_RE = /^[6-9][0-9]{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY_FORM = {
  businessName: '',
  contactPerson: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  gstNumber: '',
  mobile: '',
  email: '',
  password: '',
  brandId: '',
  termsAccepted: false,
};

type FormState = typeof EMPTY_FORM;

type Success = { registrationId: string; status: string; message: string; emailSent: boolean };
type Application = {
  id: string;
  businessName: string;
  email: string;
  status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  rejectionReason: string | null;
  createdAt: string;
};

/** What each outcome means to the applicant, and what they do about it. */
const APPLICATION_STATE: Record<
  Application['status'],
  { heading: string; detail: string; canReapply: boolean }
> = {
  PENDING: {
    heading: 'Your application is with us',
    detail:
      'The Master Admin team is checking your business details, GST number and the car make you asked for. You will be emailed as soon as that is done.',
    canReapply: false,
  },
  UNDER_REVIEW: {
    heading: 'Your application is being reviewed',
    detail:
      'Someone is looking at your application now. You will be emailed once a decision is made.',
    canReapply: false,
  },
  APPROVED: {
    heading: 'You are an approved vendor',
    detail:
      'Your Vendor Admin account is active. Sign in to add vehicles and manage your stock.',
    canReapply: false,
  },
  REJECTED: {
    heading: 'This application was not approved',
    detail: 'You can apply again with corrected details.',
    canReapply: true,
  },
};

export default function VendorRegistrationPage() {
  const { user, token, isLoading: authLoading } = useAuth();

  // Someone who already applied should see where that application stands,
  // not a blank form they would fill in a second time.
  const [application, setApplication] = useState<Application | null>(null);
  const [applicationChecked, setApplicationChecked] = useState(false);
  const [reapplying, setReapplying] = useState(false);
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setApplicationChecked(true);
      return;
    }
    let active = true;
    api
      .get<Application | null>('/vendors/my-application', token ?? undefined)
      .then((found) => {
        if (active) setApplication(found ?? null);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setApplicationChecked(true);
      });
    return () => {
      active = false;
    };
  }, [authLoading, user, token]);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Success | null>(null);
  const [brandOptions, setBrandOptions] = useState<BrandChoice[]>([]);
  const [brandsLoading, setBrandsLoading] = useState(true);
  const [brandsError, setBrandsError] = useState('');

  // Someone signed in has already told us who they are, so the form opens
  // with what we know rather than asking twice. Every field stays editable,
  // and what is typed is never overwritten: a business address is often not
  // the address the account was opened with, and that is allowed.
  useEffect(() => {
    if (!user) return;
    setForm((current) => ({
      ...current,
      email: current.email || user.email || '',
      contactPerson: current.contactPerson || user.name || '',
      mobile: current.mobile || user.phone || '',
    }));
  }, [user]);

  const loadBrands = useCallback(async () => {
    setBrandsLoading(true);
    setBrandsError('');
    try {
      const list = await api.get<BrandChoice[]>('/brands');
      setBrandOptions((Array.isArray(list) ? list : []).filter((brand) => brand.active !== false));
    } catch {
      setBrandsError('Could not load the list of car makes. Check your connection and try again.');
    } finally {
      setBrandsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBrands();
  }, [loadBrands]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setServerError('');
  };

  const toggleBrand = (brandId: string) => {
    update('brandId', brandId);
  };

  function validate(): boolean {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (form.businessName.trim().length < 2) next.businessName = 'Enter your vendor / business name.';
    if (form.contactPerson.trim().length < 2) next.contactPerson = 'Enter the contact person’s name.';
    if (form.address.trim().length < 5) next.address = 'Enter the complete business address.';
    if (form.city.trim().length < 2) next.city = 'Enter the city.';
    if (!form.state) next.state = 'Select the state.';
    if (!PIN_RE.test(form.pincode.trim())) next.pincode = 'Enter a valid 6-digit PIN code.';
    if (!GST_RE.test(form.gstNumber.replace(/\s+/g, '').toUpperCase())) {
      next.gstNumber = 'Enter a valid 15-character GST number (e.g. 33ABCDE1234F1Z5).';
    }
    if (!MOBILE_RE.test(form.mobile.replace(/\D/g, '').replace(/^91(?=[6-9]\d{9}$)/, ''))) {
      next.mobile = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (!form.brandId) next.brandId = 'Select the car make you want to sell.';
    if (!EMAIL_RE.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (form.password && form.password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (!form.termsAccepted) next.termsAccepted = 'Please accept the Terms & Conditions to continue.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload = {
        businessName: form.businessName.trim(),
        contactPerson: form.contactPerson.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state,
        pincode: form.pincode.trim(),
        gstNumber: form.gstNumber.replace(/\s+/g, '').toUpperCase(),
        mobile: form.mobile.replace(/\D/g, '').replace(/^91(?=[6-9]\d{9}$)/, ''),
        email: form.email.trim().toLowerCase(),
        ...(form.brandId ? { brandId: form.brandId } : {}),
        ...(form.password ? { password: form.password } : {}),
        termsAccepted: true,
      };
      const response = await api.post<Success>('/vendors/register', payload, token ?? undefined);
      setResult(response);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (cause) {
      setServerError(cause instanceof Error ? cause.message : 'Could not submit your registration. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="page-shell min-h-screen bg-primary-bg">
        <div className="container-main max-w-2xl">
          <div className="bg-white rounded-2xl border border-primary-border shadow-sm p-6 sm:p-10 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-primary-surface">
              <svg className="h-8 w-8 text-primary-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-heading-lg font-heading font-bold text-primary-text">Vendor registration submitted</h1>
            <p className="mt-3 text-body-md text-primary-text">{result.message}</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-primary-border bg-primary-sand p-4 text-left">
                <p className="text-caption uppercase tracking-wide text-primary-muted">Vendor Registration ID</p>
                <p className="mt-1 font-mono text-body-md font-bold text-primary-text">{result.registrationId}</p>
              </div>
              <div className="rounded-xl border border-primary-border bg-primary-sand p-4 text-left">
                <p className="text-caption uppercase tracking-wide text-primary-muted">Current Status</p>
                <div className="mt-1.5"><StatusBadge status={result.status} /></div>
              </div>
            </div>
            {form.brandId && (
              <div className="mt-3 rounded-xl border border-primary-border bg-primary-sand p-4 text-left">
                <p className="text-caption uppercase tracking-wide text-primary-muted">Car make requested</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-primary-surface px-2.5 py-1 text-caption font-semibold text-primary-accent">
                    {brandOptions.find((brand) => brand.id === form.brandId)?.name ?? 'Selected make'}
                  </span>
                </div>
              </div>
            )}
            <ol className="mt-6 space-y-2 text-left text-body-sm text-primary-muted">
              <li><span className="font-semibold text-primary-text">1.</span> Our Master Admin team verifies your business details, GST number and the car make you requested.</li>
              <li><span className="font-semibold text-primary-text">2.</span> Once approved, your Vendor Admin login credentials are sent to <span className="font-semibold text-primary-text">{form.email.trim().toLowerCase()}</span>.</li>
              <li><span className="font-semibold text-primary-text">3.</span> Sign in to add your vehicles for approval.</li>
            </ol>
            {!result.emailSent && (
              <div className="mt-5 text-left">
                <Notice tone="info">A confirmation email will arrive once our email service is enabled. Keep your Vendor Registration ID safe — you will need it when contacting the Master Admin team.</Notice>
              </div>
            )}
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/vendor/login" className="btn-primary">Vendor Admin Login</Link>
              <Link href="/" className="btn-secondary">Back to Home</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell min-h-screen bg-primary-bg">
      <div className="container-main max-w-3xl">
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary-surface px-4 py-1.5 text-caption font-semibold uppercase tracking-wide text-primary-accent">
            PrimeDrive4U Partner Network
          </span>
          <h1 className="mt-4 font-heading text-display-md font-bold text-primary-text">Become a Vendor</h1>
          <p className="mx-auto mt-3 max-w-xl text-body-md text-primary-muted">
            Register your dealership or vehicle business with PrimeDrive4U. Our Master Admin team verifies every application
            before your Vendor Admin account is created.
          </p>
        </div>

        {authLoading || (user && !applicationChecked) ? (
          <p className="mt-8 text-center text-body-sm text-primary-muted">Checking your sign-in…</p>
        ) : user && application && !reapplying ? (
          <div className="mt-8 rounded-2xl border border-primary-border bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-heading text-xl font-bold text-primary-text">
                {APPLICATION_STATE[application.status].heading}
              </h2>
              <StatusBadge status={application.status} />
            </div>
            <p className="mt-3 text-body-sm text-primary-muted">
              {APPLICATION_STATE[application.status].detail}
            </p>

            <dl className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-primary-border bg-primary-sand p-4">
                <dt className="text-caption uppercase tracking-wide text-primary-muted">Business</dt>
                <dd className="mt-1 text-body-md font-bold text-primary-text">{application.businessName}</dd>
              </div>
              <div className="rounded-xl border border-primary-border bg-primary-sand p-4">
                <dt className="text-caption uppercase tracking-wide text-primary-muted">Applied on</dt>
                <dd className="mt-1 text-body-md font-bold text-primary-text">
                  {new Date(application.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </dd>
              </div>
            </dl>

            {application.status === 'REJECTED' && application.rejectionReason && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="text-caption uppercase tracking-wide text-red-700">Reason given</p>
                <p className="mt-1 text-body-sm text-red-800">{application.rejectionReason}</p>
              </div>
            )}

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              {application.status === 'APPROVED' ? (
                <Link href="/vendor/login" className="btn-primary">Vendor Admin Login</Link>
              ) : APPLICATION_STATE[application.status].canReapply ? (
                <button type="button" className="btn-primary" onClick={() => setReapplying(true)}>
                  Apply again
                </button>
              ) : null}
              <Link href="/" className="btn-secondary">Back to Home</Link>
            </div>

            <p className="mt-5 text-caption text-primary-muted">
              Questions about this application? Quote <span className="font-mono font-semibold text-primary-text">{application.id}</span> when you contact us.
            </p>
          </div>
        ) : !user ? (
          <div className="mt-8 space-y-4 rounded-2xl border border-primary-border bg-white p-6 text-center shadow-sm sm:p-8">
            <h2 className="font-heading text-xl font-bold text-primary-text">Sign in to apply</h2>
            <p className="mx-auto max-w-md text-body-sm text-primary-muted">
              Vendor applications are tied to a PrimeDrive4U account, so the Master Admin team can reach you about
              approval and you can track your application. Sign in or create an account, and we will bring you straight
              back here.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link href="/signin?next=/vendors" className="btn-primary">Sign In</Link>
              <Link href="/register?next=/vendors" className="btn-secondary">Create an account</Link>
            </div>
            <p className="text-caption text-primary-muted">
              Already an approved vendor? <Link href="/vendor/login" className="font-semibold text-primary-accent underline">Vendor Admin Login</Link>
            </p>
          </div>
        ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6 rounded-2xl border border-primary-border bg-white p-6 shadow-sm sm:p-8">
          {serverError && <Notice tone="error">{serverError}</Notice>}

          <fieldset className="space-y-4">
            <legend className="text-body-md font-semibold text-primary-text">Business details</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Vendor / Business Name" required>
                <input className={inputClass} value={form.businessName} maxLength={120} autoComplete="organization" placeholder="e.g. Sri Balaji Motors" onChange={(e) => update('businessName', e.target.value)} aria-invalid={!!errors.businessName} />
                {errors.businessName && <span className="mt-1 block text-caption text-red-600">{errors.businessName}</span>}
              </Field>
              <Field label="Contact Person Name" required>
                <input className={inputClass} value={form.contactPerson} maxLength={100} autoComplete="name" placeholder="Full name" onChange={(e) => update('contactPerson', e.target.value)} aria-invalid={!!errors.contactPerson} />
                {errors.contactPerson && <span className="mt-1 block text-caption text-red-600">{errors.contactPerson}</span>}
              </Field>
            </div>
            <Field label="Business Address" required>
              <textarea className={`${inputClass} min-h-[88px]`} value={form.address} maxLength={300} autoComplete="street-address" placeholder="Door no., street, area, landmark" onChange={(e) => update('address', e.target.value)} aria-invalid={!!errors.address} />
              {errors.address && <span className="mt-1 block text-caption text-red-600">{errors.address}</span>}
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="City" required>
                <input className={inputClass} value={form.city} maxLength={80} autoComplete="address-level2" onChange={(e) => update('city', e.target.value)} aria-invalid={!!errors.city} />
                {errors.city && <span className="mt-1 block text-caption text-red-600">{errors.city}</span>}
              </Field>
              <Field label="State" required>
                <select className={inputClass} value={form.state} onChange={(e) => update('state', e.target.value)} aria-invalid={!!errors.state}>
                  <option value="">Select state</option>
                  {INDIAN_STATES.map((state) => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
                {errors.state && <span className="mt-1 block text-caption text-red-600">{errors.state}</span>}
              </Field>
              <Field label="PIN Code" required>
                <input className={inputClass} value={form.pincode} maxLength={6} inputMode="numeric" autoComplete="postal-code" placeholder="600001" onChange={(e) => update('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))} aria-invalid={!!errors.pincode} />
                {errors.pincode && <span className="mt-1 block text-caption text-red-600">{errors.pincode}</span>}
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="GST Number" required hint="15-character GSTIN, e.g. 33ABCDE1234F1Z5">
                <input className={`${inputClass} uppercase`} value={form.gstNumber} maxLength={15} placeholder="33ABCDE1234F1Z5" onChange={(e) => update('gstNumber', e.target.value.toUpperCase())} aria-invalid={!!errors.gstNumber} />
                {errors.gstNumber && <span className="mt-1 block text-caption text-red-600">{errors.gstNumber}</span>}
              </Field>
              <Field label="Mobile Number" required hint="10-digit Indian mobile number">
                <input className={inputClass} value={form.mobile} maxLength={13} inputMode="tel" autoComplete="tel" placeholder="9876543210" onChange={(e) => update('mobile', e.target.value)} aria-invalid={!!errors.mobile} />
                {errors.mobile && <span className="mt-1 block text-caption text-red-600">{errors.mobile}</span>}
              </Field>
            </div>
          </fieldset>

          <fieldset className="space-y-4 border-t border-primary-border pt-6">
            <legend className="text-body-md font-semibold text-primary-text">Car Make You Want to Sell</legend>
            <p className="text-body-sm text-primary-muted">
              Select the car make your business deals in. Our Master Admin team verifies it and enables it on your account
              when approved — once approved, you can add vehicles only under the enabled make.
            </p>
            {brandsLoading ? (
              <p className="text-body-sm text-primary-muted">Loading car makes…</p>
            ) : brandsError ? (
              <Notice tone="error">
                {brandsError}{' '}
                <button type="button" className="font-semibold underline" onClick={loadBrands}>Retry</button>
              </Notice>
            ) : brandOptions.length === 0 ? (
              <Notice tone="warn">No car makes are open for vendor listing right now. Please contact the Master Admin team.</Notice>
            ) : (
              <select
                className={inputClass}
                aria-label="Car Make You Want to Sell"
                value={form.brandId}
                onChange={(e) => toggleBrand(e.target.value)}
                aria-invalid={!!errors.brandId}
              >
                <option value="">Select a car make…</option>
                {brandOptions.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            )}
            {errors.brandId && <span className="block text-caption text-red-600">{errors.brandId}</span>}
          </fieldset>

          <fieldset className="space-y-4 border-t border-primary-border pt-6">
            <legend className="text-body-md font-semibold text-primary-text">Vendor Admin login details</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email Address" required hint="Your Vendor Admin login ID and where approval details are sent.">
                <input className={inputClass} type="email" value={form.email} maxLength={160} autoComplete="email" placeholder="vendor@business.com" onChange={(e) => update('email', e.target.value)} aria-invalid={!!errors.email} />
                {errors.email && <span className="mt-1 block text-caption text-red-600">{errors.email}</span>}
              </Field>
              <Field label="Create a Password (optional)" hint="Minimum 8 characters. Leave blank and the Master Admin team will send you a secure password setup link on approval.">
                <PasswordInput className={inputClass} buttonClassName="text-primary-muted hover:text-primary-text" value={form.password} maxLength={72} autoComplete="new-password" placeholder="At least 8 characters" onChange={(e) => update('password', e.target.value)} aria-invalid={!!errors.password} />
                {errors.password && <span className="mt-1 block text-caption text-red-600">{errors.password}</span>}
              </Field>
            </div>
          </fieldset>

          <div className="border-t border-primary-border pt-6">
            <label className="flex items-start gap-3 text-body-sm text-primary-text">
              <input type="checkbox" className="mt-1 h-4 w-4 accent-primary-accent" checked={form.termsAccepted} onChange={(e) => update('termsAccepted', e.target.checked)} />
              <span>
                I confirm the details above are true and I accept the{' '}
                <Link href="/terms" target="_blank" className="font-semibold text-primary-accent underline">Terms &amp; Conditions</Link>{' '}
                and{' '}
                <Link href="/privacy" target="_blank" className="font-semibold text-primary-accent underline">Privacy Policy</Link>.
              </span>
            </label>
            {errors.termsAccepted && <span className="mt-1 block text-caption text-red-600">{errors.termsAccepted}</span>}
          </div>

          <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-body-sm text-primary-muted">
              Already approved? <Link href="/vendor/login" className="font-semibold text-primary-accent underline">Vendor Admin Login</Link>
            </p>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Submitting registration…' : 'Submit Registration'}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
