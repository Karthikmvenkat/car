'use client';

import { useMemo, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { VehicleCard } from '@/components/vehicles/VehicleCard';
import { VehicleFilters } from '@/components/vehicles/VehicleFilters';
import { searchVehicles } from '@/lib/demo-data';
import { usePublishedVehicles, groupVehiclesByModel } from '@/lib/use-published-vehicles';
import { formatPrice, displayLabel } from '@/lib/utils';

const sortOptions = [
  { value: 'popular', label: 'Popular' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest arrivals' },
];

function ListRow({ vehicle }: { vehicle: ReturnType<typeof searchVehicles>['vehicles'][number] }) {
  const image = vehicle.images.find((img) => img.isPrimary) || vehicle.images[0];
  return (
    <article className="card-vehicle group relative flex flex-col gap-5 p-4 sm:flex-row sm:items-center">
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl bg-primary-surface sm:aspect-[16/11] sm:w-56">
        <img
          src={image?.url || '/images/placeholder-car.svg'}
          alt={image?.alt || `${vehicle.make} ${vehicle.model}`}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          loading="lazy"
        />
        {vehicle.featured && (
          <span className="absolute left-2 top-2 rounded-full bg-lime px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-primary-dark">
            Featured
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-primary-muted">{vehicle.bodyStyle} · {vehicle.condition}</p>
        <h3 className="mt-1 text-lg font-bold text-primary-text transition-colors group-hover:text-primary-accent">
          <Link href={vehicle.detailsHref || `/vehicles/${vehicle.slug}`} className="after:absolute after:inset-0 focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-primary-accent">
            {vehicle.make} {vehicle.model}
          </Link>
        </h3>
        {vehicle.variantCount && vehicle.variantCount > 1 ? (
          <p className="mt-0.5 truncate text-sm text-primary-muted">{vehicle.variantCount} variants available</p>
        ) : (
          vehicle.variant && <p className="mt-0.5 truncate text-sm text-primary-muted">{vehicle.variant}</p>
        )}
        <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-medium text-primary-text/80">
          <span className="rounded-full bg-primary-sand px-2.5 py-1">{displayLabel(vehicle.fuelType)}</span>
          <span className="rounded-full bg-primary-sand px-2.5 py-1">{displayLabel(vehicle.transmission)}</span>
        </div>
      </div>
      <div className="flex shrink-0 items-end justify-between gap-4 border-t border-primary-border pt-4 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
        <div className="sm:text-right">
          <p className="text-[11px] uppercase tracking-wide text-primary-muted">
            {vehicle.variantCount && vehicle.variantCount > 1 ? 'From' : 'Price'}
          </p>
          <p className="text-xl font-bold text-primary-text">{formatPrice(vehicle.price, vehicle.currency)}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-primary-border px-4 py-2 text-sm font-semibold text-primary-accent transition-colors group-hover:border-moss group-hover:bg-primary-surface">
          View details <span aria-hidden="true">→</span>
        </span>
      </div>
    </article>
  );
}

function VehiclesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { vehicles, loading, error } = usePublishedVehicles();
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const selectedMake = searchParams.get('make') || '';
  const makes = useMemo(
    () => [...new Set([...vehicles.map((v) => v.make), ...(selectedMake ? [selectedMake] : [])])].sort(),
    [vehicles, selectedMake]
  );

  const filters: Parameters<typeof searchVehicles>[0] = {
    query: searchParams.get('query') || undefined,
    bodyStyle: searchParams.get('bodyStyle') || undefined,
    fuelType: searchParams.get('fuelType') || undefined,
    condition: searchParams.get('condition') || undefined,
    transmission: searchParams.get('transmission') || undefined,
    make: searchParams.get('make') || undefined,
    sortBy: searchParams.get('sortBy') || 'popular',
    page: searchParams.get('page') ? parseInt(searchParams.get('page')!) : 1,
    limit: 9,
  };

  const minPrice = searchParams.get('minPrice');
  const maxPrice = searchParams.get('maxPrice');
  if (minPrice) filters.minPrice = parseInt(minPrice);
  if (maxPrice) filters.maxPrice = parseInt(maxPrice);

  // Filters run against every published variant, then hits collapse into one card per make + model.
  const matchingVariants = searchVehicles({ ...filters, page: 1, limit: vehicles.length || 1 }, vehicles).vehicles;
  const modelCards = groupVehiclesByModel(matchingVariants, filters.sortBy);
  const page = filters.page || 1;
  const limit = filters.limit || 9;
  const result = {
    vehicles: modelCards.slice((page - 1) * limit, (page - 1) * limit + limit),
    total: modelCards.length,
    page,
    limit,
    totalPages: Math.ceil(modelCards.length / limit),
  };
  const queryValue = searchParams.get('query') || '';

  const changeSort = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('sortBy', value);
    params.delete('page');
    router.push(`/vehicles?${params.toString()}`, { scroll: false });
  };

  return (
    <>
      <section className="relative overflow-hidden bg-forest pt-[var(--header-height)] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 20%, rgba(200,255,25,0.16), transparent 45%), radial-gradient(circle at 10% 90%, rgba(76,175,80,0.2), transparent 45%)',
          }}
        />
        <div className="container-main relative py-12 md:py-16">
          <nav aria-label="Breadcrumb" className="text-xs text-white/60">
            <Link href="/" className="hover:text-lime">Home</Link>
            <span aria-hidden="true" className="mx-2">/</span>
            <span className="text-white/90">Cars</span>
          </nav>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight md:text-5xl">Explore Our Cars</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/70 md:text-base">
            Browse new and pre-owned cars from our collection. Filter by what
            matters to you, compare the details, and find the one that fits.
          </p>
        </div>
      </section>

      <div className="container-main py-8 md:py-12">
        {loading ? (
          <p role="status" className="py-20 text-center text-primary-muted">Loading vehicles…</p>
        ) : error ? (
          <p role="alert" className="py-20 text-center text-red-600">{error}</p>
        ) : (
          <div className="grid items-start gap-8 lg:grid-cols-[264px_1fr]">
            <aside className="space-y-4 lg:sticky lg:top-[calc(var(--header-height)+1.5rem)] lg:max-h-[calc(100vh-var(--header-height)-3rem)] lg:overflow-y-auto lg:pr-1.5 lg:[scrollbar-width:thin]">
              <details className="group lg:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between rounded-2xl border border-primary-border bg-white px-5 py-4 text-sm font-bold text-primary-text">
                  Filters
                  <span aria-hidden="true" className="text-primary-muted">⌄</span>
                </summary>
                <div className="mt-3">
                  <VehicleFilters makes={makes} />
                </div>
              </details>
              <div className="hidden lg:block">
                <VehicleFilters makes={makes} />
              </div>
              <div className="hidden rounded-2xl border border-primary-border bg-primary-surface p-5 lg:block">
                <p className="text-sm font-semibold text-primary-text">Need a hand?</p>
                <p className="mt-2 text-sm leading-6 text-primary-muted">
                  Tell us what you are looking for and we will help you narrow
                  down the options.
                </p>
                <Link href="/contact" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-accent hover:text-forest">
                  Talk to us <span aria-hidden="true">→</span>
                </Link>
              </div>
            </aside>

            <div>
              <div className="flex flex-col gap-4 border-b border-primary-border pb-5 md:flex-row md:items-center md:justify-between">
                <div className="flex flex-1 items-center gap-3">
                  <form className="relative w-full max-w-sm">
                    {Array.from(searchParams.entries())
                      .filter(([key]) => key !== 'query' && key !== 'page')
                      .map(([key, value]) => (
                        <input key={key} type="hidden" name={key} value={value} />
                      ))}
                    <svg
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-primary-muted"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <circle cx="11" cy="11" r="7" />
                      <path d="m20 20-3.5-3.5" />
                    </svg>
                    <input
                      aria-label="Search vehicles"
                      type="text"
                      name="query"
                      placeholder="Search make, model..."
                      defaultValue={queryValue}
                      className="input-field pl-10"
                    />
                  </form>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-sm text-primary-muted">
                    <span className="font-semibold text-primary-text">{result.total}</span>{' '}
                    {result.total === 1 ? 'car' : 'cars'} found
                  </p>
                  <label className="flex items-center gap-2 text-sm text-primary-muted">
                    <span className="sr-only">Sort cars</span>
                    <select
                      aria-label="Sort cars"
                      value={searchParams.get('sortBy') || 'popular'}
                      onChange={(e) => changeSort(e.target.value)}
                      className="min-h-10 rounded-xl border border-primary-border bg-white px-3 text-sm text-primary-text focus:border-moss focus:outline-none focus:ring-2 focus:ring-moss/25"
                    >
                      {sortOptions.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </label>
                  <div className="hidden items-center gap-1 rounded-xl border border-primary-border bg-white p-1 sm:flex" role="group" aria-label="View mode">
                    <button
                      type="button"
                      aria-pressed={view === 'grid'}
                      aria-label="Grid view"
                      onClick={() => setView('grid')}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${view === 'grid' ? 'bg-primary-surface text-primary-accent' : 'text-primary-muted hover:text-primary-text'}`}
                    >
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                        <rect x="3" y="3" width="7" height="7" rx="1.5" />
                        <rect x="14" y="3" width="7" height="7" rx="1.5" />
                        <rect x="3" y="14" width="7" height="7" rx="1.5" />
                        <rect x="14" y="14" width="7" height="7" rx="1.5" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      aria-pressed={view === 'list'}
                      aria-label="List view"
                      onClick={() => setView('list')}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${view === 'list' ? 'bg-primary-surface text-primary-accent' : 'text-primary-muted hover:text-primary-text'}`}
                    >
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                        <rect x="3" y="4" width="18" height="4" rx="1.5" />
                        <rect x="3" y="10" width="18" height="4" rx="1.5" />
                        <rect x="3" y="16" width="18" height="4" rx="1.5" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>

              {result.vehicles.length > 0 ? (
                view === 'grid' ? (
                  <div className="vehicle-grid mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {result.vehicles.map((vehicle, index) => (
                      <VehicleCard key={vehicle.id} vehicle={vehicle} index={index} />
                    ))}
                  </div>
                ) : (
                  <div className="mt-6 space-y-4">
                    {result.vehicles.map((vehicle) => (
                      <ListRow key={vehicle.id} vehicle={vehicle} />
                    ))}
                  </div>
                )
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-primary-border bg-white py-20 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-surface">
                    <svg className="h-7 w-7 text-primary-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <circle cx="11" cy="11" r="7" />
                      <path d="m20 20-3.5-3.5" />
                    </svg>
                  </div>
                  <h2 className="mt-4 text-xl font-semibold text-primary-text">No cars match those filters</h2>
                  <p className="mt-2 text-sm text-primary-muted">Try widening the price range or removing a filter.</p>
                  <Link href="/vehicles" className="btn-primary mt-6">Clear filters</Link>
                </div>
              )}

              {result.totalPages > 1 && (
                <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
                  {result.page > 1 && (
                    <Link
                      aria-label="Previous page"
                      href={`/vehicles?${new URLSearchParams({ ...Object.fromEntries(searchParams.entries()), page: String(result.page - 1) })}`}
                      className="flex h-11 items-center justify-center rounded-xl border border-primary-border bg-white px-4 text-sm font-semibold text-primary-text transition-colors hover:border-moss"
                    >
                      Previous
                    </Link>
                  )}
                  {Array.from({ length: result.totalPages }, (_, i) => (
                    <Link
                      key={i + 1}
                      aria-label={`Page ${i + 1}`}
                      aria-current={result.page === i + 1 ? 'page' : undefined}
                      href={`/vehicles?${new URLSearchParams({ ...Object.fromEntries(searchParams.entries()), page: String(i + 1) })}`}
                      className={`flex h-11 w-11 items-center justify-center rounded-xl text-sm font-semibold transition-colors ${
                        result.page === i + 1
                          ? 'bg-forest text-white'
                          : 'border border-primary-border bg-white text-primary-text hover:border-moss'
                      }`}
                    >
                      {i + 1}
                    </Link>
                  ))}
                  {result.page < result.totalPages && (
                    <Link
                      aria-label="Next page"
                      href={`/vehicles?${new URLSearchParams({ ...Object.fromEntries(searchParams.entries()), page: String(result.page + 1) })}`}
                      className="flex h-11 items-center justify-center rounded-xl border border-primary-border bg-white px-4 text-sm font-semibold text-primary-text transition-colors hover:border-moss"
                    >
                      Next
                    </Link>
                  )}
                </nav>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default function VehiclesPage() {
  return (
    <>
      <Suspense
        fallback={
          <div className="flex min-h-[60vh] items-center justify-center">
            <p className="text-primary-muted">Loading vehicles...</p>
          </div>
        }
      >
        <VehiclesContent />
      </Suspense>
    </>
  );
}
