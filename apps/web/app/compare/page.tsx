'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePublishedVehicles } from '@/lib/use-published-vehicles';
import { formatPrice, formatMileage, displayLabel } from '@/lib/utils';
import type { Vehicle } from '@/lib/types';

const coreRows: [string, (v: Vehicle) => string][] = [
  ['Price', (v) => formatPrice(v.price, v.currency)],
  ['Variant', (v) => v.variant || '—'],
  ['Model year', (v) => String(v.year)],
  ['Fuel type', (v) => displayLabel(v.fuelType)],
  ['Transmission', (v) => displayLabel(v.transmission)],
  ['Drivetrain', (v) => v.drivetrain || '—'],
  ['Body type', (v) => v.bodyStyle],
  ['Mileage', (v) => `${formatMileage(v.mileage)} ${v.currency === 'INR' ? 'km' : 'mi'}`],
  ['Exterior colour', (v) => v.exteriorColor || '—'],
  ['Interior colour', (v) => v.interiorColor || '—'],
  ['Colour options', (v) => (v.availableColors?.length ? v.availableColors.map((colour) => colour.name).join(', ') : '—')],
  ['Condition', (v) => v.condition.charAt(0).toUpperCase() + v.condition.slice(1)],
];

const SPEC_ORDER = [
  'engineCapacity', 'engineType', 'maxPower', 'maxTorque', 'cylinders', 'valves', 'induction',
  'mileage', 'topSpeed', 'acceleration',
  'length', 'width', 'height', 'wheelbase', 'groundClearance', 'kerbWeight', 'bootSpace', 'fuelTank',
  'airbags', 'abs', 'ebd', 'esc', 'ncapRating', 'safetyFeatures',
  'seatingCapacity', 'doors', 'wheelSize', 'tyreSize', 'infotainment', 'warranty',
];

const SPEC_ACRONYMS = new Set(['abs', 'ebd', 'esc', 'ncap', 'tpms', 'isofix', 'ac', 'led', 'suv']);

function prettyKey(key: string) {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .split(' ')
    .map((word) => (SPEC_ACRONYMS.has(word.toLowerCase()) ? word.toUpperCase() : word))
    .join(' ');
}

function specValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.length ? value.join(', ') : '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

type ComparisonRow = [string, (v: Vehicle) => string];

function ComparisonTable({ title, rows, selected }: { title: string; rows: ComparisonRow[]; selected: Array<Vehicle | undefined> }) {
  const chosen = selected.filter((v): v is Vehicle => Boolean(v));
  const differs = (value: (v: Vehicle) => string) => {
    if (chosen.length < 2) return false;
    return new Set(chosen.map(value)).size > 1;
  };
  return (
    <div className="overflow-hidden rounded-2xl border border-primary-border bg-white">
      <div className="border-b border-primary-border bg-primary-surface px-5 py-4">
        <h2 className="text-base font-bold text-primary-text">{title}</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left">
          <caption className="sr-only">Selected vehicle comparison — {title}</caption>
          <thead>
            <tr className="bg-primary-surface">
              <th scope="col" className="sticky left-0 z-10 bg-primary-surface p-5 text-sm font-semibold text-primary-text">
                {title}
              </th>
              {selected.map((vehicle, index) => (
                <th key={index} scope="col" className="p-5 align-bottom">
                  {vehicle ? (
                    <>
                      <p className="text-sm font-bold text-primary-text">{vehicle.make} {vehicle.model}</p>
                      <p className="mt-1 text-xs font-normal text-primary-muted">{vehicle.year} · {vehicle.variant || '—'}</p>
                    </>
                  ) : (
                    <span className="text-sm font-medium text-primary-muted">Car {index + 1}</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value]) => {
              const highlight = differs(value);
              return (
                <tr
                  key={label}
                  className={`border-t border-primary-border ${highlight ? 'bg-lime-100/50' : ''}`}
                >
                  <th
                    scope="row"
                    className={`sticky left-0 z-10 p-5 text-sm font-semibold text-primary-text ${highlight ? 'bg-[#F5FFDD]' : 'bg-white'}`}
                  >
                    <span className="flex items-center gap-2">
                      {label}
                      {highlight && (
                        <span className="rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-dark">
                          Differs
                        </span>
                      )}
                    </span>
                  </th>
                  {selected.map((vehicle, index) => (
                    <td
                      key={index}
                      className={`p-5 text-sm ${highlight ? 'font-semibold text-primary-text' : 'text-primary-muted'}`}
                    >
                      {vehicle ? value(vehicle) : '—'}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ComparePage() {
  const { vehicles, loading, error } = usePublishedVehicles();
  const [ids, setIds] = useState(['', '', '']);
  const preselected = useRef(false);
  const selected = ids.map((id) => vehicles.find((v) => v.id === id));
  const chosen = selected.filter((v): v is Vehicle => Boolean(v));

  useEffect(() => {
    if (preselected.current || !vehicles.length) return;
    const param = new URLSearchParams(window.location.search).get('vehicle');
    if (!param) return;
    const match = vehicles.find((vehicle) => vehicle.slug === param || vehicle.id === param);
    if (!match) return;
    preselected.current = true;
    setIds([match.id, '', '']);
  }, [vehicles]);

  const specKeys = [...new Set(chosen.flatMap((vehicle) => Object.keys(vehicle.specifications ?? {})))].sort(
    (a, b) => {
      const ai = SPEC_ORDER.indexOf(a);
      const bi = SPEC_ORDER.indexOf(b);
      if (ai === -1 && bi === -1) return a.localeCompare(b);
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    },
  );
  const specRows: ComparisonRow[] = specKeys
    .map((key) => [prettyKey(key), (vehicle: Vehicle) => specValue(vehicle.specifications?.[key])] as ComparisonRow)
    .filter(([, value]) => chosen.some((vehicle) => value(vehicle) !== '—'));
  const featureNames = [...new Set(chosen.flatMap((vehicle) => vehicle.features ?? []))].sort((a, b) => a.localeCompare(b));
  const featureRows: ComparisonRow[] = featureNames.map((feature) => [
    feature,
    (vehicle: Vehicle) => (vehicle.features?.includes(feature) ? 'Yes' : '—'),
  ]);

  const setAt = (index: number, value: string) =>
    setIds((prev) => prev.map((id, i) => (i === index ? value : id)));

  return (
    <>
      <section className="relative overflow-hidden bg-forest pt-[var(--header-height)] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 15%, rgba(200,255,25,0.16), transparent 45%), radial-gradient(circle at 5% 95%, rgba(76,175,80,0.2), transparent 45%)',
          }}
        />
        <div className="container-main relative py-12 md:py-16">
          <nav aria-label="Breadcrumb" className="text-xs text-white/60">
            <Link href="/" className="hover:text-lime">Home</Link>
            <span aria-hidden="true" className="mx-2">/</span>
            <span className="text-white/90">Compare</span>
          </nav>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight md:text-5xl">Compare Cars</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/70 md:text-base">
            Put up to three cars side by side. The rows where they differ are
            highlighted, so the differences that matter stand out.
          </p>
        </div>
      </section>

      <div className="container-main py-10 md:py-12">
        {loading ? (
          <p role="status" className="py-20 text-center text-primary-muted">Loading available cars…</p>
        ) : error ? (
          <p role="alert" className="py-20 text-center text-red-600">{error}</p>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-primary-text">Choose your cars</h2>
              {chosen.length > 0 && (
                <button
                  type="button"
                  onClick={() => setIds(['', '', ''])}
                  className="text-sm font-semibold text-primary-muted transition-colors hover:text-primary-accent"
                >
                  Clear selection
                </button>
              )}
            </div>

            <div className="mb-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {selected.map((vehicle, index) => (
                <div key={index} className="relative rounded-2xl border border-primary-border bg-white p-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-muted">
                      Car {index + 1}
                    </p>
                    {vehicle && (
                      <button
                        type="button"
                        onClick={() => setAt(index, '')}
                        className="text-xs font-semibold text-primary-muted transition-colors hover:text-red-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <label className="mt-2 block">
                    <span className="sr-only">Select car {index + 1}</span>
                    <select
                      value={ids[index]}
                      onChange={(e) => setAt(index, e.target.value)}
                      className="input-field mt-1"
                    >
                      <option value="">Select a vehicle</option>
                      {vehicles.map((car) => (
                        <option
                          key={car.id}
                          value={car.id}
                          disabled={ids.includes(car.id) && ids[index] !== car.id}
                        >
                          {car.year} {car.make} {car.model}{car.variant ? ` · ${car.variant}` : ''}
                        </option>
                      ))}
                    </select>
                  </label>

                  {vehicle ? (
                    <div className="mt-4">
                      <div className="flex aspect-[16/10] items-center justify-center overflow-hidden rounded-xl bg-primary-surface">
                        <img
                          src={vehicle.images[0]?.url || '/images/placeholder-car.svg'}
                          alt={`${vehicle.make} ${vehicle.model}`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="mt-4 flex items-end justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-primary-text">
                            {vehicle.make} {vehicle.model}
                          </p>
                          <p className="mt-0.5 text-xs text-primary-muted">
                            {formatPrice(vehicle.price, vehicle.currency)}
                          </p>
                        </div>
                        <Link
                          href={vehicle.detailsHref!}
                          className="shrink-0 text-xs font-semibold text-primary-accent hover:text-forest"
                        >
                          View car <span aria-hidden="true">→</span>
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 flex h-44 items-center justify-center rounded-xl border border-dashed border-primary-border bg-primary-sand px-4 text-center text-sm text-primary-muted">
                      Choose a car to compare
                    </div>
                  )}
                </div>
              ))}
            </div>

            {chosen.length > 0 ? (
              <div className="space-y-6">
                <ComparisonTable title="At a glance" rows={coreRows} selected={selected} />
                {specRows.length > 0 && (
                  <ComparisonTable title="Specifications" rows={specRows} selected={selected} />
                )}
                {featureRows.length > 0 && (
                  <ComparisonTable title="Features" rows={featureRows} selected={selected} />
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-primary-border bg-white px-6 py-16 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-surface text-primary-accent">
                  <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path d="M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3M12 1v22" />
                  </svg>
                </div>
                <h2 className="mt-4 text-xl font-semibold text-primary-text">Pick your first car to compare</h2>
                <p className="mt-2 text-sm text-primary-muted">
                  Choose up to three vehicles above to see them side by side.
                </p>
                <Link href="/vehicles" className="btn-primary mt-6">Browse cars</Link>
              </div>
            )}

            <p className="mt-5 text-xs text-primary-muted">
              Specifications reflect each listing&apos;s saved inventory record. Confirm the exact
              variant and equipment with the dealer before deciding.
            </p>
          </>
        )}
      </div>
    </>
  );
}
