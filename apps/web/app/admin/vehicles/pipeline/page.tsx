'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { api, assetUrl } from '@/lib/api-client';
import { formatPrice, type AdminVehicle } from '@/lib/configurator-types';
import { featureCategory, FEATURE_CATEGORIES, groupFeatures, specLabel } from '@/lib/vehicle-display';
import { Card, Notice, smallBtn, primaryBtn, inputClass } from '@/components/configurator/admin-ui';

const STATE_LABELS: Record<string, string> = {
  TN: 'TN — Tamil Nadu',
  PY: 'PY — Puducherry',
  BH: 'BH — Bharat series',
};

const BODY_TYPES = ['SUV', 'Compact SUV', 'Sedan', 'Hatchback', 'MPV', 'MUV', 'Coupe', 'Convertible', 'Sports Car', 'Luxury Sedan', 'Luxury SUV', 'Pickup Truck', 'Van', 'Crossover', 'Other'];
const FUEL_TYPES = ['Petrol', 'Diesel', 'CNG', 'LPG', 'Hybrid', 'Mild Hybrid', 'Strong Hybrid', 'Plug-in Hybrid', 'Electric', 'Hydrogen', 'Other'];
const TRANSMISSIONS = ['Manual', 'Automatic', 'AMT', 'CVT', 'DCT', 'DSG', 'Torque Converter', 'e-CVT', 'Single-Speed Automatic', 'Other'];
const DRIVETRAINS = ['FWD', 'RWD', 'AWD', '4WD', '4x4', 'Other'];

type EnrichReport = {
  specificationsAdded: number;
  featuresAdded: number;
  photosAdded: number;
  warnings: string[];
  message: string;
};

type EditDraft = {
  registrationState: string;
  price: string;
  priceVerified: boolean;
  market: string;
  bodyStyle: string;
  fuelType: string;
  transmission: string;
  drivetrain: string;
  generation: string;
  description: string;
  manufacturerUrl: string;
};

type SpecRow = { key: string; value: string };
type FeatureDraft = { name: string; category: string };

export default function VehicleReviewPage() {
  return <Suspense fallback={<p className="p-8">Loading vehicle review…</p>}><ReviewContent /></Suspense>;
}

function ReviewContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { token } = useAuth();
  const vehicleId = searchParams.get('id');

  const [vehicle, setVehicle] = useState<AdminVehicle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [enriching, setEnriching] = useState(false);
  const [action, setAction] = useState('');
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<EditDraft | null>(null);
  const [specRows, setSpecRows] = useState<SpecRow[]>([]);
  const [featureDrafts, setFeatureDrafts] = useState<FeatureDraft[]>([]);
  const [newFeature, setNewFeature] = useState<FeatureDraft>({ name: '', category: 'Other' });
  const autoRan = useRef(false);

  const fetchVehicle = useCallback(async () => {
    if (!vehicleId || !token) return;
    try {
      setVehicle(await api.get<AdminVehicle>(`/admin/configurator/vehicles/${vehicleId}`, token));
      setError('');
    } catch (cause: any) {
      setError(cause.message || 'Could not load this vehicle.');
    } finally {
      setLoading(false);
    }
  }, [vehicleId, token]);

  useEffect(() => { void fetchVehicle(); }, [fetchVehicle]);

  const enrich = useCallback(async (automatic: boolean) => {
    if (!vehicleId || !token || enriching) return;
    setEnriching(true);
    setWarnings([]);
    setNotice(automatic ? 'Filling specifications, features and colour photos from manufacturer data…' : 'Fetching manufacturer details…');
    try {
      const result = await api.post<{ report: EnrichReport }>(`/admin/configurator/vehicles/${vehicleId}/enrich`, {}, token);
      const report = result.report;
      setNotice(report?.message || 'Manufacturer details updated.');
      setWarnings(report?.warnings ?? []);
      await fetchVehicle();
    } catch (cause: any) {
      setNotice('');
      setWarnings([cause?.message || 'Manufacturer details could not be fetched. You can add them with Edit details.']);
    } finally {
      setEnriching(false);
    }
  }, [vehicleId, token, enriching, fetchVehicle]);

  // Price-sheet imports arrive with only price, fuel and colour. Fill the rest
  // from the same manufacturer sources the Add Vehicle wizard uses.
  useEffect(() => {
    if (!vehicle || !token || autoRan.current) return;
    autoRan.current = true;
    const specCount = Object.keys(vehicle.specifications ?? {}).length;
    const featureCount = vehicle.features?.length ?? 0;
    const photoCount = vehicle.colours.filter((colour) => colour.renderingParameters?.imageUrl).length;
    if (!specCount && !featureCount && !photoCount) void enrich(true);
  }, [vehicle, token, enrich]);

  if (!vehicleId) return <div className="p-8 text-primary-muted">No vehicle selected.</div>;
  if (loading) return <div className="p-8">Loading vehicle review…</div>;
  if (!vehicle) return <div className="p-8 text-red-600">{error || 'Vehicle not found.'} <button onClick={fetchVehicle} className={smallBtn}>Retry</button></div>;

  const published = vehicle.publicationStatus === 'PUBLISHED';
  const colours = vehicle.colours ?? [];
  const photos = colours.filter((colour) => colour.renderingParameters?.imageUrl);
  const specifications = vehicle.specifications ?? {};
  const specEntries = Object.entries(specifications).filter(([, value]) => String(value ?? '').trim());
  const features = vehicle.features ?? [];
  const featureGroups = groupFeatures(features);
  const title = `${vehicle.year} ${vehicle.brand.name} ${vehicle.model.name}${vehicle.variant ? ` — ${vehicle.variant}` : ''}`;

  const run = async (label: string, request: () => Promise<unknown>) => {
    setAction(label);
    setError('');
    try {
      await request();
      await fetchVehicle();
    } catch (cause: any) {
      setError(cause.message || 'That action failed.');
    } finally {
      setAction('');
    }
  };

  const publish = () => run('Publishing…', () => api.post(`/admin/configurator/vehicles/${vehicleId}/publish?marketingOnly=false`, {}, token ?? undefined));
  const unpublish = () => run('Unpublishing…', () => api.post(`/admin/configurator/vehicles/${vehicleId}/unpublish`, {}, token ?? undefined));

  const startEdit = () => {
    if (!vehicle) return;
    setDraft({
      registrationState: vehicle.registrationState ?? '',
      price: String(vehicle.price ?? 0),
      priceVerified: Boolean(vehicle.priceVerified),
      market: vehicle.market ?? '',
      bodyStyle: vehicle.bodyStyle ?? '',
      fuelType: vehicle.fuelType ?? '',
      transmission: vehicle.transmission ?? '',
      drivetrain: vehicle.drivetrain ?? '',
      generation: vehicle.generation ?? '',
      description: vehicle.description ?? '',
      manufacturerUrl: vehicle.manufacturerUrl ?? '',
    });
    setSpecRows(Object.entries(specifications).map(([key, value]) => ({ key, value: String(value ?? '') })));
    setFeatureDrafts(features.map((feature) => ({ name: feature.name, category: featureCategory(feature.name, feature.category) })));
    setNewFeature({ name: '', category: 'Other' });
    setNotice('');
    setWarnings([]);
    setEditing(true);
  };

  const cancelEdit = () => {
    setEditing(false);
    setDraft(null);
    setSpecRows([]);
    setFeatureDrafts([]);
  };

  const saveEdit = async () => {
    if (!draft || saving) return;
    setSaving(true);
    setError('');
    try {
      const specificationPayload: Record<string, string> = {};
      specRows.forEach((row) => {
        const key = row.key.trim();
        const value = row.value.trim();
        if (key && value) specificationPayload[key] = value;
      });
      await api.put(`/admin/configurator/vehicles/${vehicleId}`, {
        registrationState: draft.registrationState || undefined,
        price: Math.max(0, Math.round(Number(draft.price) || 0)),
        priceVerified: draft.priceVerified,
        market: draft.market.trim() || undefined,
        bodyType: draft.bodyStyle.trim() || undefined,
        fuelType: draft.fuelType.trim() || undefined,
        transmission: draft.transmission.trim() || undefined,
        drivetrain: draft.drivetrain.trim() || undefined,
        generation: draft.generation.trim() || undefined,
        description: draft.description.trim() || undefined,
        manufacturerUrl: draft.manufacturerUrl.trim() || undefined,
        specifications: specificationPayload,
        features: featureDrafts
          .map((feature) => ({ name: feature.name.trim(), category: feature.category }))
          .filter((feature) => feature.name),
      }, token ?? undefined);
      await fetchVehicle();
      setEditing(false);
      setNotice('Vehicle details saved.');
    } catch (cause: any) {
      setError(cause.message || 'Could not save these details.');
    } finally {
      setSaving(false);
    }
  };

  const addFeature = () => {
    const name = newFeature.name.trim();
    if (!name || featureDrafts.some((feature) => feature.name.toLowerCase() === name.toLowerCase())) return;
    setFeatureDrafts((current) => [...current, { name, category: newFeature.category }]);
    setNewFeature({ name: '', category: newFeature.category });
  };

  const setField = <K extends keyof EditDraft>(key: K, value: EditDraft[K]) =>
    setDraft((current) => (current ? { ...current, [key]: value } : current));

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <button onClick={() => router.push('/admin/vehicles')} className="mb-2 text-caption text-primary-muted hover:text-primary-text">← Back to vehicles</button>
          <h1 className="text-heading-lg font-semibold text-primary-text">{title}</h1>
          <p className="mt-1 text-body-sm text-primary-muted">
            {[vehicle.registrationState ? STATE_LABELS[vehicle.registrationState] ?? vehicle.registrationState : null, vehicle.market, vehicle.bodyStyle, `${colours.length} colour${colours.length === 1 ? '' : 's'}`, `${specEntries.length} specs`].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {published ? (
            <span className="rounded-full bg-green-50 px-3 py-1 text-caption font-semibold text-green-700">LIVE</span>
          ) : (
            <span className="rounded-full bg-amber-50 px-3 py-1 text-caption font-semibold text-amber-700">Draft — unpublished</span>
          )}
          {!editing && (
            <>
              <button type="button" onClick={() => void enrich(false)} disabled={enriching} className={smallBtn}>
                {enriching ? 'Fetching…' : 'Refresh from manufacturer'}
              </button>
              <button type="button" onClick={startEdit} className={smallBtn}>Edit details</button>
            </>
          )}
        </div>
      </div>

      {error && <Notice tone="error">{error}</Notice>}
      {notice && <Notice tone={enriching ? 'info' : warnings.length ? 'warn' : 'success'}>{notice}</Notice>}
      {warnings.map((warning) => <Notice key={warning} tone="warn">{warning}</Notice>)}

      {editing && draft ? (
        <div className="sticky top-2 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-border bg-white/95 p-3 shadow-sm backdrop-blur">
          <p className="text-body-sm text-primary-muted">Editing details. Changes are visible on the public page after saving.</p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={cancelEdit} disabled={saving} className={smallBtn}>Cancel</button>
            <button type="button" onClick={() => void saveEdit()} disabled={saving} className={primaryBtn}>{saving ? 'Saving…' : 'Save details'}</button>
          </div>
        </div>
      ) : null}

      <Card title="Vehicle & price details">
        {editing && draft ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block">
              <span className="text-caption uppercase tracking-wide text-primary-muted">Registration state</span>
              <select className={`${inputClass} mt-1`} value={draft.registrationState} onChange={(event) => setField('registrationState', event.target.value)}>
                <option value="">Not set</option>
                <option value="TN">TN — Tamil Nadu</option>
                <option value="PY">PY — Puducherry</option>
                <option value="BH">BH — Bharat series</option>
              </select>
            </label>
            <label className="block">
              <span className="text-caption uppercase tracking-wide text-primary-muted">Ex-showroom price (₹)</span>
              <input className={`${inputClass} mt-1`} type="number" min={0} value={draft.price} onChange={(event) => setField('price', event.target.value)} />
            </label>
            <label className="flex items-center gap-2 self-end rounded-lg border border-primary-border px-3 py-2.5">
              <input type="checkbox" checked={draft.priceVerified} onChange={(event) => setField('priceVerified', event.target.checked)} />
              <span className="text-body-sm text-primary-text">Price verified against the price sheet</span>
            </label>
            <label className="block">
              <span className="text-caption uppercase tracking-wide text-primary-muted">Market</span>
              <input className={`${inputClass} mt-1`} value={draft.market} onChange={(event) => setField('market', event.target.value)} />
            </label>
            <label className="block">
              <span className="text-caption uppercase tracking-wide text-primary-muted">Body style</span>
              <select className={`${inputClass} mt-1`} value={draft.bodyStyle} onChange={(event) => setField('bodyStyle', event.target.value)}>
                {[draft.bodyStyle, ...BODY_TYPES.filter((value) => value !== draft.bodyStyle)].filter(Boolean).map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-caption uppercase tracking-wide text-primary-muted">Fuel</span>
              <select className={`${inputClass} mt-1`} value={draft.fuelType} onChange={(event) => setField('fuelType', event.target.value)}>
                {[draft.fuelType, ...FUEL_TYPES.filter((value) => value !== draft.fuelType)].filter(Boolean).map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-caption uppercase tracking-wide text-primary-muted">Transmission</span>
              <select className={`${inputClass} mt-1`} value={draft.transmission} onChange={(event) => setField('transmission', event.target.value)}>
                {[draft.transmission, ...TRANSMISSIONS.filter((value) => value !== draft.transmission)].filter(Boolean).map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-caption uppercase tracking-wide text-primary-muted">Drivetrain</span>
              <select className={`${inputClass} mt-1`} value={draft.drivetrain} onChange={(event) => setField('drivetrain', event.target.value)}>
                <option value="">Not set</option>
                {[draft.drivetrain, ...DRIVETRAINS.filter((value) => value !== draft.drivetrain)].filter(Boolean).map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-caption uppercase tracking-wide text-primary-muted">Generation</span>
              <input className={`${inputClass} mt-1`} value={draft.generation} onChange={(event) => setField('generation', event.target.value)} />
            </label>
            <label className="block sm:col-span-2 lg:col-span-2">
              <span className="text-caption uppercase tracking-wide text-primary-muted">Manufacturer page</span>
              <input className={`${inputClass} mt-1`} value={draft.manufacturerUrl} onChange={(event) => setField('manufacturerUrl', event.target.value)} placeholder="https://…" />
            </label>
            <label className="block sm:col-span-2 lg:col-span-3">
              <span className="text-caption uppercase tracking-wide text-primary-muted">Description</span>
              <textarea className={`${inputClass} mt-1 min-h-[90px]`} value={draft.description} onChange={(event) => setField('description', event.target.value)} />
            </label>
            <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-3">
              <button type="button" onClick={cancelEdit} disabled={saving} className={smallBtn}>Cancel</button>
              <button type="button" onClick={() => void saveEdit()} disabled={saving} className={primaryBtn}>{saving ? 'Saving…' : 'Save details'}</button>
            </div>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Detail label="Make" value={vehicle.brand.name} />
            <Detail label="Model" value={vehicle.model.name} />
            <Detail label="Variant" value={vehicle.variant} />
            <Detail label="Model year" value={vehicle.year} />
            <Detail label="Registration" value={vehicle.registrationState ? STATE_LABELS[vehicle.registrationState] ?? vehicle.registrationState : 'Not set'} />
            <Detail label="Market" value={vehicle.market} />
            <Detail label="Body style" value={vehicle.bodyStyle} />
            <Detail label="Fuel" value={vehicle.fuelType} />
            <Detail label="Transmission" value={vehicle.transmission} />
            <Detail label="Drivetrain" value={vehicle.drivetrain} />
            <Detail label="Generation" value={vehicle.generation} />
            <Detail label="Exterior colour" value={colours[0]?.name} />
            <Detail label="Ex-showroom price" value={formatPrice(vehicle.price, vehicle.currency)} hint={vehicle.priceVerified ? 'Verified against the price sheet' : 'Not marked as verified'} />
            <Detail label="Manufacturer page" value={vehicle.manufacturerUrl} href={vehicle.manufacturerUrl ?? undefined} />
          </div>
        )}
        {!editing && vehicle.description ? (
          <p className="mt-5 border-t border-gray-100 pt-4 text-body-sm leading-6 text-primary-muted">{vehicle.description}</p>
        ) : null}
      </Card>

      <Card
        title={`Specifications (${specEntries.length})`}
        actions={!editing ? <button type="button" onClick={() => void enrich(false)} disabled={enriching} className={smallBtn}>{enriching ? 'Fetching…' : 'Fill missing details'}</button> : undefined}
      >
        {editing ? (
          <div className="space-y-2">
            {specRows.length === 0 && <p className="text-body-sm text-primary-muted">No specifications yet. Add a row, or cancel and use Refresh from manufacturer.</p>}
            {specRows.map((row, index) => (
              <div key={index} className="flex flex-col gap-2 sm:flex-row">
                <input
                  className={`${inputClass} sm:w-64`}
                  value={row.key}
                  placeholder="Field, e.g. engineCapacity"
                  aria-label={`Specification ${index + 1} field`}
                  onChange={(event) => setSpecRows((current) => current.map((item, i) => (i === index ? { ...item, key: event.target.value } : item)))}
                />
                <input
                  className={inputClass}
                  value={row.value}
                  placeholder="Value, e.g. 1197 cc"
                  aria-label={`Specification ${index + 1} value`}
                  onChange={(event) => setSpecRows((current) => current.map((item, i) => (i === index ? { ...item, value: event.target.value } : item)))}
                />
                <button type="button" className={`${smallBtn} self-start text-red-700`} onClick={() => setSpecRows((current) => current.filter((_, i) => i !== index))}>Remove</button>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button type="button" className={smallBtn} onClick={() => setSpecRows((current) => [...current, { key: '', value: '' }])}>+ Add specification</button>
              <button type="button" onClick={() => void saveEdit()} disabled={saving} className={primaryBtn}>{saving ? 'Saving…' : 'Save details'}</button>
            </div>
            <p className="text-caption text-primary-muted">Known fields such as engineCapacity, maxPower and wheelbase display with friendly labels. Custom keys are shown as typed.</p>
          </div>
        ) : specEntries.length ? (
          <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {specEntries.map(([key, value]) => (
              <div key={key} className="flex items-start justify-between gap-4 border-b border-gray-100 pb-2">
                <span className="text-body-sm text-primary-muted">{specLabel(key)}</span>
                <span className="text-right text-body-sm font-medium text-primary-text">{String(value)}</span>
              </div>
            ))}
          </div>
        ) : (
          <Notice tone="warn">
            No specifications yet. Use <strong>Fill missing details</strong> to fetch them from manufacturer data, or add them with Edit details.
          </Notice>
        )}
      </Card>

      <Card title={`Features (${features.length})`}>
        {editing ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {featureDrafts.length === 0 && <p className="text-body-sm text-primary-muted">No features yet. Add the equipment this variant has.</p>}
              {featureDrafts.map((feature, index) => (
                <span key={`${feature.name}-${index}`} className="inline-flex items-center gap-1.5 rounded-full border border-primary-border bg-white px-3 py-1 text-caption text-primary-text">
                  {feature.name}
                  <span className="text-primary-muted">· {feature.category}</span>
                  <button type="button" aria-label={`Remove ${feature.name}`} className="ml-0.5 text-primary-muted hover:text-red-600" onClick={() => setFeatureDrafts((current) => current.filter((_, i) => i !== index))}>×</button>
                </span>
              ))}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                className={inputClass}
                value={newFeature.name}
                placeholder="Add a feature, e.g. Ventilated Seats"
                onChange={(event) => setNewFeature((current) => ({ ...current, name: event.target.value }))}
                onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addFeature(); } }}
              />
              <select className={`${inputClass} sm:w-40`} value={newFeature.category} onChange={(event) => setNewFeature((current) => ({ ...current, category: event.target.value }))}>
                {FEATURE_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
              </select>
              <button type="button" className={smallBtn} onClick={addFeature}>Add</button>
            </div>
            <button type="button" onClick={() => void saveEdit()} disabled={saving} className={primaryBtn}>{saving ? 'Saving…' : 'Save details'}</button>
          </div>
        ) : features.length ? (
          <div className="space-y-4">
            {featureGroups.map(([category, names]) => (
              <div key={category}>
                <p className="mb-2 text-caption font-semibold uppercase tracking-wide text-primary-muted">{category}</p>
                <div className="flex flex-wrap gap-2">
                  {names.map((name) => (
                    <span key={name} className="rounded-full bg-[#F2FBF0] px-3 py-1 text-caption text-primary-text">{name}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Notice tone="warn">
            No features yet. Use <strong>Fill missing details</strong> to fetch manufacturer equipment, or add them with Edit details.
          </Notice>
        )}
      </Card>

      <Card title={`Colour photos (${photos.length}/${colours.length})`}>
        {photos.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {photos.map((colour) => (
              <figure key={colour.id} className="overflow-hidden rounded-lg border border-gray-200">
                <img src={assetUrl(colour.renderingParameters?.imageUrl)!} alt={colour.name} className="h-24 w-full object-cover" />
                <figcaption className="flex items-center gap-1.5 px-2 py-1.5 text-caption text-primary-muted">
                  <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: colour.previewHex }} />
                  <span className="truncate">{colour.name}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <Notice tone="warn">
            No manufacturer colour photos are attached. Use <strong>Refresh from manufacturer</strong> above, or add colours with photos from Add Vehicle.
          </Notice>
        )}
        <p className="mt-3 text-caption text-primary-muted">Manufacturer imagery is current-model reference; confirm colour availability for this variant before publishing.</p>
      </Card>

      <Card title={published ? 'Live on the site' : 'Publish this car'}>
        {published ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="flex-1 text-body-sm text-primary-muted">
              This car is visible to customers. Unpublish it to take it offline while keeping all details.
            </p>
            <a href={`/vehicles/${vehicle.slug}`} target="_blank" rel="noreferrer" className={smallBtn}>View live page</a>
            <button type="button" onClick={unpublish} disabled={!!action} className={`${smallBtn} border-amber-200 text-amber-700`}>
              {action || 'Unpublish'}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <p className="flex-1 text-body-sm text-primary-muted">
              Publishing makes this car visible on the website immediately, using the colour photos above.
            </p>
            <button type="button" onClick={publish} disabled={!!action || editing} className={`${primaryBtn} disabled:opacity-50`}>
              {action || 'Publish now'}
            </button>
          </div>
        )}
      </Card>
    </div>
  );
}

function Detail({ label, value, hint, href }: { label: string; value: string | number | null | undefined; hint?: string; href?: string }) {
  const text = value == null || value === '' ? 'Not set' : String(value);
  const missing = value == null || value === '';
  return (
    <div>
      <p className="text-caption uppercase tracking-wide text-primary-muted">{label}</p>
      {href && !missing ? (
        <a href={href} target="_blank" rel="noreferrer" className="mt-1 block break-all text-body-sm font-medium text-primary-accent hover:underline">{text}</a>
      ) : (
        <p className={`mt-1 text-body-sm font-medium ${missing ? 'text-primary-muted' : 'text-primary-text'}`}>{text}</p>
      )}
      {hint && <p className="text-caption text-primary-muted">{hint}</p>}
    </div>
  );
}
