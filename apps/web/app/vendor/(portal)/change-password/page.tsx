'use client';

import { FormEvent, useState } from 'react';
import { api } from '@/lib/api-client';
import { useVendorAuth } from '@/components/vendor/VendorAuthContext';
import { VField, VNotice, VPageHeader, vBtnPrimary, vCard, vInput } from '@/components/vendor/vendor-ui';

export default function VendorChangePasswordPage() {
  const { token } = useVendorAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || saving) return;
    setError('');
    setNotice('');
    if (!currentPassword) {
      setError('Enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('New password must be different from the current password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setSaving(true);
    try {
      const response = await api.post<{ message: string }>(
        '/vendor/change-password',
        { currentPassword, newPassword },
        token,
      );
      setNotice(response.message || 'Password changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not change your password.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <VPageHeader
        title="Change Password"
        description="Choose a strong password of at least 8 characters. You will use it with your registered email to sign in to the Vendor Portal."
      />

      <form onSubmit={handleSubmit} noValidate className={`${vCard} max-w-xl space-y-4 p-5 sm:p-6`}>
        {error && <VNotice tone="error">{error}</VNotice>}
        {notice && <VNotice tone="success">{notice}</VNotice>}
        <VField label="Current Password" required>
          <input
            className={vInput}
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            disabled={saving}
          />
        </VField>
        <VField label="New Password" required hint="Minimum 8 characters.">
          <input
            className={vInput}
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            disabled={saving}
          />
        </VField>
        <VField label="Confirm New Password" required>
          <input
            className={vInput}
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={saving}
          />
        </VField>
        <div className="flex justify-end pt-1">
          <button type="submit" className={vBtnPrimary} disabled={saving}>
            {saving ? 'Updating…' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
