'use client';

import { ChangeEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api, getApiBase } from '@/lib/api-client';
import { useVendorAuth } from '@/components/vendor/VendorAuthContext';
import { VNotice, VPageHeader, vBtnGhost, vBtnPrimary, vCard } from '@/components/vendor/vendor-ui';
import { BulkRow, BulkValidationResult, VendorPortalMeta } from '@/components/vendor/types';

type CommitResult = { created: number; vehicleIds: string[]; skipped: { row: number; errors: string[] }[] };

const ROW_BADGE: Record<BulkRow['status'], { label: string; cls: string }> = {
  valid: { label: 'Valid', cls: 'bg-lime text-black' },
  invalid: { label: 'Invalid', cls: 'bg-[#E10600] text-white' },
  duplicate: { label: 'Duplicate', cls: 'bg-amber-400 text-black' },
};

export default function VendorBulkUploadPage() {
  const { token } = useVendorAuth();
  const [meta, setMeta] = useState<VendorPortalMeta | null>(null);
  const [templateBusy, setTemplateBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [inputKey, setInputKey] = useState(0);
  const [validating, setValidating] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [result, setResult] = useState<BulkValidationResult | null>(null);
  const [commitResult, setCommitResult] = useState<CommitResult | null>(null);
  const [error, setError] = useState('');

  const loadMeta = useCallback(async () => {
    if (!token) return;
    try {
      setMeta(await api.get<VendorPortalMeta>('/vendor/brands', token));
    } catch {
      // The brand list is only a helper; ignore load errors here.
    }
  }, [token]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  async function downloadTemplate() {
    if (!token) return;
    setTemplateBusy(true);
    setError('');
    try {
      const base = await getApiBase();
      const response = await fetch(`${base}/vendor/vehicles/template`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error(response.status === 401 || response.status === 403 ? 'Your session has expired. Please sign in again.' : 'Could not download the template.');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'primedrive-vendor-vehicle-template.xlsx';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not download the template.');
    } finally {
      setTemplateBusy(false);
    }
  }

  function resetUpload() {
    setFile(null);
    setResult(null);
    setCommitResult(null);
    setError('');
    setInputKey((value) => value + 1);
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0] ?? null;
    setError('');
    setResult(null);
    setCommitResult(null);
    if (!picked) {
      setFile(null);
      return;
    }
    if (!/\.xlsx$/i.test(picked.name)) {
      setFile(null);
      setError('Upload a valid .xlsx workbook filled from the PrimeDrive4U vendor template.');
      return;
    }
    setFile(picked);
  }

  async function validateFile() {
    if (!token || !file) return;
    setValidating(true);
    setError('');
    setCommitResult(null);
    try {
      const body = new FormData();
      body.append('file', file);
      const response = await api.upload<BulkValidationResult>('/vendor/vehicles/import/validate', body, token);
      setResult(response);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not validate the workbook.');
    } finally {
      setValidating(false);
    }
  }

  async function commitValidRows() {
    if (!token || !result) return;
    const rows = result.rows.filter((row) => row.status === 'valid');
    if (!rows.length) return;
    setCommitting(true);
    setError('');
    try {
      const response = await api.post<CommitResult>('/vendor/vehicles/import/commit', { rows }, token);
      setCommitResult(response);
      setFile(null);
      setResult(null);
      setInputKey((value) => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not submit the valid rows.');
    } finally {
      setCommitting(false);
    }
  }

  const validCount = result?.valid ?? 0;

  return (
    <div>
      <VPageHeader
        title="Bulk Vehicle Upload (Excel)"
        description="Download the template, fill one vehicle per row, upload it to validate, fix any errors, then submit the valid rows for Master Admin approval. Nothing is auto-approved."
        actions={<Link href="/vendor/vehicles" className={vBtnGhost}>← My Vehicles</Link>}
      />

      {error && <div className="mb-4"><VNotice tone="error">{error}</VNotice></div>}

      {commitResult && (
        <div className="mb-5 space-y-3">
          <VNotice tone="success">
            <span className="font-semibold">{commitResult.created} vehicle{commitResult.created === 1 ? '' : 's'} submitted for approval.</span>{' '}
            {commitResult.created > 0 && 'They are now Pending Approval with the Master Admin team.'}
          </VNotice>
          {commitResult.skipped.length > 0 && (
            <div className={`${vCard} p-4`}>
              <p className="text-sm font-semibold text-amber-300">{commitResult.skipped.length} row(s) skipped during submit</p>
              <ul className="mt-2 space-y-1 text-xs text-white/65">
                {commitResult.skipped.map((item) => (
                  <li key={`${item.row}-${item.errors.join('|')}`}>Row {item.row}: {item.errors.join(' ')}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Link href="/vendor/vehicles" className={vBtnPrimary}>View My Vehicles</Link>
            <Link href="/vendor/approval-status" className={vBtnGhost}>Vehicle Approval Status</Link>
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={`${vCard} p-5 sm:p-6`}>
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lime text-sm font-bold text-black">1</span>
            <h2 className="text-base font-semibold text-white">Download the template</h2>
          </div>
          <p className="mt-2 text-sm leading-6 text-white/55">
            The template contains the <span className="text-white/80">Vehicles</span> sheet with dropdowns for Fuel Type, Transmission,
            Vehicle Category and Availability, plus an <span className="text-white/80">Instructions</span> sheet with your enabled brands.
          </p>
          <button type="button" className={`${vBtnGhost} mt-4`} onClick={downloadTemplate} disabled={templateBusy}>
            {templateBusy ? 'Preparing template…' : 'Download Excel Template (.xlsx)'}
          </button>
          {meta && (
            <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/45">Your enabled brands</p>
              {meta.brands.length === 0 ? (
                <p className="mt-1 text-xs text-amber-200">
                  No brands are enabled for your account yet. Contact the Master Admin before uploading vehicles.
                </p>
              ) : (
                <p className="mt-1 text-sm text-white/80">{meta.brands.map((brand) => brand.name).join(', ')}</p>
              )}
            </div>
          )}
          <ul className="mt-4 space-y-1.5 text-xs leading-5 text-white/45">
            <li>• Make must be one of your enabled brands, and Model must belong to that Make.</li>
            <li>• Required: Make, Model, Variant, Year, Registration Number, Fuel Type, Transmission, Category, Colour, Price.</li>
            <li>• Registration numbers must be unique across existing inventory and within the file.</li>
            <li>• Image URLs (optional) can be comma-separated public photo links.</li>
          </ul>
        </section>

        <section className={`${vCard} p-5 sm:p-6`}>
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lime text-sm font-bold text-black">2</span>
            <h2 className="text-base font-semibold text-white">Upload &amp; validate</h2>
          </div>
          <p className="mt-2 text-sm leading-6 text-white/55">
            Select your filled workbook. Validation checks every row before anything is saved — you can fix errors and re-upload as often as you need.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label className={`${vBtnGhost} cursor-pointer`}>
              {file ? 'Change file' : 'Choose .xlsx file'}
              <input key={inputKey} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" onChange={handleFile} disabled={validating || committing} />
            </label>
            {file && <span className="max-w-[220px] truncate text-xs text-white/60">{file.name}</span>}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={vBtnPrimary} onClick={validateFile} disabled={!file || validating || committing}>
              {validating ? 'Validating rows…' : 'Upload & Validate'}
            </button>
            {(result || file) && !validating && (
              <button type="button" className={vBtnGhost} onClick={resetUpload} disabled={committing}>
                Re-upload file
              </button>
            )}
          </div>
        </section>
      </div>

      {result && (
        <section className="mt-6 space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className={`${vCard} p-4`}>
              <p className="text-xs uppercase tracking-wider text-white/45">Total Rows</p>
              <p className="mt-1 font-heading text-3xl font-bold text-white">{result.total}</p>
            </div>
            <div className={`${vCard} p-4`}>
              <p className="text-xs uppercase tracking-wider text-white/45">Valid</p>
              <p className="mt-1 font-heading text-3xl font-bold text-lime">{result.valid}</p>
            </div>
            <div className={`${vCard} p-4`}>
              <p className="text-xs uppercase tracking-wider text-white/45">Invalid</p>
              <p className="mt-1 font-heading text-3xl font-bold text-[#ff5a52]">{result.invalid}</p>
            </div>
            <div className={`${vCard} p-4`}>
              <p className="text-xs uppercase tracking-wider text-white/45">Duplicate</p>
              <p className="mt-1 font-heading text-3xl font-bold text-amber-300">{result.duplicate}</p>
            </div>
          </div>

          <div className={`${vCard} overflow-hidden`}>
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-white">Validation results — {result.fileName}</h2>
                <p className="mt-0.5 text-xs text-white/45">Only rows marked Valid will be submitted. Invalid and duplicate rows are skipped.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={vBtnGhost} onClick={resetUpload} disabled={committing}>
                  Re-upload corrected file
                </button>
                <button type="button" className={vBtnPrimary} onClick={commitValidRows} disabled={validCount === 0 || committing}>
                  {committing ? 'Submitting…' : `Submit ${validCount} valid vehicle${validCount === 1 ? '' : 's'} for Approval`}
                </button>
              </div>
            </header>
            {result.rows.length === 0 ? (
              <p className="px-5 py-8 text-sm text-white/45">The workbook did not contain any vehicle rows.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-white/40">
                      <th className="px-4 py-3 font-semibold">Row</th>
                      <th className="px-3 py-3 font-semibold">Make</th>
                      <th className="px-3 py-3 font-semibold">Model</th>
                      <th className="px-3 py-3 font-semibold">Variant</th>
                      <th className="px-3 py-3 font-semibold">Year</th>
                      <th className="px-3 py-3 font-semibold">Registration No.</th>
                      <th className="px-3 py-3 font-semibold">Fuel</th>
                      <th className="px-3 py-3 font-semibold">Price</th>
                      <th className="px-3 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Errors</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {result.rows.map((row) => (
                      <tr key={`${row.sheet ?? 's'}-${row.row}`} className="align-top">
                        <td className="px-4 py-3 font-mono text-xs text-white/55">{row.row}</td>
                        <td className="px-3 py-3 text-white/85">{row.make || '—'}</td>
                        <td className="px-3 py-3 text-white/85">{row.model || '—'}</td>
                        <td className="px-3 py-3 text-white/70">{row.variant || '—'}</td>
                        <td className="px-3 py-3 text-white/70">{String(row.year ?? '') || '—'}</td>
                        <td className="px-3 py-3 font-mono text-xs text-white/70">{row.registrationNumber || '—'}</td>
                        <td className="px-3 py-3 text-white/70">{row.fuelType || '—'}</td>
                        <td className="px-3 py-3 text-white/70">{row.price !== '' && row.price !== undefined ? `₹${Number(row.price).toLocaleString('en-IN')}` : '—'}</td>
                        <td className="px-3 py-3">
                          <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${ROW_BADGE[row.status].cls}`}>
                            {ROW_BADGE[row.status].label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs leading-5 text-[#ff8a84]">
                          {row.errors.length === 0 ? <span className="text-lime">Ready to submit</span> : row.errors.map((message, index) => <p key={index}>{message}</p>)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
