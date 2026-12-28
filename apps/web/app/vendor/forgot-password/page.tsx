'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api-client';
import { VendorAuthFrame } from '@/components/vendor/VendorAuthFrame';
import { VField, VNotice, vBtnPrimary, vInput } from '@/components/vendor/vendor-ui';

export default function VendorForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setSubmitting(true);
    try {
      const response = await api.post<{ message: string }>('/vendor-auth/forgot-password', {
        email: email.trim().toLowerCase(),
      });
      setMessage(response.message);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not send the reset link. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <VendorAuthFrame
      title="Forgot Password"
      subtitle="Enter the email address registered with your approved vendor account. We will send a secure link to set a new password."
      footer={
        <Link href="/vendor/login" className="font-semibold text-lime hover:text-lime-300">
          ← Back to Vendor Admin Login
        </Link>
      }
    >
      {message ? (
        <div className="space-y-5">
          <VNotice tone="success">{message}</VNotice>
          <p className="text-sm leading-6 text-white/55">
            The link expires in 2 hours. If your email does not arrive within a few minutes, check your spam folder or contact
            the Master Admin team.
          </p>
          <button type="button" className={`${vBtnPrimary} w-full`} onClick={() => { setMessage(''); setEmail(''); }}>
            Send another link
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && <VNotice tone="error">{error}</VNotice>}
          <VField label="Registered Email" required>
            <input
              className={vInput}
              type="email"
              autoComplete="email"
              placeholder="vendor@business.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
            />
          </VField>
          <button type="submit" className={`${vBtnPrimary} w-full`} disabled={submitting}>
            {submitting ? 'Sending…' : 'Send Reset Link'}
          </button>
        </form>
      )}
    </VendorAuthFrame>
  );
}
