'use client';
import { FormEvent, useRef, useState } from 'react';
import { api } from '@/lib/api-client';

export type QuotationCommonSettings = {
  issuerName: string;
  issuerAddress: string;
  issuerContact: string;
  bankingDetails: string;
  companyRegistration: string;
  terms: string;
  validForDays: number;
  version: number;
  configured: boolean;
};

export function commonQuotationDraft(settings: QuotationCommonSettings) {
  return {
    issuerName: settings.issuerName,
    issuerAddress: settings.issuerAddress,
    issuerContact: settings.issuerContact,
    bankingDetails: settings.bankingDetails,
    companyRegistration: settings.companyRegistration,
    terms: settings.terms,
    validUntil: new Date(Date.now() + settings.validForDays * 86400000)
      .toISOString()
      .slice(0, 10),
  };
}

const fields = [
  ['issuerName', 'Company name', 150, false, true],
  ['issuerAddress', 'Company address', 500, true, true],
  ['issuerContact', 'Company contact', 150, false, true],
  ['bankingDetails', 'Banking credentials', 1000, true, false],
  ['companyRegistration', 'Company registration details', 300, true, false],
  ['terms', 'Default quotation terms', 3000, true, true],
] as const;

export function QuotationCommonSettingsEditor({ token }: { token: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<QuotationCommonSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function open() {
    if (busy) return;
    setError('');
    setNotice('');
    setValues(null);
    dialog.current?.showModal();
    setBusy(true);
    try {
      setValues(
        await api.get<QuotationCommonSettings>('/quotations/settings', token),
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not load common details.',
      );
    } finally {
      setBusy(false);
    }
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!values || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const { version, configured, ...fields } = values;
      setValues(
        await api.post<QuotationCommonSettings>(
          '/quotations/settings',
          { ...fields, expectedVersion: version },
          token,
        ),
      );
      setNotice('Common details saved. New quotations will reuse them.');
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not save common details.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className="btn-secondary"
        onClick={() => void open()}
      >
        Common quotation details
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="common-quotation-title"
        className="rounded-2xl p-6 w-[min(94vw,720px)] max-h-[90vh] overflow-y-auto m-auto backdrop:bg-primary-text/60 text-primary-text"
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="common-quotation-title" className="text-xl font-bold">
            Common quotation details
          </h2>
          <button
            type="button"
            aria-label="Close common quotation details"
            disabled={busy}
            className="btn-secondary"
            onClick={() => dialog.current?.close()}
          >
            ✕
          </button>
        </div>
        <p className="text-sm text-primary-muted my-4">
          Save once for the sales team. Changes apply to new quotations.
          Existing quotations keep their reviewed details; use Apply saved
          common details when you want to update a draft.
        </p>
        {busy && !values && <p>Loading common details…</p>}
        {values && (
          <form onSubmit={save} className="space-y-4">
            {fields.map(([key, label, maxLength, multiline, required]) => (
              <label key={key} className="block text-sm font-semibold">
                {label}
                {multiline ? (
                  <textarea
                    aria-label={label}
                    rows={3}
                    required={required}
                    maxLength={maxLength}
                    disabled={busy}
                    value={values[key]}
                    className="w-full border border-primary-border rounded-lg p-3 mt-1 text-sm bg-white"
                    onChange={(event) =>
                      setValues({ ...values, [key]: event.target.value })
                    }
                  />
                ) : (
                  <input
                    aria-label={label}
                    required={required}
                    maxLength={maxLength}
                    disabled={busy}
                    value={values[key]}
                    className="w-full border border-primary-border rounded-lg p-3 mt-1 text-sm bg-white"
                    onChange={(event) =>
                      setValues({ ...values, [key]: event.target.value })
                    }
                  />
                )}
              </label>
            ))}
            <label className="block text-sm font-semibold">
              Default validity in days
              <input
                type="number"
                min={1}
                max={90}
                required
                disabled={busy}
                value={values.validForDays}
                className="w-full border border-primary-border rounded-lg p-3 mt-1 text-sm bg-white"
                onChange={(event) =>
                  setValues({
                    ...values,
                    validForDays: Number(event.target.value),
                  })
                }
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="btn-primary w-full disabled:opacity-50"
            >
              {busy ? 'Saving…' : 'Save common details'}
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
    </>
  );
}
