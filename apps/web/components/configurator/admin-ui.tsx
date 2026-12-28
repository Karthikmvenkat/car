'use client';

import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export const inputClass =
  'w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-body-sm focus:outline-none focus:ring-2 focus:ring-primary-accent focus:border-transparent disabled:bg-gray-50';

export const smallBtn =
  'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-body-sm font-medium border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors';

export const primaryBtn =
  'inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl text-body-sm font-semibold bg-primary-accent text-white hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors';

export function Card({ title, actions, children, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('bg-white rounded-xl border border-gray-200', className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 px-5 py-3 border-b border-gray-100">
          <h2 className="text-body-md font-semibold text-primary-text">{title}</h2>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Field({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-caption font-medium text-primary-text mb-1">
        {label} {required && <span className="text-red-600">*</span>}
      </span>
      {children}
      {hint && <span className="block mt-1 text-caption text-primary-muted">{hint}</span>}
    </label>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'error' | 'success'; children: ReactNode }) {
  const tones = {
    info: 'bg-lime-50 border-lime-200 text-lime-900',
    warn: 'bg-amber-50 border-amber-200 text-amber-900',
    error: 'bg-red-50 border-red-200 text-red-800',
    success: 'bg-green-50 border-green-200 text-green-800',
  };
  return <div className={cn('rounded-lg border px-4 py-3 text-body-sm', tones[tone])}>{children}</div>;
}

export function formatBytes(n?: number | null) {
  if (!n) return '—';
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
