'use client';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api-client';
import { canManageConfigurator } from '@/lib/admin-auth';
import { ExportButton } from '@/components/admin/ExportButton';

type PriceRow = {
  id: string;
  make: string;
  model: string;
  variant: string;
  year: number;
  fuelType: string;
  transmission: string;
  colour: string;
  registration: string;
  stock: string;
  exShowroom: number;
  exShowroomRupees: number;
  sourceFile: string;
  updatedAt: string;
};

type ImportResult = {
  row: number;
  sheet: string;
  make: string;
  model: string;
  variant: string;
  status: 'created' | 'updated' | 'skipped';
  vehicleId?: string;
  error?: string;
};

const inr = (value: number) =>
  'INR ' + value.toLocaleString('en-IN', { maximumFractionDigits: 2 });

export default function PriceListPage() {
  const { token, user } = useAuth();
  const allowed = canManageConfigurator(user?.role);
  const [rows, setRows] = useState<PriceRow[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [bodyType, setBodyType] = useState('SUV');
  const [syncVehicles, setSyncVehicles] = useState(true);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<ImportResult[]>([]);

  const load = useCallback(async () => {
    if (!token || !allowed) return;
    setLoading(true);
    setError('');
    try {
      const response = await api.get<{ items: PriceRow[]; total: number }>(
        `/admin/configurator/price-list?page=${page}&limit=50${search ? '&search=' + encodeURIComponent(search) : ''}`,
        token,
      );
      setRows(response.items);
      setTotal(response.total);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not load the price list.',
      );
    } finally {
      setLoading(false);
    }
  }, [token, allowed, page, search]);

  useEffect(() => {
    void load();
  }, [load]);

  async function upload(event: FormEvent) {
    event.preventDefault();
    if (!token || !file || busy) return;
    if (!/\.xlsx$/i.test(file.name)) {
      setError('Upload the dealer price sheet as a .xlsx file.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    setResults([]);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('bodyType', bodyType);
      form.append('syncVehicles', String(syncVehicles));
      const response = await api.upload<{ imported: number; results: ImportResult[] }>(
        '/admin/configurator/price-list',
        form,
        token,
      );
      setResults(response.results);
      const created = response.results.filter((r) => r.status === 'created').length;
      const updated = response.results.filter((r) => r.status === 'updated').length;
      const skipped = response.results.filter((r) => r.status === 'skipped').length;
      setNotice(
        `Imported ${response.imported} price row${response.imported === 1 ? '' : 's'}: ${created} new vehicle${created === 1 ? '' : 's'}, ${updated} updated${skipped ? `, ${skipped} skipped` : ''}.`,
      );
      setPage(1);
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not import the price sheet.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove(row: PriceRow) {
    if (!token) return;
    if (!window.confirm(`Remove ${row.make} ${row.model} ${row.variant} (${row.colour || 'no colour'}) from the price list? Vehicles already created are not deleted.`)) return;
    setError('');
    try {
      await api.delete(`/admin/configurator/price-list/${row.id}`, token);
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not remove this price row.',
      );
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Inventory</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold mt-3">Dealer price sheet</h1>
          <ExportButton list="price-list" label="Download current prices" />
        </div>
        <p className="text-sm text-primary-muted mt-3">
          Upload the dealer&apos;s XLSX price list once — it adds new cars to
          Vehicle Inventory, keeps existing prices in sync, and powers quotation
          auto-fill. New cars stay unpublished until a staff member reviews and
          publishes them.
        </p>
      </div>

      {!allowed ? (
        <p>You do not have access to the price list.</p>
      ) : (
        <>
          {error && (
            <p role="alert" className="bg-red-50 text-red-700 rounded-xl p-4">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="text-green-700">
              {notice}
            </p>
          )}

          <form onSubmit={upload} className="surface p-6 space-y-4">
            <h2 className="font-semibold">Upload price sheet</h2>
            <p className="text-xs text-primary-muted">
              Columns are matched by header name, so extra columns and a
              different order are fine. Expected headers include make, year,
              model, variant, fuel, transmission, colour, REGISTRATION,
              EX-SHOWROOM PRICE, TCS 1%, insurance premiums, registration PY/BH/TN,
              TEMP CHARGES, FAST TAG, EXTENDED WARRANTY, ACCESSORIES, TRANSPORT
              CHARGES and AFFIDAVIT. Amounts are read in whole rupees.
            </p>
            <label className="block text-sm font-semibold">
              Price sheet (.xlsx)
              <input
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="mt-1 block text-sm"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
            </label>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block text-sm font-semibold">
                Body style
                <select
                  className="w-full border border-primary-border rounded-lg p-3 mt-1 text-sm bg-white"
                  value={bodyType}
                  onChange={(event) => setBodyType(event.target.value)}
                >
                  {['SUV', 'Sedan', 'Hatchback', 'MUV', 'Coupe'].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-3 text-sm mt-7">
                <input
                  type="checkbox"
                  checked={syncVehicles}
                  onChange={(event) => setSyncVehicles(event.target.checked)}
                />
                Create or update vehicles
              </label>
            </div>
            <button type="submit" className="btn-primary" disabled={busy || !file}>
              {busy ? 'Importing…' : 'Import price list'}
            </button>
          </form>

          {results.length > 0 && (
            <div className="surface overflow-x-auto">
              <table className="w-full text-sm text-left min-w-[700px]">
                <caption className="sr-only">Import results</caption>
                <thead className="bg-primary-bg text-primary-muted">
                  <tr>
                    {['Sheet / row', 'Car', 'Outcome'].map((label) => (
                      <th key={label} className="p-4">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {results.map((result, index) => (
                    <tr key={index} className="border-t border-primary-border">
                      <td className="p-4">
                        {result.sheet} · row {result.row}
                      </td>
                      <td className="p-4">
                        {result.make} {result.model} {result.variant}
                      </td>
                      <td className="p-4">
                        {result.status === 'created' && 'Vehicle created'}
                        {result.status === 'updated' && 'Synced with existing vehicle'}
                        {result.status === 'skipped' && (
                          <span className="text-red-700">{result.error}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-end justify-between gap-4">
            <label className="block text-sm font-semibold">
              Search price list
              <input
                className="w-full border border-primary-border rounded-lg p-3 mt-1 text-sm bg-white sm:w-80"
                placeholder="Make, model or variant"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </label>
            <button className="btn-secondary" onClick={() => void load()} disabled={loading}>
              Refresh
            </button>
          </div>

          {loading && <p>Loading the price list…</p>}
          <div className="surface overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[1000px]">
              <caption className="sr-only">Dealer price list rows</caption>
              <thead className="bg-primary-bg text-primary-muted">
                <tr>
                  {[
                    'Car',
                    'Year',
                    'Fuel / transmission',
                    'Colour',
                    'Ex-showroom',
                    'Registration',
                    'Stock',
                    'Source',
                    '',
                  ].map((label) => (
                    <th key={label} className="p-4">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-t border-primary-border">
                    <td className="p-4">
                      <strong>{row.make} {row.model}</strong>
                      <p className="text-xs mt-1">{row.variant}</p>
                    </td>
                    <td className="p-4">{row.year}</td>
                    <td className="p-4">
                      {row.fuelType}
                      <br />
                      <span className="text-xs text-primary-muted">{row.transmission}</span>
                    </td>
                    <td className="p-4">{row.colour || '—'}</td>
                    <td className="p-4 whitespace-nowrap">{inr(row.exShowroomRupees)}</td>
                    <td className="p-4">{row.registration || '—'}</td>
                    <td className="p-4">{row.stock || '—'}</td>
                    <td className="p-4 text-xs text-primary-muted">
                      {row.sourceFile}
                      <br />
                      {new Date(row.updatedAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="p-4">
                      <button
                        className="text-red-700 text-xs"
                        onClick={() => void remove(row)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!loading && !rows.length && (
              <p className="p-8 text-primary-muted">
                No price rows yet. Upload the dealer&apos;s XLSX sheet above.
              </p>
            )}
          </div>
          <div className="flex justify-between items-center gap-3 text-sm">
            <p>
              {total} price rows · Page {page}
            </p>
            <div className="flex gap-3">
              <button
                className="btn-secondary"
                disabled={page === 1 || loading}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <button
                className="btn-secondary"
                disabled={page * 50 >= total || loading}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
