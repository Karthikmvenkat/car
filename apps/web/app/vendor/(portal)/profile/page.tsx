'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import { useVendorAuth } from '@/components/vendor/VendorAuthContext';
import { StatusBadge } from '@/components/vendor/StatusBadge';
import { VField, VNotice, VPageHeader, vBtnPrimary, vCard, vInput } from '@/components/vendor/vendor-ui';
import { VendorProfile, formatDate } from '@/components/vendor/types';

type ProfileForm = {
  businessName: string;
  contactPerson: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  mobile: string;
};

const PIN_RE = /^[1-9][0-9]{5}$/;
const MOBILE_RE = /^[6-9][0-9]{9}$/;

export default function VendorProfilePage() {
  const { token, refresh } = useVendorAuth();
  const [profile, setProfile] = useState<VendorProfile | null>(null);
  const [form, setForm] = useState<ProfileForm>({
    businessName: '', contactPerson: '', address: '', city: '', state: '', pincode: '', mobile: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileForm, string>>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const apply = (data: VendorProfile) => {
    setProfile(data);
    setForm({
      businessName: data.businessName,
      contactPerson: data.contactPerson,
      address: data.address,
      city: data.city,
      state: data.state,
      pincode: data.pincode,
      mobile: data.mobile,
    });
  };

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      apply(await api.get<VendorProfile>('/vendor/profile', token));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load your profile.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const update = (key: keyof ProfileForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setError('');
    setNotice('');
  };

  function validate() {
    const next: Partial<Record<keyof ProfileForm, string>> = {};
    if (form.businessName.trim().length < 2) next.businessName = 'Enter your business name.';
    if (form.contactPerson.trim().length < 2) next.contactPerson = 'Enter the contact person name.';
    if (form.address.trim().length < 5) next.address = 'Enter the complete business address.';
    if (form.city.trim().length < 2) next.city = 'Enter the city.';
    if (form.state.trim().length < 2) next.state = 'Enter the state.';
    if (!PIN_RE.test(form.pincode.trim())) next.pincode = 'Enter a valid 6-digit PIN code.';
    if (!MOBILE_RE.test(form.mobile.replace(/\D/g, '').replace(/^91(?=[6-9]\d{9}$)/, ''))) {
      next.mobile = 'Enter a valid 10-digit Indian mobile number.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || saving) return;
    setError('');
    setNotice('');
    if (!validate()) return;
    setSaving(true);
    try {
      const updated = await api.put<VendorProfile>(
        '/vendor/profile',
        {
          businessName: form.businessName.trim(),
          contactPerson: form.contactPerson.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.pincode.trim(),
          mobile: form.mobile.replace(/\D/g, '').replace(/^91(?=[6-9]\d{9}$)/, ''),
        },
        token,
      );
      apply(updated);
      setNotice('Profile updated successfully.');
      refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update your profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <VPageHeader
        title="Profile Management"
        description="Keep your business contact details up to date. Your GST number, login email and enabled brands are managed by the Master Admin team."
      />

      {error && <div className="mb-4"><VNotice tone="error">{error}</VNotice></div>}
      {notice && <div className="mb-4"><VNotice tone="success">{notice}</VNotice></div>}

      {loading && !profile ? (
        <p className="text-sm text-white/45">Loading your profile…</p>
      ) : profile ? (
        <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <form onSubmit={handleSubmit} noValidate className={`${vCard} p-5 sm:p-6`}>
            <h2 className="mb-4 text-base font-semibold text-white">Business details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <VField label="Vendor / Business Name" required>
                <input className={vInput} value={form.businessName} maxLength={120} onChange={(e) => update('businessName', e.target.value)} disabled={saving} />
                {errors.businessName && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.businessName}</span>}
              </VField>
              <VField label="Contact Person Name" required>
                <input className={vInput} value={form.contactPerson} maxLength={100} onChange={(e) => update('contactPerson', e.target.value)} disabled={saving} />
                {errors.contactPerson && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.contactPerson}</span>}
              </VField>
              <div className="sm:col-span-2">
                <VField label="Business Address" required>
                  <textarea className={`${vInput} min-h-[84px]`} value={form.address} maxLength={300} onChange={(e) => update('address', e.target.value)} disabled={saving} />
                  {errors.address && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.address}</span>}
                </VField>
              </div>
              <VField label="City" required>
                <input className={vInput} value={form.city} maxLength={80} onChange={(e) => update('city', e.target.value)} disabled={saving} />
                {errors.city && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.city}</span>}
              </VField>
              <VField label="State" required>
                <input className={vInput} value={form.state} maxLength={80} onChange={(e) => update('state', e.target.value)} disabled={saving} />
                {errors.state && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.state}</span>}
              </VField>
              <VField label="PIN Code" required>
                <input className={vInput} value={form.pincode} maxLength={6} inputMode="numeric" onChange={(e) => update('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))} disabled={saving} />
                {errors.pincode && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.pincode}</span>}
              </VField>
              <VField label="Mobile Number" required>
                <input className={vInput} value={form.mobile} maxLength={13} inputMode="tel" onChange={(e) => update('mobile', e.target.value)} disabled={saving} />
                {errors.mobile && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.mobile}</span>}
              </VField>
            </div>
            <div className="mt-5 flex justify-end">
              <button type="submit" className={vBtnPrimary} disabled={saving}>
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </form>

          <aside className={`${vCard} h-fit p-5 sm:p-6`}>
            <h2 className="mb-4 text-base font-semibold text-white">Account summary</h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wider text-white/40">Vendor Registration ID</dt>
                <dd className="mt-0.5 font-mono text-white/90">{profile.registrationId}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-white/40">Status</dt>
                <dd className="mt-1"><StatusBadge status={profile.status} /></dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-white/40">GST Number</dt>
                <dd className="mt-0.5 font-mono text-white/90">{profile.gstNumber}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-white/40">Login Email</dt>
                <dd className="mt-0.5 break-all text-white/90">{profile.email}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-white/40">Enabled Brands</dt>
                <dd className="mt-0.5 text-white/90">
                  {profile.brands.length ? profile.brands.map((brand) => brand.name).join(', ') : 'None yet — contact the Master Admin'}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-white/40">Registered On</dt>
                <dd className="mt-0.5 text-white/90">{formatDate(profile.createdAt)}</dd>
              </div>
            </dl>
            <p className="mt-4 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs leading-5 text-white/45">
              Need your GST number, email or enabled brands changed? Contact the PrimeDrive4U Master Admin team.
            </p>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
