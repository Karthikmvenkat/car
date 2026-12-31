'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api-client';
import { usePublishedVehicles } from '@/lib/use-published-vehicles';
import { Vehicle } from '@/lib/types';

/**
 * Side-profile silhouettes, one per body type.
 *
 * A photograph of whichever car happened to be in stock made every tile look
 * like a listing for that car: the SUV tile was a Tata Punch, and would have
 * become a different car as soon as stock changed. A drawing of the shape
 * says "SUV" no matter what is in the showroom, and it is the roofline that
 * carries the meaning — upright and boxy for an SUV, notched for a sedan,
 * cut short for a hatchback, long and falling for a coupe, one continuous
 * box for an MPV.
 *
 * Drawn on a 64x28 canvas with wheels at x=17 and x=47 so the set shares a
 * stance and reads as one family.
 */
/**
 * Side-profile marks, one per body type, drawn in the PrimeDrive4U palette.
 *
 * A photograph of whichever car happened to be in stock made every tile look
 * like a listing for that car: the SUV tile was a Tata Punch, and would have
 * become a different car as soon as stock changed.
 *
 * Each mark is a forest body with its glass picked out in lime, the same
 * pairing the wordmark uses, so the row reads as part of the brand rather
 * than as stock clip art. The roofline carries the meaning — upright and
 * boxy for an SUV, notched for a sedan, cut short for a hatchback, falling
 * for a coupe, one unbroken box for an MPV — and the glass follows it, so
 * the shapes stay apart from each other at tile size.
 *
 * Drawn on a 64x31 canvas with wheels at x=17 and x=47 so the set shares a
 * stance.
 */
type BodyMark = { body: string; glass: string };

const BODY_SHAPES: Record<string, BodyMark> = {
  SUV: {
    body: 'M3 24V16.6q0-1.5 2-1.8l8-.8 5-9.2Q18.8 3.4 20.6 3.4h24.8q1.9 0 2.8 1.5l4.6 9.4 7 .9q2 .4 2 1.8V24Z',
    glass: 'M21.2 5.4H31v7.2H18.9ZM33 5.4h11.8l3.4 7.2H33Z',
  },
  Sedan: {
    body: 'M2 24v-5.4q0-1.5 2-1.9l11-1.3 8-5.9q1.1-.9 2.7-.9H38q1.9 0 3.1 1.1l6.6 5.9 12.3 1.4q2 .4 2 1.8V24Z',
    glass: 'M26.6 11h5.2v4.5H21.6ZM33.6 11h4.8l5.2 4.5H33.6Z',
  },
  Hatchback: {
    body: 'M5 24v-6.3q0-1.5 2.1-1.8l7.4-.8 6.3-7.3q1.1-1.2 2.8-1.2h18.6q1.9 0 3 1.3l6.2 7.8 5.6.7q2 .3 2 1.7V24Z',
    glass: 'M25.6 9.3h6.4v5.4H21.5ZM34 9.3h7.4l4.3 5.4H34Z',
  },
  Coupe: {
    body: 'M2 24v-5.1q0-1.5 2-1.9l13-2.2 9.4-5.9q1.3-.9 3-.9h7.2q2.1 0 3.6 1.3L54 16.6l6.5 1.1q1.9.4 1.9 1.7V24Z',
    glass: 'M28.8 11h4v4.2h-8.4ZM34.6 11h2.2l9 4.2H34.6Z',
  },
  MPV: {
    body: 'M3 24v-8.2q0-1.5 2-1.8l6-.8 6.4-9.6Q18.4 2.2 20.2 2.2h26q2 0 2.8 1.6l3.1 9.6 7 1q1.9.3 1.9 1.7V24Z',
    glass: 'M21 4.3h8.6v8H17.4ZM31.8 4.3h13.8l2.5 8H31.8Z',
  },
  Electric: {
    body: 'M2 24v-5.4q0-1.5 2-1.9l11-1.3 8-5.9q1.1-.9 2.7-.9H38q1.9 0 3.1 1.1l6.6 5.9 12.3 1.4q2 .4 2 1.8V24Z',
    glass: 'M26.6 11h5.2v4.5H21.6ZM33.6 11h4.8l5.2 4.5H33.6Z',
  },
};

function BodyIcon({ label }: { label: string }) {
  const mark = BODY_SHAPES[label] ?? BODY_SHAPES.Sedan;
  return (
    <svg
      viewBox="0 0 64 31"
      role="img"
      aria-hidden="true"
      className="h-full w-full transition-transform duration-300 group-hover:scale-105"
    >
      <path d={mark.body} className="fill-forest" />
      <path d={mark.glass} className="fill-lime" fillRule="evenodd" />
      {[17, 47].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="24" r="5.4" className="fill-forest" />
          <circle cx={cx} cy="24" r="2.3" className="fill-lime" />
        </g>
      ))}
      {label === 'Electric' && (
        <path d="M33 .5 29.75 4.7h2.3L31.3 8l3.3-4.3h-2.3L33 .5Z" className="fill-lime-500" />
      )}
    </svg>
  );
}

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

  // Which car an admin chose to stand for each body type. Until this
  // arrives, and for any type left unpinned, the tile falls back to a car
  // from the catalogue, so the section never waits on this request.
  const [pins, setPins] = useState<Record<string, string>>({});
  useEffect(() => {
    let active = true;
    api
      .get<Record<string, string>>('/configurator/showcase')
      .then((saved) => {
        if (active) setPins(saved ?? {});
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // Only the body types the catalogue actually holds. A tile for a kind of
  // car nobody stocks sends people to an empty listing, so it is left out
  // rather than shown as "Coming soon".
  const available = categories
    .map((category) => {
      const matches = vehicles.filter(category.match);
      const pinned = matches.find((vehicle) => vehicle.id === pins[category.label]);
      const shown = pinned ?? matches.find((vehicle) => vehicle.images[0]?.url);
      return { category, count: matches.length, image: shown?.images[0]?.url };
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
              <span className="flex h-20 w-full items-center justify-center overflow-hidden rounded-lg bg-primary-sand px-4 py-3 sm:h-24">
                {image ? (
                  <img
                    src={image}
                    alt=""
                    loading="lazy"
                    // Fit the whole car in the frame: cropping to fill cut the
                    // nose and tail off, which is most of what tells a body
                    // type apart.
                    className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <BodyIcon label={category.label} />
                )}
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
