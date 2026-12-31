'use client';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { api, API_URL, getApiBase } from '@/lib/api-client';
import { canManageSales } from '@/lib/admin-auth';
import { ExportButton } from '@/components/admin/ExportButton';
import {
  QuotationCommonSettings,
  QuotationCommonSettingsEditor,
  commonQuotationDraft,
} from '@/components/admin/QuotationCommonSettings';
type Item = {
  label: string;
  note: string;
  kind: 'CHARGE' | 'DISCOUNT';
  amount: string;
};
type Draft = {
  customerName: string;
  customerLocation: string;
  issuerName: string;
  issuerAddress: string;
  issuerContact: string;
  validUntil: string;
  deliveryEstimate: string;
  vehicleImageDataUrl: string;
  bankingDetails: string;
  companyRegistration: string;
  terms: string;
  items: Item[];
};
type Revision = {
  id: string;
  number: number;
  totalPaise: number;
  snapshot: Omit<Draft, 'items'> & {
    items: {
      label: string;
      note?: string;
      kind: 'CHARGE' | 'DISCOUNT';
      amountPaise: number;
    }[];
  };
};
type Row = {
  id: string;
  phone: string;
  email: string;
  status: string;
  version: number;
  createdAt: string;
  registrationState?: string | null;
  vehicleSnapshot: { title: string; variant: string; colour: string };
  vehicleImageUrl?: string | null;
  revisions: Revision[];
};
type PriceMatch = {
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
  exShowroomRupees: number;
  lineItems: {
    label: string;
    note: string;
    kind: 'CHARGE' | 'DISCOUNT';
    amountPaise: number;
  }[];
};
type VehicleOption = {
  id: string;
  slug: string;
  title: string;
  variant: string;
  live: boolean;
  colours: { id: string; name: string }[];
};
const money = (value: number) =>
  'INR ' +
  (value / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
function paise(value: string) {
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(value))
    throw new Error('Enter INR amounts with at most two decimal places.');
  const [whole, fraction = ''] = value.split('.');
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (result > 2000000000)
    throw new Error('The quotation amount exceeds the supported limit.');
  return result;
}
const empty = (settings?: QuotationCommonSettings): Draft => ({
  customerName: '',
  customerLocation: '',
  issuerName: '',
  issuerAddress: '',
  issuerContact: '',
  validUntil: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  deliveryEstimate: '',
  vehicleImageDataUrl: '',
  bankingDetails: '',
  companyRegistration: '',
  terms:
    'Prices are subject to the stated validity. Availability and delivery will be confirmed by our team. This quotation does not reserve a vehicle.',
  items: [
    { label: 'Ex-showroom price', note: '', kind: 'CHARGE', amount: '0' },
  ],
  ...(settings ? commonQuotationDraft(settings) : {}),
});
const inputClass =
  'w-full border border-primary-border rounded-lg p-3 mt-1 text-sm bg-white';
export default function QuotationsPage() {
  const { token, user } = useAuth();
  const allowed = canManageSales(user?.role);
  const [rows, setRows] = useState<Row[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState<Row | null>(null);
  const [draft, setDraft] = useState<Draft>(empty);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [priceQuery, setPriceQuery] = useState('');
  const [priceState, setPriceState] = useState('');
  const [priceMatches, setPriceMatches] = useState<PriceMatch[]>([]);
  const [priceBusy, setPriceBusy] = useState(false);
  const [priceNote, setPriceNote] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const manualDialog = useRef<HTMLDialogElement>(null);
  // Deleting a quotation takes its revisions with it, so it is kept to the
  // two roles that own the records rather than everyone who may quote.
  const canDelete = ['SUPER_ADMIN', 'ADMIN'].includes(user?.role ?? '');
  const [deletingId, setDeletingId] = useState('');
  const [manualOpen, setManualOpen] = useState(false);
  const [manualQuery, setManualQuery] = useState('');
  const [manualOptions, setManualOptions] = useState<VehicleOption[]>([]);
  const [manualSearching, setManualSearching] = useState(false);
  const [manualVehicle, setManualVehicle] = useState<VehicleOption | null>(
    null,
  );
  const [manualColour, setManualColour] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualEmail, setManualEmail] = useState('');
  const [manualState, setManualState] = useState('');
  const [manualConsent, setManualConsent] = useState(false);
  const [manualBusy, setManualBusy] = useState(false);
  const [manualError, setManualError] = useState('');
  const searchVehicles = useCallback(
    async (query: string) => {
      if (!token) return;
      setManualSearching(true);
      try {
        setManualOptions(
          await api.get<VehicleOption[]>(
            '/quotations/vehicle-options?q=' + encodeURIComponent(query),
            token,
          ),
        );
      } catch {
        setManualOptions([]);
      } finally {
        setManualSearching(false);
      }
    },
    [token],
  );
  async function removeQuotation(row: Row) {
    // Name the car, which is what an admin recognises in the list.
    const label = row.vehicleSnapshot?.title
      ? `the quotation for ${row.vehicleSnapshot.title}`
      : 'this quotation';
    const extra = row.revisions.length
      ? ` and its ${row.revisions.length} revision${row.revisions.length === 1 ? '' : 's'}`
      : '';
    if (!window.confirm(`Delete ${label}${extra}? This cannot be undone. PDFs already downloaded are not affected.`))
      return;

    setDeletingId(row.id);
    setError('');
    setNotice('');
    try {
      await api.delete(`/quotations/${row.id}`, token ?? undefined);
      setNotice(`Deleted ${label}.`);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete this quotation.');
    } finally {
      setDeletingId('');
    }
  }

  useEffect(() => {
    if (!manualOpen) return;
    const handle = setTimeout(() => void searchVehicles(manualQuery), 300);
    return () => clearTimeout(handle);
  }, [manualOpen, manualQuery, searchVehicles]);
  function openManual() {
    setManualQuery('');
    setManualOptions([]);
    setManualVehicle(null);
    setManualColour('');
    setManualPhone('');
    setManualEmail('');
    setManualState('');
    setManualConsent(false);
    setManualError('');
    setManualOpen(true);
    manualDialog.current?.showModal();
    void searchVehicles('');
  }
  function closeManual() {
    if (manualBusy) return;
    manualDialog.current?.close();
    setManualOpen(false);
  }
  async function submitManual(event: FormEvent) {
    event.preventDefault();
    if (!token || !manualVehicle) return;
    setManualBusy(true);
    setManualError('');
    try {
      const row = await api.post<Row>(
        '/quotations/manual',
        {
          vehicleSlug: manualVehicle.slug,
          colourId: manualColour || undefined,
          phone: manualPhone,
          email: manualEmail,
          registrationState: manualState || undefined,
          consent: true,
        },
        token,
      );
      manualDialog.current?.close();
      setManualOpen(false);
      setNotice('Manual request created. Fill the price details next.');
      await load();
      await prepare(row);
    } catch (cause) {
      setManualError(
        cause instanceof Error ? cause.message : 'Could not create the request.',
      );
    } finally {
      setManualBusy(false);
    }
  }
  const load = useCallback(async () => {
    if (!token || !allowed) return;
    setLoading(true);
    setError('');
    try {
      const response = await api.get<{ items: Row[]; total: number }>(
        `/quotations?page=${page}&limit=20${status ? '&status=' + status : ''}`,
        token,
      );
      setRows(response.items);
      setTotal(response.total);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not load quotations.',
      );
    } finally {
      setLoading(false);
    }
  }, [token, allowed, page, status]);
  useEffect(() => {
    void load();
  }, [load]);
  async function prepare(row: Row) {
    if (!token) return;
    setError('');
    try {
      const [detail, common] = await Promise.all([
        api.get<Row>('/quotations/' + row.id, token),
        api.get<QuotationCommonSettings>('/quotations/settings', token),
      ]);
      setSelected(detail);
      const latest = detail.revisions[0]?.snapshot;
      setDraft(
        latest
          ? {
              customerName: latest.customerName,
              customerLocation: latest.customerLocation,
              issuerName: latest.issuerName,
              issuerAddress: latest.issuerAddress,
              issuerContact: latest.issuerContact,
              validUntil: latest.validUntil,
              deliveryEstimate: latest.deliveryEstimate ?? '',
              vehicleImageDataUrl: latest.vehicleImageDataUrl ?? '',
              bankingDetails: latest.bankingDetails ?? common.bankingDetails,
              companyRegistration:
                latest.companyRegistration ?? common.companyRegistration,
              terms: latest.terms,
              items: latest.items.map((item) => ({
                label: item.label,
                kind: item.kind,
                note: item.note ?? '',
                amount: (item.amountPaise / 100).toFixed(2),
              })),
            }
          : empty(common),
      );
      setReview(false);
      setFormError('');
      setPriceQuery('');
      // The customer's registration state picks the matching price-sheet column.
      setPriceState(detail.registrationState ?? '');
      setPriceMatches([]);
      setPriceNote('');
      dialog.current?.showModal();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not open request.',
      );
    }
  }
  function calculation() {
    const items = draft.items.map((item) => ({
      label: item.label,
      note: item.note,
      kind: item.kind,
      amountPaise: paise(item.amount),
    }));
    const charges = items
      .filter((i) => i.kind === 'CHARGE')
      .reduce((sum, i) => sum + i.amountPaise, 0);
    const discount = items
      .filter((i) => i.kind === 'DISCOUNT')
      .reduce((sum, i) => sum + i.amountPaise, 0);
    if (charges > 2000000000 || discount >= charges)
      throw new Error(
        'Charges must exceed discounts and stay within INR 2 crore.',
      );
    return { items, totalPaise: charges - discount };
  }
  function reviewForm(event: FormEvent) {
    event.preventDefault();
    try {
      calculation();
      setFormError('');
      setReview(true);
    } catch (cause) {
      setFormError((cause as Error).message);
    }
  }
  async function createRevision() {
    if (!selected || !token || busy) return;
    setBusy(true);
    setFormError('');
    try {
      const calculated = calculation();
      await api.post(
        '/quotations/' + selected.id + '/revisions',
        {
          ...draft,
          items: calculated.items,
          expectedVersion: selected.version,
          reviewed: true,
        },
        token,
      );
      dialog.current?.close();
      setNotice(
        'Quotation revision created. Download the PDF and contact the customer personally.',
      );
      await load();
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : 'Could not create quotation.',
      );
    } finally {
      setBusy(false);
    }
  }
  async function updateStatus(row: Row, value: string) {
    if (!token) return;
    setError('');
    try {
      await api.post(
        '/quotations/' + row.id + '/status',
        { status: value, expectedVersion: row.version },
        token,
      );
      await load();
    } catch (cause) {
      await load();
      setError(
        cause instanceof Error ? cause.message : 'Could not update status.',
      );
    }
  }
  async function download(row: Row, format: 'pdf' | 'xlsx' = 'pdf') {
    if (!token || !row.revisions[0]) return;
    setError('');
    try {
      const revision = row.revisions[0];
      const base = await getApiBase();
      const response = await fetch(
        `${base}/quotations/${row.id}/revisions/${revision.id}/${format}`,
        { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' },
      );
      if (!response.ok)
        throw new Error(
          'Could not download this quotation. Refresh and try again.',
        );
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `quotation-${row.id}-r${revision.number}.${format}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) {
      setError((cause as Error).message);
    }
  }
  async function searchPrices() {
    if (!token || priceBusy) return;
    if (priceQuery.trim().length < 2) {
      setFormError('Type at least two characters to search the price list.');
      return;
    }
    setPriceBusy(true);
    setFormError('');
    setPriceMatches([]);
    try {
      const response = await api.get<{ items: PriceMatch[] }>(
        `/admin/configurator/price-list/match?q=${encodeURIComponent(priceQuery.trim())}${priceState ? '&state=' + priceState : ''}`,
        token,
      );
      setPriceMatches(response.items);
      setPriceNote(
        response.items.length
          ? ''
          : 'No matching car in the price list. Upload the dealer sheet under Inventory → Price List.',
      );
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : 'Could not search the price list.',
      );
    } finally {
      setPriceBusy(false);
    }
  }
  function applyPrice(match: PriceMatch) {
    if (match.lineItems.length > 20) {
      setFormError('The price list row has too many charges to fit in a quotation.');
      return;
    }
    setDraft((current) => ({
      ...current,
      items: match.lineItems.map((item) => ({
        label: item.label,
        note: item.note,
        kind: item.kind,
        amount: (item.amountPaise / 100).toFixed(2),
      })),
    }));
    setFormError('');
    setPriceNote(
      `Applied ${match.make} ${match.model} ${match.variant} (${match.year}, ${match.colour || 'colour not listed'}) — ${money(match.lineItems.reduce((sum, item) => sum + (item.kind === 'CHARGE' ? item.amountPaise : -item.amountPaise), 0))} before discounts. Review the items before continuing.`,
    );
  }
  const field = (
    key: keyof Omit<Draft, 'items'>,
    label: string,
    maxLength: number,
    multiline = false,
    required = true,
  ) => (
    <label className="block text-sm font-semibold">
      {label}
      {multiline ? (
        <textarea
          aria-label={label}
          required={required}
          maxLength={maxLength}
          rows={3}
          className={inputClass}
          value={draft[key]}
          onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
        />
      ) : (
        <input
          aria-label={label}
          required={required}
          maxLength={maxLength}
          type={key === 'validUntil' ? 'date' : 'text'}
          min={
            key === 'validUntil'
              ? new Date().toISOString().slice(0, 10)
              : undefined
          }
          className={inputClass}
          value={draft[key]}
          onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
        />
      )}
    </label>
  );
  const changeItem = (index: number, key: keyof Item, value: string) =>
    setDraft({
      ...draft,
      items: draft.items.map((item, i) =>
        i === index ? { ...item, [key]: value } : item,
      ),
    });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">Sales workspace</p>
          <h1 className="text-3xl font-bold mt-3">Requested quotations</h1>
          <p className="text-sm text-primary-muted mt-3">
            Prepare a reviewed price quote, download it and contact the customer
            personally.
          </p>
        </div>
        {allowed && (
          <div className="flex flex-wrap gap-3">
            {token && <QuotationCommonSettingsEditor token={token} />}
            <ExportButton list="quotations" />
            <button className="btn-primary" onClick={openManual}>
              New quotation
            </button>
            <button
              className="btn-secondary"
              onClick={() => void load()}
              disabled={loading}
            >
              Refresh
            </button>
          </div>
        )}
      </div>
      {!allowed ? (
        <p>You do not have access to quotation requests.</p>
      ) : (
        <>
          <label className="block text-sm">
            Filter quotation status
            <select
              className="border rounded-lg p-2 ml-3"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              {['NEW', 'CONTACTED', 'CLOSED'].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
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
          {loading && <p>Loading quotation requests…</p>}
          <div className="surface overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[850px]">
              <caption className="sr-only">Customer quotation requests</caption>
              <thead className="bg-primary-bg text-primary-muted">
                <tr>
                  {[
                    'Requested',
                    'Car',
                    'Contact',
                    'Status',
                    'Quotation',
                    'Actions',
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
                      <p>
                        {new Date(row.createdAt).toLocaleDateString('en-IN')}
                      </p>
                      <p className="text-xs text-primary-muted max-w-32 break-all mt-1">
                        {row.id}
                      </p>
                    </td>
                    <td className="p-4">
                      <strong>{row.vehicleSnapshot.title}</strong>
                      <p className="text-xs mt-1">
                        {[
                          row.vehicleSnapshot.variant,
                          row.vehicleSnapshot.colour,
                          row.registrationState
                            ? `Registration ${row.registrationState}`
                            : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </td>
                    <td className="p-4">
                      <a
                        className="text-primary-accent"
                        href={'tel:+91' + row.phone}
                      >
                        {row.phone}
                      </a>
                      <br />
                      <a
                        className="text-primary-accent break-all"
                        href={'mailto:' + encodeURIComponent(row.email)}
                      >
                        {row.email}
                      </a>
                    </td>
                    <td className="p-4">
                      <select
                        aria-label={'Quotation status ' + row.id}
                        className="border rounded-lg p-2"
                        value={row.status}
                        onChange={(e) => void updateStatus(row, e.target.value)}
                      >
                        {['NEW', 'CONTACTED', 'CLOSED'].map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                    </td>
                    <td className="p-4">
                      {row.revisions[0] ? (
                        <>
                          <p>Revision {row.revisions[0].number}</p>
                          <p>{money(row.revisions[0].totalPaise)}</p>
                        </>
                      ) : (
                        'Not prepared'
                      )}
                    </td>
                    <td className="p-4 space-y-2">
                      <button
                        className="btn-secondary text-xs"
                        onClick={() => void prepare(row)}
                      >
                        Prepare quotation
                      </button>
                      {row.revisions[0] && (
                        <div className="flex flex-col gap-2">
                          <button
                            className="btn-primary text-xs"
                            onClick={() => void download(row)}
                          >
                            Download PDF
                          </button>
                          <button
                            className="btn-secondary text-xs"
                            onClick={() => void download(row, 'xlsx')}
                          >
                            Download Excel
                          </button>
                        </div>
                      )}
                      {canDelete && (
                        <button
                          className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                          onClick={() => void removeQuotation(row)}
                          disabled={deletingId === row.id}
                        >
                          {deletingId === row.id ? 'Deleting…' : 'Delete'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!loading && !rows.length && (
              <p className="p-8 text-primary-muted">
                No quotation requests found.
              </p>
            )}
          </div>
          <div className="flex justify-between items-center gap-3 text-sm">
            <p>
              {total} requests · Page {page}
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
                disabled={page * 20 >= total || loading}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="prepare-quotation-title"
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
        className="rounded-2xl p-6 w-[min(95vw,850px)] max-h-[90vh] overflow-y-auto m-auto backdrop:bg-primary-text/60 text-primary-text"
      >
        <div className="flex justify-between items-center gap-4">
          <h2 id="prepare-quotation-title" className="text-xl font-bold">
            Prepare quotation
          </h2>
          <button
            disabled={busy}
            className="btn-secondary"
            onClick={() => dialog.current?.close()}
            aria-label="Close quotation preparation"
          >
            ✕
          </button>
        </div>
        {selected && (
          <>
            <p className="text-sm text-primary-muted my-4">
              {selected.vehicleSnapshot.title} · {selected.phone} ·{' '}
              {selected.email}
              {selected.registrationState
                ? ` · Registration ${selected.registrationState}`
                : ''}
            </p>
            {review ? (
              <div className="space-y-4">
                <h3 className="font-semibold">Review price quotation</h3>
                {(draft.vehicleImageDataUrl ||
                  selected.vehicleImageUrl) && (
                  <img
                    src={
                      draft.vehicleImageDataUrl ||
                      selected.vehicleImageUrl ||
                      ''
                    }
                    alt="Quotation car photo"
                    className="max-h-40 object-contain"
                  />
                )}
                <p className="text-xs text-primary-muted">
                  {draft.vehicleImageDataUrl
                    ? 'Using the uploaded car photo.'
                    : selected.vehicleImageUrl
                      ? `Using the ${selected.vehicleSnapshot.colour || 'selected'} colour photo from the car listing.`
                      : 'No car photo on this listing — go back and upload one so the quotation shows the car.'}
                </p>
                <p className="whitespace-pre-wrap">
                  {draft.customerName} · {draft.customerLocation}
                </p>
                <p className="whitespace-pre-wrap">
                  {draft.issuerName}
                  <br />
                  {draft.issuerAddress}
                  <br />
                  {draft.issuerContact}
                </p>
                <p>
                  Valid through {draft.validUntil}
                  {draft.deliveryEstimate
                    ? ' · Delivery: ' + draft.deliveryEstimate
                    : ''}
                </p>
                <dl className="divide-y">
                  {calculation().items.map((item, i) => (
                    <div key={i} className="flex justify-between gap-5 py-3">
                      <dt>
                        {item.label}
                        <span className="block text-xs text-primary-muted whitespace-pre-wrap">
                          {item.note}
                        </span>
                      </dt>
                      <dd>
                        {item.kind === 'DISCOUNT' ? '- ' : ''}
                        {money(item.amountPaise)}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="text-xl font-bold">
                  Total: {money(calculation().totalPaise)}
                </p>
                <p className="whitespace-pre-wrap text-sm">{draft.terms}</p>
                {draft.bankingDetails && (
                  <div>
                    <h4 className="font-semibold">Banking Credentials</h4>
                    <p className="whitespace-pre-wrap text-sm">
                      {draft.bankingDetails}
                    </p>
                  </div>
                )}
                {draft.companyRegistration && (
                  <p className="whitespace-pre-wrap text-sm">
                    {draft.companyRegistration}
                  </p>
                )}
                <div className="flex gap-3">
                  <button
                    disabled={busy}
                    className="btn-secondary"
                    onClick={() => setReview(false)}
                  >
                    Back to edit
                  </button>
                  <button
                    disabled={busy}
                    className="btn-primary disabled:opacity-50"
                    onClick={() => void createRevision()}
                  >
                    {busy ? 'Creating…' : 'Confirm and create PDF'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={reviewForm} className="space-y-5">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={async () => {
                    if (!token) return;
                    try {
                      const common = await api.get<QuotationCommonSettings>(
                        '/quotations/settings',
                        token,
                      );
                      setDraft((current) => ({
                        ...current,
                        ...commonQuotationDraft(common),
                      }));
                      setFormError('');
                    } catch (cause) {
                      setFormError(
                        cause instanceof Error
                          ? cause.message
                          : 'Could not load common details.',
                      );
                    }
                  }}
                >
                  Apply saved common details
                </button>
                <div className="grid sm:grid-cols-2 gap-4">
                  {field('customerName', 'Customer name', 120)}
                  {field('customerLocation', 'Customer location', 300)}
                  {field('issuerName', 'Seller name', 150)}
                  {field('issuerContact', 'Seller contact', 150)}
                  {field('issuerAddress', 'Seller address', 500, true)}
                  {field(
                    'companyRegistration',
                    'Company registration details',
                    300,
                    true,
                    false,
                  )}
                  {field(
                    'bankingDetails',
                    'Banking credentials',
                    1000,
                    true,
                    false,
                  )}
                  {field('validUntil', 'Valid through', 10)}
                  {field(
                    'deliveryEstimate',
                    'Estimated delivery',
                    120,
                    false,
                    false,
                  )}
                </div>
                <label className="block text-sm font-semibold">
                  Car photo for quotation (PNG or JPEG, up to 512 KB)
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    className={inputClass}
                    onChange={async (event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      if (
                        !['image/png', 'image/jpeg'].includes(file.type) ||
                        file.size > 512 * 1024
                      ) {
                        setFormError(
                          'Upload a PNG or JPEG car photo up to 512 KB.',
                        );
                        event.target.value = '';
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => {
                        setDraft((current) => ({
                          ...current,
                          vehicleImageDataUrl: String(reader.result),
                        }));
                        setFormError('');
                      };
                      reader.onerror = () =>
                        setFormError(
                          'Could not read the car photo. Please try again.',
                        );
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
                {draft.vehicleImageDataUrl && (
                  <div>
                    <img
                      src={draft.vehicleImageDataUrl}
                      alt="Quotation car photo"
                      className="max-h-32 object-contain"
                    />
                    <button
                      type="button"
                      className="btn-secondary mt-2"
                      onClick={() =>
                        setDraft((current) => ({
                          ...current,
                          vehicleImageDataUrl: '',
                        }))
                      }
                    >
                      Remove car photo
                    </button>
                  </div>
                )}
                {!draft.vehicleImageDataUrl && (
                  <p className="text-xs text-primary-muted">
                    {selected.vehicleImageUrl
                      ? `No upload chosen — the ${selected.vehicleSnapshot.colour || 'selected'} colour photo from the car listing will be used.`
                      : 'No upload chosen and this car has no listing photo, so the quotation will have no car image.'}
                  </p>
                )}
                <div className="rounded-xl border border-primary-border p-4 space-y-3">
                  <h3 className="font-semibold">Fill from price list</h3>
                  <p className="text-xs text-primary-muted">
                    Search the dealer price sheet to fill ex-showroom, TCS,
                    insurance, registration and other charges automatically.
                  </p>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <label className="text-xs sm:col-span-2">
                      Search car
                      <input
                        className={inputClass}
                        placeholder="Make, model or variant — e.g. KYLAQ SIGNATURE"
                        value={priceQuery}
                        onChange={(e) => setPriceQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void searchPrices();
                          }
                        }}
                      />
                    </label>
                    <label className="text-xs">
                      Registration state
                      <select
                        className={inputClass}
                        value={priceState}
                        onChange={(e) => setPriceState(e.target.value)}
                      >
                        <option value="">Use sheet default</option>
                        {['PY', 'BH', 'TN'].map((value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={priceBusy || priceQuery.trim().length < 2}
                    onClick={() => void searchPrices()}
                  >
                    {priceBusy ? 'Searching…' : 'Search price list'}
                  </button>
                  {priceMatches.length > 0 && (
                    <ul className="divide-y">
                      {priceMatches.map((match) => (
                        <li
                          key={match.id}
                          className="py-3 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <strong>
                              {match.make} {match.model} {match.variant}
                            </strong>
                            <p className="text-xs text-primary-muted">
                              {match.year} · {match.fuelType} ·{' '}
                              {match.transmission} ·{' '}
                              {match.colour || 'no colour'} ·{' '}
                              {money(match.exShowroomRupees * 100)} ex-showroom
                              {match.stock ? ' · ' + match.stock : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            className="btn-secondary text-xs"
                            onClick={() => applyPrice(match)}
                          >
                            Use this price
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {priceNote && (
                    <p className="text-xs text-primary-muted">{priceNote}</p>
                  )}
                </div>
                <h3 className="font-semibold">Price breakdown</h3>
                <p className="text-xs text-primary-muted">
                  Enter approved INR amounts. Taxes and charges are supplied by
                  staff; rates are not calculated automatically.
                </p>
                {draft.items.map((item, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-primary-border p-4 space-y-3"
                  >
                    <div className="grid sm:grid-cols-3 gap-3">
                      <label className="text-xs">
                        Item {i + 1}
                        <input
                          required
                          maxLength={100}
                          className={inputClass}
                          value={item.label}
                          onChange={(e) =>
                            changeItem(i, 'label', e.target.value)
                          }
                        />
                      </label>
                      <label className="text-xs">
                        Type {i + 1}
                        <select
                          className={inputClass}
                          value={item.kind}
                          onChange={(e) =>
                            changeItem(i, 'kind', e.target.value)
                          }
                        >
                          <option value="CHARGE">Charge</option>
                          <option value="DISCOUNT">Discount</option>
                        </select>
                      </label>
                      <label className="text-xs">
                        Amount INR {i + 1}
                        <input
                          required
                          inputMode="decimal"
                          className={inputClass}
                          value={item.amount}
                          onChange={(e) =>
                            changeItem(i, 'amount', e.target.value)
                          }
                        />
                      </label>
                    </div>
                    <label className="block text-xs">
                      Item note {i + 1}
                      <textarea
                        rows={2}
                        maxLength={300}
                        className={inputClass}
                        value={item.note}
                        onChange={(e) => changeItem(i, 'note', e.target.value)}
                      />
                    </label>
                    {draft.items.length > 1 && (
                      <button
                        type="button"
                        className="text-red-700 text-xs"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            items: draft.items.filter((_, n) => n !== i),
                          })
                        }
                      >
                        Remove item {i + 1}
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  disabled={draft.items.length >= 20}
                  className="btn-secondary"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      items: [
                        ...draft.items,
                        { label: '', note: '', kind: 'CHARGE', amount: '0' },
                      ],
                    })
                  }
                >
                  Add price item
                </button>
                {field('terms', 'Quotation terms', 3000, true)}
                <button type="submit" className="btn-primary w-full">
                  Review quotation
                </button>
              </form>
            )}
            {formError && (
              <p role="alert" className="text-red-700 text-sm mt-4">
                {formError}
              </p>
            )}
          </>
        )}
      </dialog>
      <dialog
        ref={manualDialog}
        aria-labelledby="manual-quotation-title"
        onCancel={(event) => {
          if (manualBusy) event.preventDefault();
        }}
        onClose={() => setManualOpen(false)}
        className="rounded-2xl p-6 w-[min(95vw,720px)] max-h-[90vh] overflow-y-auto m-auto backdrop:bg-primary-text/60 text-primary-text"
      >
        <div className="flex justify-between items-center gap-4">
          <h2 id="manual-quotation-title" className="text-xl font-bold">
            New quotation
          </h2>
          <button
            disabled={manualBusy}
            className="btn-secondary"
            onClick={closeManual}
            aria-label="Close new quotation"
          >
            ✕
          </button>
        </div>
        <p className="text-sm text-primary-muted my-4">
          For walk-in or phone customers who did not use the website form. The
          request is recorded against your staff account, then priced in the
          same review drawer.
        </p>
        <form onSubmit={(event) => void submitManual(event)} className="space-y-4">
          <label className="block text-sm">
            Search the inventory car
            <input
              className={inputClass}
              value={manualQuery}
              maxLength={80}
              placeholder="Make, model, variant or slug"
              onChange={(event) => {
                setManualQuery(event.target.value);
                setManualVehicle(null);
                setManualColour('');
              }}
            />
          </label>
          {manualSearching && (
            <p className="text-xs text-primary-muted">Searching cars…</p>
          )}
          {!manualSearching && !manualOptions.length && (
            <p className="text-xs text-primary-muted">
              No inventory car matches this search.
            </p>
          )}
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {manualOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => {
                  setManualVehicle(option);
                  setManualColour(option.colours[0]?.id ?? '');
                }}
                className={`w-full text-left border rounded-lg p-3 text-sm ${
                  manualVehicle?.id === option.id
                    ? 'border-primary-accent bg-primary-bg'
                    : 'border-primary-border bg-white'
                }`}
              >
                <span className="font-semibold">{option.title}</span>
                {option.variant ? ' · ' + option.variant : ''}
                <span className="block text-xs text-primary-muted mt-1">
                  {option.live ? 'Live on the website' : 'Not published'} ·{' '}
                  {option.colours.length} colour
                  {option.colours.length === 1 ? '' : 's'}
                </span>
              </button>
            ))}
          </div>
          {manualVehicle && (
            <>
              <label className="block text-sm">
                Colour
                <select
                  className={inputClass}
                  value={manualColour}
                  onChange={(event) => setManualColour(event.target.value)}
                >
                  <option value="">No colour selected</option>
                  {manualVehicle.colours.map((colour) => (
                    <option key={colour.id} value={colour.id}>
                      {colour.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block text-sm">
                  Customer phone
                  <input
                    required
                    className={inputClass}
                    value={manualPhone}
                    maxLength={16}
                    inputMode="tel"
                    placeholder="9840012345"
                    onChange={(event) => setManualPhone(event.target.value)}
                  />
                </label>
                <label className="block text-sm">
                  Customer email
                  <input
                    required
                    type="email"
                    className={inputClass}
                    value={manualEmail}
                    maxLength={254}
                    onChange={(event) => setManualEmail(event.target.value)}
                  />
                </label>
              </div>
              <label className="block text-sm">
                Registration state
                <select
                  className={inputClass}
                  value={manualState}
                  onChange={(event) => setManualState(event.target.value)}
                >
                  <option value="">Not decided yet</option>
                  {['PY', 'BH', 'TN'].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  required
                  className="mt-1"
                  checked={manualConsent}
                  onChange={(event) => setManualConsent(event.target.checked)}
                />
                The customer agreed to be contacted about this quotation and to
                receive the priced document.
              </label>
            </>
          )}
          {manualError && (
            <p role="alert" className="text-red-700 text-sm">
              {manualError}
            </p>
          )}
          <button
            type="submit"
            className="btn-primary w-full"
            disabled={manualBusy || !manualVehicle || !manualConsent}
          >
            {manualBusy ? 'Creating request…' : 'Create request and price it'}
          </button>
        </form>
      </dialog>
    </div>
  );
}
