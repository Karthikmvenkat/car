'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api-client';
import { clearVendorToken, getVendorToken, saveVendorToken } from '@/lib/vendor-auth';
import { VendorAuthFrame } from '@/components/vendor/VendorAuthFrame';
import { VField, VNotice, vBtnPrimary, vInput } from '@/components/vendor/vendor-ui';
import { PasswordInput } from '@/components/PasswordInput';

export default function VendorLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const existing = getVendorToken();
    if (!existing) {
      setChecking(false);
      return;
    }
    api
      .get('/vendor-auth/me', existing)
      .then(() => router.replace('/vendor'))
      .catch(() => {
        clearVendorToken();
        setChecking(false);
      });
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid registered email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }
    setSubmitting(true);
    try {
      const response = await api.post<{ token: string }>('/vendor-auth/login', {
        email: email.trim().toLowerCase(),
        password,
      });
      saveVendorToken(response.token, remember);
      router.replace('/vendor');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <VendorAuthFrame
      title="Vendor Admin Login"
      subtitle="Sign in to manage your vehicles. Only approved PrimeDrive4U vendors can sign in here."
      footer={
        <>
          Not a vendor yet?{' '}
          <Link href="/vendors" className="font-semibold text-lime hover:text-lime-300">
            Register your business
          </Link>
        </>
      }
    >
      {checking ? (
        <p className="text-sm text-white/50">Checking your session…</p>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && <VNotice tone="error">{error}</VNotice>}
          <VField label="Registered Email" required>
            <input
              className={vInput}
              type="email"
              autoComplete="username"
              placeholder="vendor@business.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
            />
          </VField>
          <VField label="Password" required>
            <PasswordInput
              className={vInput}
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
            />
          </VField>
          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm text-white/70">
              <input
                type="checkbox"
                className="h-4 w-4 accent-lime"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                disabled={submitting}
              />
              Remember Me
            </label>
            <Link href="/vendor/forgot-password" className="text-sm font-semibold text-lime hover:text-lime-300">
              Forgot Password?
            </Link>
          </div>
          <button type="submit" className={`${vBtnPrimary} w-full`} disabled={submitting}>
            {submitting ? 'Signing in…' : 'Login'}
          </button>
        </form>
      )}
    </VendorAuthFrame>
  );
}
