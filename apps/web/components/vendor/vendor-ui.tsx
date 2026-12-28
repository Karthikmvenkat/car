import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export const vCard = 'rounded-2xl border border-white/10 bg-[#101210]';
export const vLabel = 'mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-white/55';
export const vInput =
  'w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/25 focus:border-lime focus:outline-none focus:ring-2 focus:ring-lime/25 disabled:cursor-not-allowed disabled:opacity-50 [&>option]:bg-[#101210] [&>option]:text-white';
export const vBtnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-lime px-5 py-3 text-sm font-bold text-black transition-colors hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-40';
export const vBtnGhost =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40';
export const vBtnDanger =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-[#E10600] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#c20500] disabled:cursor-not-allowed disabled:opacity-40';

const NOTICE_TONES = {
  info: 'border-white/10 bg-white/5 text-white/80',
  warn: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
  error: 'border-[#E10600]/40 bg-[#E10600]/10 text-red-200',
  success: 'border-lime/30 bg-lime/10 text-lime',
};

export function VNotice({ tone = 'info', children }: { tone?: keyof typeof NOTICE_TONES; children: ReactNode }) {
  return <div className={cn('rounded-xl border px-4 py-3 text-sm leading-6', NOTICE_TONES[tone])}>{children}</div>;
}

export function VField({ label, required, hint, children }: { label: string; required?: boolean; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className={vLabel}>
        {label} {required && <span className="text-[#E10600]">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-white/45">{hint}</span>}
    </label>
  );
}

export function VPageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-white/55">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
