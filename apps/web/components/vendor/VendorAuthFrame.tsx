'use client';

import Link from 'next/link';
import { ReactNode } from 'react';
import { BrandLogo } from '@/components/layout/BrandLogo';

export function VendorAuthFrame({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#070807] px-4 py-12 text-white">
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-lime/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative w-full max-w-md">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link href="/" aria-label="Back to PrimeDrive4U home" className="inline-flex text-white">
            <BrandLogo tone="light" />
          </Link>
          <span className="rounded-full border border-lime/30 bg-lime/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-lime">
            Vendor Portal
          </span>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#101210] p-6 shadow-2xl sm:p-8">
          <h1 className="font-heading text-2xl font-bold text-white">{title}</h1>
          {subtitle && <p className="mt-2 text-sm leading-6 text-white/55">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-5 text-center text-sm text-white/50">{footer}</div>}
      </div>
    </div>
  );
}
