'use client';

import Link from 'next/link';
import { Vehicle } from '@/lib/types';
import { useFavorites } from '@/contexts/FavoritesContext';
import { formatPrice, displayLabel, cn } from '@/lib/utils';
import { useGsapContext, createScrollReveal, prefersReducedMotion } from '@/hooks/useGsap';

interface PopularVehiclesProps {
  vehicles: Vehicle[];
}

const badges = ['New Arrival', 'Popular', 'Best Value'];

function SpecIcon({ type }: { type: 'fuel' | 'gear' | 'speed' }) {
  if (type === 'fuel') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M5 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16M3 21h13" />
        <path d="M14 9h2a2 2 0 0 1 2 2v4.5a1.5 1.5 0 0 0 3 0V8l-2.5-2.5M7 7h5" />
      </svg>
    );
  }
  if (type === 'gear') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M6 5v14M18 5v14M6 12h12M6 5h12" />
        <circle cx="6" cy="5" r="1.4" fill="currentColor" stroke="none" />
        <circle cx="18" cy="5" r="1.4" fill="currentColor" stroke="none" />
        <circle cx="6" cy="19" r="1.4" fill="currentColor" stroke="none" />
        <circle cx="18" cy="19" r="1.4" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 12 8 8M12 12l5 3" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

export function PopularVehicles({ vehicles }: PopularVehiclesProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const affordable = vehicles.filter(
    (vehicle) => vehicle.currency === 'INR' && vehicle.price > 0 && vehicle.price < 10_000_000,
  );
  const withImages = affordable.filter((vehicle) => vehicle.images.length > 0);
  const featured = (withImages.length >= 3 ? withImages : vehicles.filter((v) => v.images.length > 0)).slice(0, 3);

  const sectionRef = useGsapContext((ctx) => {
    if (prefersReducedMotion()) return;

    createScrollReveal('.popular-animate', {
      y: 24,
      duration: 0.55,
      stagger: 0.08,
      start: 'top 85%',
    });
  }, [featured.length]);

  return (
    <section ref={sectionRef} className="container-main pb-10 pt-8 md:pt-10">
      <div className="popular-animate mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-primary-text md:text-[2rem]">
            Featured Vehicles
          </h2>
          <p className="mt-1 text-sm text-primary-muted md:text-base">
            Handpicked cars from our premium collection
          </p>
        </div>
        <Link
          href="/vehicles"
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary-accent transition-colors hover:text-forest"
        >
          View All Cars <span aria-hidden="true">→</span>
        </Link>
      </div>

      {featured.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((vehicle, index) => {
            const saved = isFavorite(vehicle.id);
            const image = vehicle.images[0]?.url;
            return (
              <article
                key={vehicle.id}
                className="popular-animate group flex flex-col overflow-hidden rounded-2xl border border-primary-border bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative flex h-40 items-center justify-center bg-white px-4 py-3">
                  <span className="absolute left-4 top-4 z-10 rounded-full bg-primary-accent px-3.5 py-1.5 text-xs font-semibold text-white">
                    {badges[index] ?? 'Featured'}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(vehicle.id)}
                    aria-pressed={saved}
                    aria-label={saved ? `Remove ${vehicle.make} ${vehicle.model} from saved cars` : `Save ${vehicle.make} ${vehicle.model}`}
                    className={cn(
                      'absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full transition-colors',
                      saved
                        ? 'bg-primary-accent text-white'
                        : 'text-primary-text hover:bg-primary-surface hover:text-primary-accent',
                    )}
                  >
                    <HeartIcon filled={saved} />
                  </button>
                  {image ? (
                    <img
                      src={image}
                      alt={`${vehicle.make} ${vehicle.model}`}
                      loading="lazy"
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <img
                      src="/images/placeholder-car.svg"
                      alt=""
                      className="h-full w-full object-contain opacity-60"
                    />
                  )}
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <h3 className="text-[15px] font-bold text-primary-text">
                    {vehicle.make} {vehicle.model}
                  </h3>
                  {vehicle.variant && (
                    <p className="mt-1 text-[13px] text-primary-muted">{vehicle.variant}</p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-primary-muted">
                    <span className="flex items-center gap-1.5">
                      <SpecIcon type="fuel" />
                      {displayLabel(vehicle.fuelType)}
                    </span>
                    <span aria-hidden="true" className="h-4 w-px bg-primary-border" />
                    <span className="flex items-center gap-1.5">
                      <SpecIcon type="gear" />
                      {displayLabel(vehicle.transmission)}
                    </span>
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                    <p className="text-[17px] font-extrabold tracking-tight text-primary-text">
                      {formatPrice(vehicle.price, vehicle.currency)}
                    </p>
                    <Link
                      href={vehicle.detailsHref || '/vehicles'}
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-primary-accent/40 px-3 text-xs font-semibold text-primary-accent transition-colors hover:bg-primary-surface"
                    >
                      View Details
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-primary-border bg-white p-10 text-center">
          <p className="font-semibold text-primary-text">New arrivals are on the way.</p>
          <p className="mt-2 text-sm text-primary-muted">
            Check back soon, or explore the full collection.
          </p>
          <Link href="/vehicles" className="btn-primary mt-6">Browse cars</Link>
        </div>
      )}
    </section>
  );
}
