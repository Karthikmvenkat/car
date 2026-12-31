'use client';

import { useState } from 'react';
import { getApiBase } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Downloads an admin list as a spreadsheet.
 *
 * The file comes from the API rather than from the rows on screen, so the
 * sheet holds the whole list and not just the page being viewed. It is sent
 * with the admin's own token, which is why this cannot be a plain link.
 */
export function ExportButton({ list, label = 'Download Excel' }: { list: string; label?: string }) {
  const { token } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function download() {
    if (!token || busy) return;
    setBusy(true);
    setError('');
    try {
      const base = await getApiBase();
      const response = await fetch(`${base}/admin/export/${list}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error(
          response.status === 401 || response.status === 403
            ? 'Your session has expired. Please sign in again.'
            : 'Could not build the spreadsheet.',
        );
      }
      const blob = await response.blob();
      const name = /filename="([^"]+)"/.exec(response.headers.get('content-disposition') ?? '')?.[1]
        ?? `primedrive-${list}.xlsx`;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not build the spreadsheet.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-end">
      <button
        type="button"
        onClick={download}
        disabled={busy || !token}
        className="inline-flex items-center gap-2 rounded-lg border border-primary-border bg-white px-3 py-1.5 text-body-sm font-semibold text-primary-text transition-colors hover:border-moss/60 hover:bg-primary-sand disabled:cursor-not-allowed disabled:opacity-60"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3v12" />
          <path d="m7 12 5 5 5-5" />
          <path d="M5 21h14" />
        </svg>
        {busy ? 'Preparing…' : label}
      </button>
      {error && <span className="mt-1 text-[11px] text-red-600">{error}</span>}
    </span>
  );
}
