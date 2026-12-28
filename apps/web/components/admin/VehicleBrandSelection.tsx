'use client';
import { FormEvent, useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api-client';
import { canManageConfigurator } from '@/lib/admin-auth';
import indiaCatalog from '@/lib/india-vehicle-catalog.json';

type Selection = {
  brandNames: string[];
  version: number;
  availableBrandNames: string[];
};
export function VehicleBrandSelection() {
  const { token, user } = useAuth();
  const dialog = useRef<HTMLDialogElement>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  if (!canManageConfigurator(user?.role)) return null;
  async function open() {
    if (!token || busy) return;
    setSelection(null);
    setError('');
    setNotice('');
    setSearch('');
    setBusy(true);
    dialog.current?.showModal();
    try {
      setSelection(
        await api.get<Selection>('/brands/vehicle-selection', token),
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not load brands.',
      );
    } finally {
      setBusy(false);
    }
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!selection || !token || busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await api.post<{ brandNames: string[]; version: number }>(
        '/brands/vehicle-selection',
        {
          brandNames: selection.brandNames,
          expectedVersion: selection.version,
        },
        token,
      );
      setSelection({ ...selection, ...result });
      setNotice('Allowed brands saved. Add Car will show only these brands.');
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not save brands.',
      );
    } finally {
      setBusy(false);
    }
  }
  const names = [
    ...new Map(
      [
        ...indiaCatalog.makes.map((make) => make.name),
        ...(selection?.availableBrandNames ?? []),
        ...(selection?.brandNames ?? []),
      ].map((name) => [name.toLowerCase(), name]),
    ).values(),
  ].sort((a, b) => a.localeCompare(b));
  return (
    <section className="space-y-3">
      <button
        className="btn-secondary"
        type="button"
        onClick={() => void open()}
      >
        Choose brands for Add Car
      </button>
      <p className="text-sm text-primary-muted">
        Select the brands your team can add. Existing cars and the public
        catalogue are kept.
      </p>
      <dialog
        ref={dialog}
        aria-labelledby="vehicle-brand-selection-title"
        className="rounded-2xl p-6 w-[min(94vw,720px)] max-h-[90vh] overflow-y-auto m-auto backdrop:bg-primary-text/60 text-primary-text"
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <div className="flex justify-between items-center gap-4">
          <h2 id="vehicle-brand-selection-title" className="text-xl font-bold">
            Allowed brands for Add Car
          </h2>
          <button
            type="button"
            className="btn-secondary"
            disabled={busy}
            aria-label="Close brand selection"
            onClick={() => dialog.current?.close()}
          >
            ✕
          </button>
        </div>
        {busy && !selection && <p className="mt-4">Loading brands…</p>}
        {selection && (
          <form onSubmit={save} className="space-y-4 mt-4">
            <p className="text-sm text-primary-muted">
              {selection.brandNames.length} brands selected. Only saved
              selections appear in the Add Car dropdown.
            </p>
            <label className="block text-sm">
              Search brands
              <input
                aria-label="Search allowed brands"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                disabled={busy}
                className="w-full border border-primary-border rounded-lg p-3 mt-1"
              />
            </label>
            <div className="grid sm:grid-cols-2 gap-3 max-h-[45vh] overflow-y-auto">
              {names
                .filter((name) =>
                  name.toLowerCase().includes(search.trim().toLowerCase()),
                )
                .map((name) => {
                  const checked = selection.brandNames.some(
                    (value) => value.toLowerCase() === name.toLowerCase(),
                  );
                  return (
                    <label
                      key={name.toLowerCase()}
                      className="flex items-center gap-3 border border-primary-border rounded-lg p-3 text-sm"
                    >
                      <input
                        type="checkbox"
                        disabled={busy}
                        checked={checked}
                        onChange={(event) => {
                          setNotice('');
                          setSelection({
                            ...selection,
                            brandNames: event.target.checked
                              ? [...selection.brandNames, name]
                              : selection.brandNames.filter(
                                  (value) =>
                                    value.toLowerCase() !== name.toLowerCase(),
                                ),
                          });
                        }}
                      />
                      {name}
                    </label>
                  );
                })}
            </div>
            {!selection.brandNames.length && (
              <p className="text-sm text-primary-muted">
                No brands selected. Staff cannot add cars until at least one
                brand is selected and saved.
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="btn-primary w-full disabled:opacity-50"
            >
              {busy ? 'Saving…' : 'Save allowed brands'}
            </button>
          </form>
        )}
        {error && (
          <p role="alert" className="text-red-700 mt-4">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="text-green-700 mt-4">
            {notice}
          </p>
        )}
      </dialog>
    </section>
  );
}
