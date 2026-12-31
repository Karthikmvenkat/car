'use client';
import Link from 'next/link';
import { usePublishedVehicles } from '@/lib/use-published-vehicles';
import { Vehicle } from '@/lib/types';

const categories: Array<{
  label: string;
  href: string;
  match: (vehicle: Vehicle) => boolean;
  electric?: boolean;
}> = [
  { label: 'SUV', href: '/vehicles?bodyStyle=SUV', match: (v) => v.bodyStyle.toLowerCase() === 'suv' },
  { label: 'Sedan', href: '/vehicles?bodyStyle=Sedan', match: (v) => v.bodyStyle.toLowerCase() === 'sedan' },
  { label: 'Hatchback', href: '/vehicles?bodyStyle=Hatchback', match: (v) => v.bodyStyle.toLowerCase() === 'hatchback' },
  { label: 'Coupe', href: '/vehicles?bodyStyle=Coupe', match: (v) => v.bodyStyle.toLowerCase() === 'coupe' },
  { label: 'MPV', href: '/vehicles?bodyStyle=MPV', match: (v) => v.bodyStyle.toLowerCase() === 'mpv' },
  {
    label: 'Electric',
    href: '/vehicles?fuelType=Electric',
    match: (v) => /electric|hybrid/i.test(v.fuelType),
    electric: true,
  },
];

// Written out rather than built from a number, because Tailwind only keeps
// the class names it can see in the source.
const GRID_BY_COUNT: Record<number, string> = {
  1: 'grid-cols-1 max-w-xs',
  2: 'grid-cols-2 max-w-md',
  3: 'grid-cols-2 sm:grid-cols-3 max-w-2xl',
  4: 'grid-cols-2 sm:grid-cols-4 max-w-3xl',
  5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5',
  6: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
};

export function ExploreCollection() {
  const { vehicles } = usePublishedVehicles();

  // Only the body types the catalogue actually holds. A tile for a kind of
  // car nobody stocks sends people to an empty listing, so it is left out
  // rather than shown as "Coming soon".
  const available = categories
    .map((category) => {
      const matches = vehicles.filter(category.match);
      return {
        category,
        count: matches.length,
        image: matches.find((vehicle) => vehicle.images[0]?.url)?.images[0]?.url,
      };
    })
    .filter((entry) => entry.count > 0);

  // Nothing to explore yet, or the catalogue has not arrived: show no
  // heading rather than an empty row under one.
  if (available.length === 0) return null;

  return (
    <section className="container-main pb-6 pt-12 md:pt-16">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold tracking-tight text-primary-text md:text-[2rem]">
          Explore by Body Type
        </h2>
        <Link
          href="/vehicles"
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary-accent transition-colors hover:text-forest"
        >
          View All Types <span aria-hidden="true">→</span>
        </Link>
      </div>

      <div className={`mt-6 grid gap-3 md:gap-4 ${GRID_BY_COUNT[Math.min(available.length, 6)]}`}>
        {available.map(({ category, count, image }) => {
          return (
            <Link
              key={category.label}
              href={category.href}
              className="group flex flex-col items-center justify-center rounded-2xl border border-primary-border bg-white px-4 py-5 text-center shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-moss/60 hover:shadow-lg"
            >
              <span className="flex h-20 w-full items-center justify-center overflow-hidden rounded-lg bg-primary-sand sm:h-24">
                <img
                  src={image || '/images/placeholder-car.svg'}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </span>
              <span className="mt-3 flex items-center gap-1 text-base font-bold text-primary-text">
                {category.label}
                {category.electric && (
                  <svg viewBox="0 0 24 24" className="h-4 w-4 text-primary-accent" fill="currentColor" aria-hidden="true">
                    <path d="m13 2-9 12h7l-1 8 9-12h-7l1-8z" />
                  </svg>
                )}
              </span>
              <span className="mt-0.5 text-sm text-primary-muted">
                {count > 0 ? `${count}+ Cars` : 'Coming soon'}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
