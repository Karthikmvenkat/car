'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const bodyStyles = ['', 'Sedan', 'SUV', 'Coupe', 'Truck', 'Hatchback', 'Convertible', 'Wagon'];
const fuelTypes = ['', 'Petrol', 'Gasoline', 'Diesel', 'Electric', 'Hybrid', 'Plug-in Hybrid', 'CNG'];
const transmissions = ['', 'Automatic', 'Manual'];

const selectClass =
  'mt-2 w-full min-h-11 rounded-xl border border-primary-border bg-white px-3 text-sm text-primary-text focus:border-moss focus:outline-none focus:ring-2 focus:ring-moss/25';
const labelClass = 'block text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-muted';

export function VehicleFilters({ makes }: { makes: string[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pending = useRef<string | null>(null);
  const issued = useRef(new Set<string>());

  const [make, setMake] = useState(searchParams.get('make') || '');
  const [bodyStyle, setBodyStyle] = useState(searchParams.get('bodyStyle') || '');
  const [fuelType, setFuelType] = useState(searchParams.get('fuelType') || '');
  const [transmission, setTransmission] = useState(searchParams.get('transmission') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');

  useEffect(() => {
    const current = searchParams.toString();
    // Reset drafts to the URL once a pushed navigation lands.
    if (current === pending.current || !issued.current.has(current)) {
      pending.current = null;
      issued.current.clear();
      setMake(searchParams.get('make') || '');
      setBodyStyle(searchParams.get('bodyStyle') || '');
      setFuelType(searchParams.get('fuelType') || '');
      setTransmission(searchParams.get('transmission') || '');
      setMinPrice(searchParams.get('minPrice') || '');
      setMaxPrice(searchParams.get('maxPrice') || '');
    } else {
      issued.current.delete(current);
    }
  }, [searchParams]);

  const apply = () => {
    const params = new URLSearchParams(searchParams.toString());
    const values: Record<string, string> = { make, bodyStyle, fuelType, transmission, minPrice, maxPrice };
    for (const [key, value] of Object.entries(values)) {
      if (value.trim()) params.set(key, value.trim());
      else params.delete(key);
    }
    params.delete('page');
    pending.current = params.toString();
    issued.current.add(pending.current);
    router.push(`/vehicles?${params.toString()}`, { scroll: false });
  };

  const clear = () => {
    pending.current = '';
    issued.current.add('');
    router.push('/vehicles', { scroll: false });
  };

  const activeCount = ['make', 'bodyStyle', 'fuelType', 'transmission', 'minPrice', 'maxPrice'].filter(
    (key) => searchParams.get(key)
  ).length;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        apply();
      }}
      className="rounded-2xl border border-primary-border bg-white p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-primary-text">Filters</h2>
        {activeCount > 0 && (
          <span className="rounded-full bg-primary-surface px-2.5 py-1 text-[11px] font-semibold text-primary-accent">
            {activeCount} active
          </span>
        )}
      </div>

      <div className="mt-5 space-y-4">
        <label className={labelClass}>
          Brand
          <select aria-label="Filter by brand" value={make} onChange={(e) => setMake(e.target.value)} className={selectClass}>
            <option value="">All brands</option>
            {makes.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </label>

        <label className={labelClass}>
          Body type
          <select aria-label="Filter by body type" value={bodyStyle} onChange={(e) => setBodyStyle(e.target.value)} className={selectClass}>
            {bodyStyles.map((item) => (
              <option key={item} value={item}>{item || 'All body types'}</option>
            ))}
          </select>
        </label>

        <label className={labelClass}>
          Fuel type
          <select aria-label="Filter by fuel" value={fuelType} onChange={(e) => setFuelType(e.target.value)} className={selectClass}>
            {fuelTypes.map((item) => (
              <option key={item} value={item}>{item || 'All fuel types'}</option>
            ))}
          </select>
        </label>

        <label className={labelClass}>
          Transmission
          <select aria-label="Filter by transmission" value={transmission} onChange={(e) => setTransmission(e.target.value)} className={selectClass}>
            {transmissions.map((item) => (
              <option key={item} value={item}>{item || 'Any transmission'}</option>
            ))}
          </select>
        </label>

        <fieldset>
          <legend className={labelClass}>Price range</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <input
              aria-label="Minimum price"
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="Min ₹"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="min-h-11 w-full min-w-0 rounded-xl border border-primary-border bg-white px-3 text-sm text-primary-text focus:border-moss focus:outline-none focus:ring-2 focus:ring-moss/25"
            />
            <input
              aria-label="Maximum price"
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="Max ₹"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="min-h-11 w-full min-w-0 rounded-xl border border-primary-border bg-white px-3 text-sm text-primary-text focus:border-moss focus:outline-none focus:ring-2 focus:ring-moss/25"
            />
          </div>
        </fieldset>
      </div>

      <button type="submit" className="btn-primary mt-6 w-full">Apply filters</button>
      <button
        type="button"
        onClick={clear}
        className="mt-2 w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-primary-muted transition-colors hover:bg-primary-surface hover:text-primary-accent"
      >
        Clear all
      </button>
    </form>
  );
}
