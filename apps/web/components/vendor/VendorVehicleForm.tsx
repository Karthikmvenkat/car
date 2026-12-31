'use client';

import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, assetUrl } from '@/lib/api-client';
import { useVendorAuth } from '@/components/vendor/VendorAuthContext';
import { StatusBadge } from '@/components/vendor/StatusBadge';
import { VField, VNotice, vBtnGhost, vBtnPrimary, vCard, vInput } from '@/components/vendor/vendor-ui';
import { VendorPortalMeta, VendorVehicle } from '@/components/vendor/types';

type AutoColour = { name: string; previewHex: string; finish?: string; imageUrl?: string };

/**
 * Lookup keys arrive as camelCase ("engineCapacity"), which is how they are
 * stored. The Master Admin's form carries a hand-written label for each one;
 * deriving the label instead keeps every key readable, including any the
 * lookup adds later that no map would know about.
 */
function specLabel(key: string) {
  const spaced = key
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1).toLowerCase();
}

type FormValues = {
  brandId: string;
  modelId: string;
  variant: string;
  year: string;
  registrationNumber: string;
  fuelType: string;
  transmission: string;
  category: string;
  seatingCapacity: string;
  colour: string;
  price: string;
  description: string;
  availability: boolean;
};

const EMPTY: FormValues = {
  brandId: '',
  modelId: '',
  variant: '',
  year: String(new Date().getFullYear()),
  registrationNumber: '',
  fuelType: '',
  transmission: '',
  category: '',
  seatingCapacity: '',
  colour: '',
  price: '',
  description: '',
  availability: true,
};

const REG_RE = /^[A-Z0-9][A-Z0-9 -]{3,19}$/;
const MAX_IMAGES = 8;

type Staged = { file: File; url: string };

export function VendorVehicleForm({ vehicleId }: { vehicleId?: string }) {
  const editing = !!vehicleId;
  const router = useRouter();
  const { token } = useVendorAuth();
  const [meta, setMeta] = useState<VendorPortalMeta | null>(null);
  const [vehicle, setVehicle] = useState<VendorVehicle | null>(null);
  const [form, setForm] = useState<FormValues>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues | 'images', string>>>({});
  const [staged, setStaged] = useState<Staged[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [createdId, setCreatedId] = useState('');

  // Auto-fill. These read the same manufacturer sources the Master Admin
  // uses, and never block the form: whatever they find is a suggestion the
  // vendor can overwrite or ignore, and a lookup that fails says so quietly.
  const [autoVariants, setAutoVariants] = useState<string[]>([]);
  const [variantNote, setVariantNote] = useState('');
  const [autoColours, setAutoColours] = useState<AutoColour[]>([]);
  const [photoNote, setPhotoNote] = useState('Pick make, model and year to fetch manufacturer colours and photos.');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [autoSpecs, setAutoSpecs] = useState<Record<string, string>>({});
  const [autoFeatures, setAutoFeatures] = useState<string[]>([]);
  const [detailsNote, setDetailsNote] = useState('');

  const brandName = useMemo(
    () => meta?.brands.find((b) => b.id === form.brandId)?.name ?? '',
    [meta, form.brandId],
  );
  const modelName = useMemo(
    () => meta?.brands.find((b) => b.id === form.brandId)?.models.find((m) => m.id === form.modelId)?.name ?? '',
    [meta, form.brandId, form.modelId],
  );
  const chosenColour = useMemo(
    () => autoColours.find((c) => c.name.toLowerCase() === form.colour.trim().toLowerCase()),
    [autoColours, form.colour],
  );

  /* Variants for this make and model — debounced, so typing does not spam. */
  useEffect(() => {
    if (!token || !brandName || !modelName) { setAutoVariants([]); setVariantNote(''); return; }
    let live = true;
    const timer = setTimeout(() => {
      const query = new URLSearchParams({ make: brandName, model: modelName });
      api.get<{ variants: string[]; message: string }>(`/vendor/lookup/variants?${query}`, token)
        .then((res) => { if (!live) return; setAutoVariants(res.variants ?? []); setVariantNote(res.message ?? ''); })
        .catch(() => { if (live) { setAutoVariants([]); setVariantNote(''); } });
    }, 500);
    return () => { live = false; clearTimeout(timer); };
  }, [token, brandName, modelName]);

  /* Manufacturer colours and photographs. */
  useEffect(() => {
    const year = Number(form.year);
    if (!token || !brandName || !modelName || !Number.isInteger(year) || year < 1950) {
      setAutoColours([]);
      setPhotoNote('Pick make, model and year to fetch manufacturer colours and photos.');
      return;
    }
    let live = true;
    setPhotoBusy(true);
    const timer = setTimeout(() => {
      const query = new URLSearchParams({ make: brandName, model: modelName, year: String(year) });
      api.get<{ colours: AutoColour[]; message: string }>(`/vendor/lookup/photos?${query}`, token)
        .then((res) => { if (!live) return; setAutoColours(res.colours ?? []); setPhotoNote(res.message ?? ''); })
        .catch(() => { if (live) { setAutoColours([]); setPhotoNote('Photo lookup is unavailable just now. Upload your own photographs below.'); } })
        .finally(() => { if (live) setPhotoBusy(false); });
    }, 700);
    return () => { live = false; clearTimeout(timer); setPhotoBusy(false); };
  }, [token, brandName, modelName, form.year]);

  /* Specifications and features for the chosen variant. */
  useEffect(() => {
    const year = Number(form.year);
    const variant = form.variant.trim();
    if (!token || !brandName || !modelName || !variant || !Number.isInteger(year) || year < 1950) {
      setAutoSpecs({}); setAutoFeatures([]); setDetailsNote('');
      return;
    }
    let live = true;
    const timer = setTimeout(() => {
      const query = new URLSearchParams({ make: brandName, model: modelName, year: String(year), variant });
      api.get<{ specifications: Record<string, string>; features: string[]; message: string }>(`/vendor/lookup/details?${query}`, token)
        .then((res) => { if (!live) return; setAutoSpecs(res.specifications ?? {}); setAutoFeatures(res.features ?? []); setDetailsNote(res.message ?? ''); })
        .catch(() => { if (live) { setAutoSpecs({}); setAutoFeatures([]); setDetailsNote(''); } });
    }, 800);
    return () => { live = false; clearTimeout(timer); };
  }, [token, brandName, modelName, form.year, form.variant]);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setLoadError('');
    try {
      const metaResponse = await api.get<VendorPortalMeta>('/vendor/brands', token);
      setMeta(metaResponse);
      if (editing && vehicleId) {
        const existing = await api.get<VendorVehicle>(`/vendor/vehicles/${vehicleId}`, token);
        setVehicle(existing);
        setForm({
          brandId: existing.brand.id,
          modelId: existing.model.id,
          variant: existing.variant ?? '',
          year: String(existing.year),
          registrationNumber: existing.registrationNumber ?? '',
          fuelType: existing.fuelType ?? metaResponse.options.fuelTypes[0] ?? '',
          transmission: existing.transmission ?? metaResponse.options.transmissionTypes[0] ?? '',
          category: existing.bodyStyle ?? metaResponse.options.categories[0] ?? '',
          seatingCapacity: existing.seatingCapacity ? String(existing.seatingCapacity) : '',
          colour: existing.exteriorColor ?? '',
          price: String(existing.price ?? ''),
          description: existing.description ?? '',
          availability: existing.vendorAvailable !== false,
        });
      } else {
        setForm({
          ...EMPTY,
          fuelType: metaResponse.options.fuelTypes[0] ?? '',
          transmission: metaResponse.options.transmissionTypes[0] ?? '',
          category: metaResponse.options.categories[0] ?? '',
        });
      }
    } catch (cause) {
      setLoadError(cause instanceof Error ? cause.message : 'Could not load the form.');
    } finally {
      setLoading(false);
    }
  }, [token, editing, vehicleId]);

  useEffect(() => {
    load();
  }, [load]);

  const update = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setSaveError('');
  };

  const selectedBrand = useMemo(
    () => meta?.brands.find((brand) => brand.id === form.brandId) ?? null,
    [meta, form.brandId],
  );
  const models = selectedBrand?.models ?? [];

  function handleBrandChange(brandId: string) {
    setForm((current) => ({ ...current, brandId, modelId: '' }));
    setErrors((current) => ({ ...current, brandId: undefined, modelId: undefined }));
    setSaveError('');
  }

  function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!picked.length) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    const existingCount = editing ? vehicle?.images.length ?? 0 : staged.length;
    const room = MAX_IMAGES - existingCount - staged.length;
    if (room <= 0) {
      setErrors((current) => ({ ...current, images: `A vehicle can have up to ${MAX_IMAGES} images.` }));
      return;
    }
    const accepted: Staged[] = [];
    for (const file of picked.slice(0, room)) {
      if (!allowed.includes(file.type)) {
        setErrors((current) => ({ ...current, images: `${file.name} is not a JPG, PNG or WebP image.` }));
        continue;
      }
      accepted.push({ file, url: URL.createObjectURL(file) });
    }
    if (accepted.length) {
      setStaged((current) => [...current, ...accepted]);
      setErrors((current) => ({ ...current, images: undefined }));
    }
  }

  function removeStaged(index: number) {
    setStaged((current) => {
      const item = current[index];
      if (item) URL.revokeObjectURL(item.url);
      return current.filter((_, i) => i !== index);
    });
  }

  async function uploadStagedTo(vehicleIdToUse: string): Promise<string | null> {
    if (!token || staged.length === 0) return null;
    const body = new FormData();
    for (const item of staged) body.append('files', item.file);
    try {
      const updated = await api.upload<VendorVehicle>(`/vendor/vehicles/${vehicleIdToUse}/images`, body, token);
      for (const item of staged) URL.revokeObjectURL(item.url);
      setStaged([]);
      setVehicle(updated);
      return null;
    } catch (cause) {
      return cause instanceof Error ? cause.message : 'Image upload failed.';
    }
  }

  async function handleUploadNow() {
    if (!token || !vehicleId || staged.length === 0) return;
    setImageBusy(true);
    setSaveError('');
    setNotice('');
    const failure = await uploadStagedTo(vehicleId);
    if (failure) setSaveError(`Could not upload images: ${failure}`);
    else setNotice('Images uploaded.');
    setImageBusy(false);
  }

  async function handleDeleteImage(imageId: string) {
    if (!token || !vehicleId) return;
    if (!window.confirm('Remove this image?')) return;
    setImageBusy(true);
    setSaveError('');
    setNotice('');
    try {
      const updated = await api.delete<VendorVehicle>(`/vendor/vehicles/${vehicleId}/images/${imageId}`, token);
      setVehicle(updated);
      setNotice('Image removed.');
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : 'Could not remove the image.');
    } finally {
      setImageBusy(false);
    }
  }

  function validate(): boolean {
    const next: Partial<Record<keyof FormValues | 'images', string>> = {};
    if (!form.brandId) next.brandId = 'Select a make / brand.';
    if (!form.modelId) next.modelId = 'Select a model.';
    if (form.variant.trim().length < 1) next.variant = 'Enter the variant.';
    const year = Number(form.year);
    const maxYear = meta?.maxYear ?? new Date().getFullYear() + 1;
    if (!Number.isInteger(year) || year < 1950 || year > maxYear) {
      next.year = `Enter a year between 1950 and ${maxYear}.`;
    }
    const reg = form.registrationNumber.trim().toUpperCase();
    if (!REG_RE.test(reg)) next.registrationNumber = 'Enter a valid registration number (e.g. TN 01 AB 1234).';
    if (!form.fuelType) next.fuelType = 'Select the fuel type.';
    if (!form.transmission) next.transmission = 'Select the transmission.';
    if (!form.category) next.category = 'Select the vehicle category.';
    if (form.seatingCapacity.trim()) {
      const seats = Number(form.seatingCapacity);
      if (!Number.isInteger(seats) || seats < 2 || seats > 12) next.seatingCapacity = 'Seating capacity must be between 2 and 12.';
    }
    if (form.colour.trim().length < 2) next.colour = 'Enter the vehicle colour.';
    const price = Number(form.price);
    if (!Number.isInteger(price) || price < 1) next.price = 'Enter a valid price in whole rupees.';
    if (!editing && staged.length === 0) next.images = 'Upload at least one vehicle image.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveError('');
    setNotice('');
    if (!token || !meta) return;
    if (!validate()) {
      setSaveError('Please fix the highlighted fields and try again.');
      return;
    }
    setSaving(true);
    const payload = {
      brandId: form.brandId,
      modelId: form.modelId,
      variant: form.variant.trim(),
      year: Number(form.year),
      registrationNumber: form.registrationNumber.trim().toUpperCase(),
      fuelType: form.fuelType,
      transmission: form.transmission,
      category: form.category,
      ...(form.seatingCapacity.trim() ? { seatingCapacity: Number(form.seatingCapacity) } : {}),
      colour: form.colour.trim(),
      price: Number(form.price),
      ...(form.description.trim() ? { description: form.description.trim() } : {}),
      availability: form.availability,
      // Only send auto-fill the vendor can actually see on screen, so what is
      // saved is what they were shown.
      ...(Object.keys(autoSpecs).length ? { specifications: autoSpecs } : {}),
      ...(autoFeatures.length ? { features: autoFeatures } : {}),
      // Every colour the lookup found, each with its photograph, exactly as
      // the Master Admin's Add Vehicle sends them. Sending only the chosen
      // one would leave the car with a single swatch and no gallery.
      ...(autoColours.length
        ? {
            colours: autoColours.slice(0, 24).map((item) => ({
              name: item.name,
              previewHex: item.previewHex,
              finish: item.finish ?? 'metallic',
              ...(item.imageUrl ? { imageUrl: item.imageUrl } : {}),
            })),
          }
        : {}),
      ...(chosenColour?.imageUrl ? { photoUrls: [chosenColour.imageUrl] } : {}),
    };
    try {
      let targetId = vehicleId ?? '';
      if (editing && vehicleId) {
        const updated = await api.put<VendorVehicle>(`/vendor/vehicles/${vehicleId}`, payload, token);
        setVehicle(updated);
        targetId = vehicleId;
      } else {
        const created = await api.post<VendorVehicle>('/vendor/vehicles', payload, token);
        targetId = created.id;
        setCreatedId(created.id);
      }
      if (staged.length > 0) {
        const failure = await uploadStagedTo(targetId);
        if (failure) {
          setSaveError(`Vehicle saved, but photos could not be uploaded: ${failure}`);
          setSaving(false);
          return;
        }
      }
      router.push('/vendor/vehicles');
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : 'Could not save the vehicle.');
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-white/45">Loading vehicle form…</p>;
  }

  if (loadError) {
    return (
      <VNotice tone="error">
        {loadError}{' '}
        <button type="button" onClick={load} className="font-semibold underline">Try again</button>
      </VNotice>
    );
  }

  if (!meta) return null;

  if (!editing && meta.brands.length === 0) {
    return (
      <div className="space-y-4">
        <VNotice tone="warn">
          No brands are enabled for your vendor account yet. Brands are enabled only by the PrimeDrive4U Master Admin —
          please contact the Master Admin to have your makes (for example Kia, Hyundai, Honda) enabled before adding vehicles.
        </VNotice>
        <Link href="/vendor" className={vBtnGhost}>← Back to Dashboard</Link>
      </div>
    );
  }

  const locked = editing && vehicle?.vendorApprovalStatus === 'APPROVED';
  const existingImages = vehicle?.images ?? [];
  const imageCount = existingImages.length + staged.length;
  const showBrandWarning = meta.brands.length === 0 && editing;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {showBrandWarning && (
        <VNotice tone="warn">
          This vehicle uses a brand that is no longer enabled for your account. Contact the Master Admin before saving changes.
        </VNotice>
      )}

      {editing && vehicle && ['REQUIRES_CORRECTION', 'REJECTED'].includes(vehicle.vendorApprovalStatus ?? '') && vehicle.vendorReviewNote && (
        <VNotice tone="warn">
          <span className="font-semibold">
            {vehicle.vendorApprovalStatus === 'REJECTED' ? 'Master Admin rejection reason: ' : 'Corrections requested: '}
          </span>
          {vehicle.vendorReviewNote}
          <span className="mt-1 block text-xs opacity-80">Update the details below and save to resubmit the vehicle for approval.</span>
        </VNotice>
      )}

      {locked && (
        <VNotice tone="info">
          This vehicle is already approved and cannot be edited. Please contact the Master Admin if a change is required.
        </VNotice>
      )}

      {saveError && (
        <VNotice tone="error">
          {saveError}
          {createdId && (
            <>
              {' '}
              <Link href={`/vendor/vehicles/edit?id=${createdId}`} className="font-semibold underline">Open Edit Vehicle to add photos</Link>
            </>
          )}
        </VNotice>
      )}
      {notice && <VNotice tone="success">{notice}</VNotice>}

      <fieldset disabled={saving || locked} className="min-w-0 space-y-6">
        <section className={`${vCard} p-5 sm:p-6`}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-white">Vehicle identity</h2>
            {editing && vehicle && <StatusBadge status={vehicle.vendorApprovalStatus} />}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <VField label="Make / Brand" required hint="Only Master-Admin-enabled brands are listed.">
              <select className={vInput} value={form.brandId} onChange={(e) => handleBrandChange(e.target.value)}>
                <option value="">Select make</option>
                {meta.brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>{brand.name}</option>
                ))}
                {editing && vehicle && !meta.brands.some((b) => b.id === vehicle.brand.id) && (
                  <option value={vehicle.brand.id}>{vehicle.brand.name} (disabled brand)</option>
                )}
              </select>
              {errors.brandId && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.brandId}</span>}
            </VField>
            <VField label="Model" required hint={selectedBrand && models.length === 0 ? 'No models exist for this brand yet — contact the Master Admin.' : undefined}>
              <select
                className={vInput}
                value={form.modelId}
                onChange={(e) => update('modelId', e.target.value)}
                disabled={!selectedBrand}
              >
                <option value="">{selectedBrand ? 'Select model' : 'Select a make first'}</option>
                {models.map((model) => (
                  <option key={model.id} value={model.id}>{model.name}</option>
                ))}
              </select>
              {errors.modelId && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.modelId}</span>}
            </VField>
            <VField label="Variant" required hint={autoVariants.length ? 'Suggestions come from the manufacturer; you can still type your own.' : undefined}>
              <input
                className={vInput}
                value={form.variant}
                maxLength={80}
                list={autoVariants.length ? 'vendor-variant-options' : undefined}
                placeholder="e.g. VX (O) 1.5 Diesel"
                onChange={(e) => update('variant', e.target.value)}
              />
              {autoVariants.length > 0 && (
                <datalist id="vendor-variant-options">
                  {autoVariants.map((item) => <option key={item} value={item} />)}
                </datalist>
              )}
              {errors.variant && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.variant}</span>}
              {!errors.variant && variantNote && <span className="mt-1 block text-xs text-white/40">{variantNote}</span>}
            </VField>
            <VField label="Manufacturing Year" required>
              <input className={vInput} type="number" min={1950} max={meta.maxYear} value={form.year} onChange={(e) => update('year', e.target.value)} />
              {errors.year && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.year}</span>}
            </VField>
            <VField label="Registration Number" required hint="Registration / stock plate number, unique across PrimeDrive4U.">
              <input className={`${vInput} uppercase`} value={form.registrationNumber} maxLength={20} placeholder="TN 01 AB 1234" onChange={(e) => update('registrationNumber', e.target.value.toUpperCase())} />
              {errors.registrationNumber && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.registrationNumber}</span>}
            </VField>
            <VField label="Vehicle Colour" required>
              <input
                className={vInput}
                value={form.colour}
                maxLength={40}
                list={autoColours.length ? 'vendor-colour-options' : undefined}
                placeholder="e.g. Gravity Grey"
                onChange={(e) => update('colour', e.target.value)}
              />
              {autoColours.length > 0 && (
                <datalist id="vendor-colour-options">
                  {autoColours.map((item) => <option key={item.name} value={item.name} />)}
                </datalist>
              )}
              {errors.colour && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.colour}</span>}
            </VField>
          </div>

          <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white">Manufacturer colours and photos</h3>
              {photoBusy && <span className="text-xs text-white/40">Looking…</span>}
            </div>

            {autoColours.length > 0 ? (
              <>
                <p className="mt-1 text-xs leading-5 text-white/45">
                  All {autoColours.length} colours are saved with the car, each with its own photograph, so buyers can switch
                  between them. Pick the one you actually have — it shows first. You can still upload your own photos below.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {autoColours.map((item) => {
                    const active = chosenColour?.name === item.name;
                    return (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => update('colour', item.name)}
                        aria-pressed={active}
                        title={item.name}
                        className={'flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ' + (active ? 'border-lime bg-lime/10 text-white' : 'border-white/15 text-white/70 hover:border-white/35 hover:text-white')}
                      >
                        <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25" style={{ backgroundColor: item.previewHex }} />
                        {item.name}
                      </button>
                    );
                  })}
                </div>
                {chosenColour?.imageUrl && (
                  <div className="mt-3 flex items-center gap-3">
                    <img src={chosenColour.imageUrl} alt={chosenColour.name} className="h-20 w-32 rounded-lg border border-white/10 object-cover" />
                    <span className="text-xs text-white/45">This photo is saved with the listing when you submit.</span>
                  </div>
                )}
              </>
            ) : null}

            {photoNote && <p className="mt-2 text-xs leading-5 text-white/40">{photoNote}</p>}
          </div>

          {(Object.keys(autoSpecs).length > 0 || autoFeatures.length > 0) && (
            <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <h3 className="text-sm font-semibold text-white">Specifications found</h3>
              <p className="mt-1 text-xs leading-5 text-white/45">
                Saved with the listing. The Master Admin checks these before the car goes live.
              </p>
              {Object.keys(autoSpecs).length > 0 && (
                <dl className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
                  {Object.entries(autoSpecs).map(([key, specValue]) => (
                    <div key={key} className="flex justify-between gap-3 border-b border-white/5 py-1 text-xs">
                      <dt className="text-white/45">{specLabel(key)}</dt>
                      <dd className="text-right font-medium text-white/80">{String(specValue)}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {autoFeatures.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {autoFeatures.map((item) => (
                    <span key={item} className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] text-white/70">{item}</span>
                  ))}
                </div>
              )}
              {detailsNote && <p className="mt-3 text-xs leading-5 text-white/40">{detailsNote}</p>}
            </div>
          )}
        </section>

        <section className={`${vCard} p-5 sm:p-6`}>
          <h2 className="mb-4 text-base font-semibold text-white">Specifications</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <VField label="Fuel Type" required>
              <select className={vInput} value={form.fuelType} onChange={(e) => update('fuelType', e.target.value)}>
                <option value="">Select fuel</option>
                {meta.options.fuelTypes.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
              {errors.fuelType && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.fuelType}</span>}
            </VField>
            <VField label="Transmission" required>
              <select className={vInput} value={form.transmission} onChange={(e) => update('transmission', e.target.value)}>
                <option value="">Select transmission</option>
                {meta.options.transmissionTypes.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
              {errors.transmission && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.transmission}</span>}
            </VField>
            <VField label="Vehicle Category" required>
              <select className={vInput} value={form.category} onChange={(e) => update('category', e.target.value)}>
                <option value="">Select category</option>
                {meta.options.categories.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
              {errors.category && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.category}</span>}
            </VField>
            <VField label="Seating Capacity" hint="Optional, 2–12 seats.">
              <input className={vInput} type="number" min={2} max={12} value={form.seatingCapacity} placeholder="e.g. 5" onChange={(e) => update('seatingCapacity', e.target.value)} />
              {errors.seatingCapacity && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.seatingCapacity}</span>}
            </VField>
          </div>
        </section>

        <section className={`${vCard} p-5 sm:p-6`}>
          <h2 className="mb-4 text-base font-semibold text-white">Pricing, description &amp; availability</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <VField label="Price (₹)" required hint="Listing price in whole rupees, shown on PrimeDrive4U.">
              <input className={vInput} type="number" min={1} step={1} value={form.price} placeholder="e.g. 1250000" onChange={(e) => update('price', e.target.value)} />
              {errors.price && <span className="mt-1 block text-xs text-[#ff8a84]">{errors.price}</span>}
            </VField>
            <VField label="Vehicle Availability" hint="Approved vehicles are published on the customer website only while marked available.">
              <label className="flex h-[46px] cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-black/40 px-4 text-sm text-white">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-lime"
                  checked={form.availability}
                  onChange={(e) => update('availability', e.target.checked)}
                />
                {form.availability ? 'Available' : 'Not available right now'}
              </label>
            </VField>
          </div>
          <div className="mt-4">
            <VField label="Description" hint="Highlights, condition notes and accessories. Optional.">
              <textarea className={`${vInput} min-h-[100px]`} maxLength={4000} value={form.description} placeholder="Describe the vehicle…" onChange={(e) => update('description', e.target.value)} />
            </VField>
          </div>
        </section>

        <section className={`${vCard} p-5 sm:p-6`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-white">Vehicle Images</h2>
            <span className="text-xs text-white/45">{imageCount}/{MAX_IMAGES} images · JPG, PNG or WebP · first image is the cover photo</span>
          </div>
          {errors.images && <div className="mb-3 text-xs text-[#ff8a84]">{errors.images}</div>}

          {(existingImages.length > 0 || staged.length > 0) && (
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {existingImages.map((image) => {
                const src = assetUrl(image.url);
                return (
                  <div key={image.id} className="group relative overflow-hidden rounded-xl border border-white/10 bg-black/40">
                    {src && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={src} alt={image.alt ?? ''} className="aspect-[4/3] w-full object-cover" />
                    )}
                    {image.isPrimary && (
                      <span className="absolute left-2 top-2 rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold uppercase text-black">Cover</span>
                    )}
                    {!locked && (
                      <button
                        type="button"
                        disabled={imageBusy}
                        onClick={() => handleDeleteImage(image.id)}
                        className="absolute right-2 top-2 rounded-full bg-black/70 px-2 py-1 text-[10px] font-bold text-white hover:bg-[#E10600] disabled:opacity-40"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                );
              })}
              {staged.map((item, index) => (
                <div key={item.url} className="relative overflow-hidden rounded-xl border border-lime/30 bg-black/40">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.url} alt="" className="aspect-[4/3] w-full object-cover" />
                  <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold uppercase text-lime">New</span>
                  <button
                    type="button"
                    onClick={() => removeStaged(index)}
                    className="absolute right-2 top-2 rounded-full bg-black/70 px-2 py-1 text-[10px] font-bold text-white hover:bg-[#E10600]"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          {!locked && (
            <div className="flex flex-wrap items-center gap-3">
              <label className={`${vBtnGhost} cursor-pointer`}>
                {staged.length ? 'Choose more images' : 'Choose images'}
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={handleFiles} disabled={imageCount >= MAX_IMAGES} />
              </label>
              {editing && staged.length > 0 && (
                <button type="button" className={vBtnPrimary} onClick={handleUploadNow} disabled={imageBusy || saving}>
                  {imageBusy ? 'Uploading…' : `Upload ${staged.length} image${staged.length > 1 ? 's' : ''}`}
                </button>
              )}
              {!editing && staged.length > 0 && (
                <span className="text-xs text-white/45">Photos upload when you save the vehicle.</span>
              )}
            </div>
          )}
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
          <Link href="/vendor/vehicles" className={vBtnGhost}>Cancel</Link>
          {!locked && (
            <button type="submit" className={vBtnPrimary} disabled={saving || imageBusy}>
              {saving ? 'Saving…' : editing ? 'Save & Resubmit for Approval' : 'Submit Vehicle for Approval'}
            </button>
          )}
        </div>
      </fieldset>

      {locked && (
        <div>
          <Link href="/vendor/vehicles" className={vBtnGhost}>← Back to My Vehicles</Link>
        </div>
      )}
    </form>
  );
}
