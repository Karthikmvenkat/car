'use client';

import { ChangeEvent, useState } from 'react';
import { api, getApiBase } from '@/lib/api-client';
import { useVendorAuth } from '@/components/vendor/VendorAuthContext';
import { VNotice, VPageHeader, vBtnGhost, vBtnPrimary, vCard } from '@/components/vendor/vendor-ui';

type ImportRow = {
  row: number;
  sheet: string;
  make: string;
  model: string;
  variant: string;
  status: 'created' | 'updated' | 'skipped';
  error?: string;
};
type ImportResult = { imported: number; results: ImportRow[] };

const STATUS_BADGE: Record<ImportRow['status'], { label: string; cls: string }> = {
  created: { label: 'Added', cls: 'bg-lime text-black' },
  updated: { label: 'Updated', cls: 'bg-lime text-black' },
  skipped: { label: 'Skipped', cls: 'bg-[#E10600] text-white' },
};

export default function VendorPriceListPage() {
  const { token } = useVendorAuth();
  const [templateBusy, setTemplateBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [inputKey, setInputKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState('');

  async function downloadTemplate() {
    if (!token) return;
    setTemplateBusy(true);
    setError('');
    try {
      const base = await getApiBase();
      const response = await fetch(`${base}/vendor/price-list/template`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error(
          response.status === 401 || response.status === 403
            ? 'Your session has expired. Please sign in again.'
            : 'Could not download the template.',
        );
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'primedrive-price-list-template.xlsx';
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

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0] ?? null;
    setResult(null);
    setError('');
    if (picked && !/\.xlsx$/i.test(picked.name)) {
      setFile(null);
      setInputKey((key) => key + 1);
      setError('Upload the price sheet as a .xlsx workbook.');
      return;
    }
    setFile(picked);
  }

  async function upload() {
    if (!token || !file || uploading) return;
    setUploading(true);
    setError('');
    setResult(null);
    try {
      const form = new FormData();
      form.append('file', file);
      setResult(await api.upload<ImportResult>('/vendor/price-list/import', form, token));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not import the price sheet.');
    } finally {
      setUploading(false);
    }
  }

  const skipped = result?.results.filter((row) => row.status === 'skipped') ?? [];

  return (
    <div>
      <VPageHeader
        title="Dealer Price List"
        description="Upload your on-road price sheet. Prices are recorded against your enabled makes — this does not list any car on the website. Use Add Vehicle or the stock upload for that."
      />

      {error && (
        <div className="mb-5">
          <VNotice tone="error">{error}</VNotice>
        </div>
      )}

      <div className={`${vCard} p-5 sm:p-6`}>
        <h2 className="text-base font-semibold text-white">Download the template</h2>
        <p className="mt-1.5 text-sm leading-6 text-white/55">
          The sheet carries one row per variant: Make, Model, Variant, Year, Fuel, Transmission, Colour, ex-showroom
          price, and the on-road charges — TCS, insurance, state registration, temporary charges, FASTag, extended
          warranty, accessories, transport and affidavit. Columns are matched by heading, so order does not matter.
        </p>
        <button type="button" className={`${vBtnGhost} mt-4`} onClick={downloadTemplate} disabled={templateBusy}>
          {templateBusy ? 'Preparing template…' : 'Download Excel Template (.xlsx)'}
        </button>
      </div>

      <div className={`${vCard} mt-5 p-5 sm:p-6`}>
        <h2 className="text-base font-semibold text-white">Upload your prices</h2>
        <ul className="mt-2 space-y-1 text-sm leading-6 text-white/55">
          <li>• Required on every row: Make, Model, Variant, Year and EX-SHOWROOM PRICE.</li>
          <li>• Make must be one of the makes enabled on your account. Other rows are skipped and listed below.</li>
          <li>• Amounts are whole rupees. Fuel and Transmission default to Petrol and Manual when blank.</li>
          <li>• Re-uploading a sheet updates the rows it matches, so you can correct prices and upload again.</li>
        </ul>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className={`${vBtnGhost} cursor-pointer`}>
            {file ? 'Change file' : 'Choose .xlsx file'}
            <input
              key={inputKey}
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="sr-only"
              onChange={handleFile}
              disabled={uploading}
            />
          </label>
          {file && <span className="text-sm text-white/70">{file.name}</span>}
          <button type="button" className={vBtnPrimary} onClick={upload} disabled={!file || uploading}>
            {uploading ? 'Uploading…' : 'Upload price sheet'}
          </button>
        </div>
      </div>

      {result && (
        <div className={`${vCard} mt-5 overflow-hidden`}>
          <header className="border-b border-white/10 px-5 py-4">
            <h2 className="text-base font-semibold text-white">
              {result.imported} {result.imported === 1 ? 'price row' : 'price rows'} saved
            </h2>
            {skipped.length > 0 && (
              <p className="mt-1 text-sm text-white/55">
                {skipped.length} {skipped.length === 1 ? 'row was' : 'rows were'} skipped. Fix them and upload again.
              </p>
            )}
          </header>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <thead className="bg-white/[0.03] text-white/50">
                <tr>
                  <th className="px-3 py-3 font-semibold">Row</th>
                  <th className="px-3 py-3 font-semibold">Make</th>
                  <th className="px-3 py-3 font-semibold">Model</th>
                  <th className="px-3 py-3 font-semibold">Variant</th>
                  <th className="px-3 py-3 font-semibold">Result</th>
                </tr>
              </thead>
              <tbody>
                {result.results.map((row) => (
                  <tr key={`${row.sheet}-${row.row}`} className="border-t border-white/5 text-white/80">
                    <td className="px-3 py-3 text-white/45">{row.row}</td>
                    <td className="px-3 py-3">{row.make}</td>
                    <td className="px-3 py-3">{row.model}</td>
                    <td className="px-3 py-3">{row.variant}</td>
                    <td className="px-3 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_BADGE[row.status].cls}`}>
                        {STATUS_BADGE[row.status].label}
                      </span>
                      {row.error && <span className="ml-2 text-xs text-red-300">{row.error}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
