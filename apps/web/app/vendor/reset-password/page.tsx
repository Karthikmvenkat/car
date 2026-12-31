'use client';

import { FormEvent, Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api-client';
import { VendorAuthFrame } from '@/components/vendor/VendorAuthFrame';
import { VField, VNotice, vBtnPrimary, vInput } from '@/components/vendor/vendor-ui';
import { PasswordInput } from '@/components/PasswordInput';

type TokenInfo =
  | { valid: false }
  | { valid: true; type: 'SETUP' | 'RESET'; email: string; businessName: string; expiresAt: string };

export default function VendorResetPasswordPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-[#070807] text-sm text-white/50">Loading…</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const type = searchParams.get('type') === 'setup' ? 'setup' : 'reset';
  const [info, setInfo] = useState<TokenInfo | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  useEffect(() => {
    if (!token) {
      setInfo({ valid: false });
      return;
    }
    api
      .get<TokenInfo>(`/vendor-auth/reset-password/validate?token=${encodeURIComponent(token)}`)
      .then(setInfo)
      .catch(() => setInfo({ valid: false }));
  }, [token]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const response = await api.post<{ message: string }>('/vendor-auth/reset-password', { token, password });
      setDone(response.message);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update your password. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const title = type === 'setup' ? 'Set Your Vendor Password' : 'Reset Your Vendor Password';

  return (
    <VendorAuthFrame
      title={title}
      subtitle={
        type === 'setup'
          ? 'Your vendor account is approved. Choose a password to activate your Vendor Admin login.'
          : 'Choose a new password for your Vendor Admin login.'
      }
      footer={
        <Link href="/vendor/login" className="font-semibold text-lime hover:text-lime-300">
          ← Back to Vendor Admin Login
        </Link>
      }
    >
      {!info ? (
        <p className="text-sm text-white/50">Checking your secure link…</p>
      ) : !info.valid ? (
        <div className="space-y-4">
          <VNotice tone="error">This password link is invalid or has expired. Request a new link and try again.</VNotice>
          <Link href="/vendor/forgot-password" className={`${vBtnPrimary} w-full`}>
            Request a new link
          </Link>
        </div>
      ) : done ? (
        <div className="space-y-5">
          <VNotice tone="success">{done}</VNotice>
          <Link href="/vendor/login" className={`${vBtnPrimary} w-full`}>
            Go to Vendor Admin Login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white/70">
            <p><span className="text-white/45">Business:</span> {info.businessName}</p>
            <p className="mt-0.5"><span className="text-white/45">Login email:</span> {info.email}</p>
          </div>
          {error && <VNotice tone="error">{error}</VNotice>}
          <VField label="New Password" required hint="Minimum 8 characters.">
            <PasswordInput
              className={vInput}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
            />
          </VField>
          <VField label="Confirm New Password" required>
            <PasswordInput
              className={vInput}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              disabled={submitting}
            />
          </VField>
          <button type="submit" className={`${vBtnPrimary} w-full`} disabled={submitting}>
            {submitting ? 'Saving…' : 'Save Password'}
          </button>
        </form>
      )}
    </VendorAuthFrame>
  );
}
