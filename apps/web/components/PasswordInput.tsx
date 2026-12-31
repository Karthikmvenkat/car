'use client';

import { InputHTMLAttributes, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * A password field with a show/hide control.
 *
 * The button is a real button, not an icon on a div, so it is reachable by
 * keyboard and announced; aria-pressed tells a screen reader whether the
 * password is currently visible. The input keeps its own type rather than a
 * CSS trick, so password managers still recognise it.
 */
export function PasswordInput({
  className,
  buttonClassName,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { buttonClassName?: string }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input {...props} type={visible ? 'text' : 'password'} className={cn(className, 'pr-12')} />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        tabIndex={props.disabled ? -1 : 0}
        disabled={props.disabled}
        className={cn(
          'absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl transition-colors disabled:cursor-not-allowed disabled:opacity-40',
          buttonClassName ?? 'text-white/45 hover:text-white',
        )}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          {visible ? (
            <>
              <path d="M3 3l18 18" strokeLinecap="round" />
              <path d="M10.6 10.6a2 2 0 002.8 2.8" />
              <path d="M9.9 4.6A9.8 9.8 0 0112 4.5c4.5 0 8.3 3 9.5 7.5a12 12 0 01-2.4 4.1M6.2 6.2A12 12 0 002.5 12c1.2 4.5 5 7.5 9.5 7.5 1.5 0 2.9-.3 4.2-.9" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path d="M2.5 12C3.7 7.5 7.5 4.5 12 4.5s8.3 3 9.5 7.5c-1.2 4.5-5 7.5-9.5 7.5s-8.3-3-9.5-7.5z" />
              <circle cx="12" cy="12" r="3" />
            </>
          )}
        </svg>
      </button>
    </div>
  );
}
