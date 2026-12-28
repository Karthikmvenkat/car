'use client';

import { Vehicle } from '@/lib/types';
import { formatPrice, displayLabel } from '@/lib/utils';
import { useFavorites } from '@/contexts/FavoritesContext';
import Link from 'next/link';
import { useGsapContext, createScrollReveal } from '@/hooks/useGsap';

interface VehicleCardProps {
  vehicle: Vehicle;
  index?: number;
}

export function VehicleCard({ vehicle, index = 0 }: VehicleCardProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const primaryImage =
    vehicle.images.find((img) => img.isPrimary) || vehicle.images[0];
  const saved = isFavorite(vehicle.id);
  const cardRef = useGsapContext(() => {
    createScrollReveal('.card-vehicle', { y: 12, duration: 0.4, stagger: 0, delay: (index % 3) * 0.045 });
  }, [vehicle.id, index]);

  return (
    <div ref={cardRef} className="h-full">
      <article className="card-vehicle group relative block h-full">
        <div className="relative aspect-[16/9] overflow-hidden bg-primary-surface">
          <img
            src={primaryImage?.url || '/images/placeholder-car.svg'}
            alt={primaryImage?.alt || `${vehicle.make} ${vehicle.model}`}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            loading="lazy"
          />

          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            {vehicle.featured && (
              <span className="rounded-full bg-lime px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-primary-dark">
                Featured
              </span>
            )}
            {vehicle.condition === 'new' && (
              <span className="rounded-full bg-forest/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
                New
              </span>
            )}
            {vehicle.condition === 'certified' && (
              <span className="rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary-accent">
                Certified
              </span>
            )}
          </div>

          <button
            className={`absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition-all duration-300 hover:scale-105 ${
              saved ? 'bg-forest text-lime' : 'bg-white/90 text-primary-text hover:text-primary-accent'
            }`}
            aria-pressed={saved}
            aria-label={saved ? `Remove ${vehicle.make} ${vehicle.model} from saved` : `Save ${vehicle.make} ${vehicle.model}`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleFavorite(vehicle.id);
            }}
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </button>
        </div>

        <div className="p-3.5">
          <div className="mb-2">
            <p className="text-[11px] text-primary-muted">{vehicle.bodyStyle}</p>
            <h3 className="mt-0.5 text-[15px] font-bold leading-snug text-primary-text transition-colors group-hover:text-primary-accent">
              <Link
                href={vehicle.detailsHref || `/vehicles/${vehicle.slug}`}
                className="after:absolute after:inset-0 focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-primary-accent"
              >
                {vehicle.make} {vehicle.model}
              </Link>
            </h3>
            {vehicle.variantCount && vehicle.variantCount > 1 ? (
              <p className="mt-0.5 truncate text-xs text-primary-muted">{vehicle.variantCount} variants available</p>
            ) : (
              vehicle.variant && <p className="mt-0.5 truncate text-xs text-primary-muted">{vehicle.variant}</p>
            )}
          </div>

          <div className="mb-2.5 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-sand px-2 py-0.5 text-[10px] font-medium text-primary-text/80">
              <svg className="h-2.5 w-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
              {displayLabel(vehicle.fuelType)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-sand px-2 py-0.5 text-[10px] font-medium text-primary-text/80">
              <svg className="h-2.5 w-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
              {displayLabel(vehicle.transmission)}
            </span>
          </div>

          <div className="flex items-end justify-between border-t border-primary-border pt-2.5">
            <div>
              <p className="text-[10px] uppercase tracking-wide text-primary-muted">
                {vehicle.variantCount && vehicle.variantCount > 1 ? 'From' : 'Price'}
              </p>
              <p className="text-[17px] font-bold text-primary-text">
                {formatPrice(vehicle.price, vehicle.currency)}
              </p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-surface text-primary-accent transition-all duration-200 group-hover:bg-lime group-hover:text-primary-dark">
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M7 17 17 7M8 7h9v9" />
              </svg>
            </span>
          </div>
        </div>
      </article>
    </div>
  );
}
