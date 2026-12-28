'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocations } from '@/contexts/LocationContext';
import { useRouter } from 'next/navigation';
import { usePublishedVehicles } from '@/lib/use-published-vehicles';

const budgets = [
  { value: '', label: 'Any Budget' },
  { value: '0-1000000', label: 'Under ₹10 lakh' },
  { value: '1000000-2000000', label: '₹10 – 20 lakh' },
  { value: '2000000-3500000', label: '₹20 – 35 lakh' },
  { value: '3500000-5000000', label: '₹35 – 50 lakh' },
  { value: '5000000-', label: '₹50 lakh and above' },
];

const icons = {
  car: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M5 16.5h14M6.5 16.5 8 10.5l2.2-3.5h3.6l2.2 3.5 1.5 6" />
      <circle cx="8.5" cy="17.5" r="1.8" />
      <circle cx="15.5" cy="17.5" r="1.8" />
      <path d="M7 10.5h10" />
    </svg>
  ),
  body: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M4 15.5h16M5.5 15.5 7 10l2.5-3.5h5L17 10l1.5 5.5" />
      <circle cx="8" cy="16.5" r="1.6" />
      <circle cx="16" cy="16.5" r="1.6" />
    </svg>
  ),
  fuel: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M5 22V4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v18M3 22h14" />
      <path d="M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3M7 7h6" />
    </svg>
  ),
  rupee: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M7 4h10M7 8h10M16 4c0 4-3 5-7 5h-2l8 9" />
    </svg>
  ),
  chevron: (
    <svg viewBox="0 0 24 24" className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-primary-muted" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  ),
};

export function VehicleSearch() {
  const { selectedId } = useLocations();
  const router = useRouter();
  const { vehicles } = usePublishedVehicles();
  const [make, setMake] = useState('');
  const [style, setStyle] = useState('');
  const [fuel, setFuel] = useState('');
  const [budget, setBudget] = useState('');

  useEffect(() => {
    setMake('');
    setStyle('');
    setFuel('');
    setBudget('');
  }, [selectedId]);

  const fieldClass =
    'mt-2 block h-12 w-full appearance-none rounded-xl border border-primary-border bg-white pl-10 pr-9 text-sm text-primary-text transition-colors focus:border-moss focus:outline-none focus:ring-2 focus:ring-moss/25';
  const labelClass = 'text-[13px] font-semibold text-primary-text';
  const iconClass =
    'pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-muted';

  return (
    <section className="container-main relative z-20 -mt-24 md:-mt-28">
      <div className="relative z-10 flex items-end gap-2 pl-0 md:pl-8" role="tablist" aria-label="Car finder">
        <span
          role="tab"
          aria-selected="true"
          className="inline-flex items-center gap-2 rounded-t-xl bg-primary-accent px-4 py-3 text-sm font-semibold text-white sm:px-5"
        >
          {icons.car}
          Buy a Car
        </span>
        <Link
          href="/compare"
          role="tab"
          aria-selected="false"
          className="inline-flex items-center gap-2 rounded-t-xl bg-white px-4 py-3 text-sm font-semibold text-primary-text transition-colors hover:bg-primary-surface sm:px-5"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M12 3v18M7 6 3 12h8L7 6zM17 6l-4 6h8l-4-6z" />
          </svg>
          Compare Cars
        </Link>
        <Link
          href="/vehicles?fuelType=Electric"
          role="tab"
          aria-selected="false"
          className="hidden items-center gap-2 rounded-t-xl bg-white px-5 py-3 text-sm font-semibold text-primary-text transition-colors hover:bg-primary-surface sm:inline-flex"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="m13 2-9 12h7l-1 8 9-12h-7l1-8z" />
          </svg>
          Electric Cars
        </Link>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const params = new URLSearchParams();
          if (make) params.set('make', make);
          if (style) params.set('bodyStyle', style);
          if (fuel) params.set('fuelType', fuel);
          if (budget) {
            const [min, max] = budget.split('-');
            if (min) params.set('minPrice', min);
            if (max) params.set('maxPrice', max);
          }
          router.push(`/vehicles?${params}`);
        }}
        className="relative rounded-2xl bg-white p-4 shadow-[0_24px_60px_-30px_rgba(11,46,26,0.45)] sm:p-5 md:p-6"
      >
        <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto]">
          <label className="block">
            <span className={labelClass}>Brand</span>
            <span className="relative block">
              <span className={iconClass}>{icons.car}</span>
              <select aria-label="Brand" value={make} onChange={(e) => setMake(e.target.value)} className={fieldClass}>
                <option value="">All Brands</option>
                {[...new Set(vehicles.map((v) => v.make))].sort().map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              {icons.chevron}
            </span>
          </label>
          <label className="block">
            <span className={labelClass}>Body Type</span>
            <span className="relative block">
              <span className={iconClass}>{icons.body}</span>
              <select aria-label="Body Type" value={style} onChange={(e) => setStyle(e.target.value)} className={fieldClass}>
                <option value="">Any Body Type</option>
                {[...new Set(vehicles.map((v) => v.bodyStyle))].sort().map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              {icons.chevron}
            </span>
          </label>
          <label className="block">
            <span className={labelClass}>Fuel Type</span>
            <span className="relative block">
              <span className={iconClass}>{icons.fuel}</span>
              <select aria-label="Fuel Type" value={fuel} onChange={(e) => setFuel(e.target.value)} className={fieldClass}>
                <option value="">Any Fuel Type</option>
                {[...new Set(vehicles.map((v) => v.fuelType))].sort().map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              {icons.chevron}
            </span>
          </label>
          <label className="block">
            <span className={labelClass}>Budget</span>
            <span className="relative block">
              <span className={iconClass}>{icons.rupee}</span>
              <select aria-label="Budget" value={budget} onChange={(e) => setBudget(e.target.value)} className={fieldClass}>
                {budgets.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
              {icons.chevron}
            </span>
          </label>
          <button
            type="submit"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary-accent px-6 font-semibold text-white shadow-sm transition-colors hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-moss focus:ring-offset-2"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            Search Cars
          </button>
        </div>
      </form>
    </section>
  );
}
