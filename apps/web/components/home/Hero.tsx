'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

const indicators = [
  {
    label: 'Verified Cars',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
  {
    label: 'Transparent Pricing',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v10M9.6 9.2c0-1 .9-1.7 2.4-1.7s2.4.7 2.4 1.7c0 2.6-4.8 1.4-4.8 4 0 1 .9 1.7 2.4 1.7s2.4-.7 2.4-1.7" />
      </svg>
    ),
  },
  {
    label: 'Expert Support',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
        <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
        <path d="M18 19c0 1.1-.9 2-2 2h-2M4 14a2 2 0 0 0 2 2h1v-5H6a2 2 0 0 0-2 2zM20 14a2 2 0 0 1-2 2h-1v-5h1a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
];

export function Hero() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-hero-reveal]', {
        y: 22,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'all',
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={ref}
      className="relative isolate overflow-hidden bg-forest text-white"
    >
      <img
        src="/images/home/hero.webp"
        alt=""
        fetchPriority="high"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-[70%_center]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-r from-forest via-forest/85 to-forest/10"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-forest via-transparent to-forest/35"
      />

      <div className="container-main pb-40 pt-[calc(var(--header-height)+3rem)] md:pb-48 md:pt-[calc(var(--header-height)+4rem)]">
        <div className="max-w-2xl">
          <p
            data-hero-reveal
            className="text-[11px] font-semibold uppercase tracking-[0.32em] text-lime sm:text-xs"
          >
            Find &middot; Compare &middot; Drive
          </p>
          <h1
            data-hero-reveal
            className="mt-5 text-[2.75rem] font-extrabold leading-[1.04] tracking-tight sm:text-6xl xl:text-[4.75rem]"
          >
            Find the Perfect
            <br />
            Car <span className="text-lime">for You</span>
          </h1>
          <p
            data-hero-reveal
            className="mt-6 max-w-lg text-base leading-7 text-white/80 sm:text-lg"
          >
            Explore a curated range of new and pre-owned cars. Compare,
            shortlist, and choose with confidence.
          </p>
          <div data-hero-reveal className="mt-8 flex flex-wrap gap-3">
            <Link href="/vehicles" className="btn-lime !rounded-lg px-6">
              Explore Cars
              <span aria-hidden="true">→</span>
            </Link>
            <Link href="/compare" className="btn-outline-light !rounded-lg px-6">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M12 3v18M7 6 3 12h8L7 6zM17 6l-4 6h8l-4-6z" />
              </svg>
              Compare Cars
            </Link>
          </div>
          <ul
            data-hero-reveal
            className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm font-medium text-white/90"
          >
            {indicators.map((item, index) => (
              <li key={item.label} className="flex items-center gap-2.5">
                <span className="text-lime">{item.icon}</span>
                {item.label}
                {index < indicators.length - 1 && (
                  <span aria-hidden="true" className="ml-3 hidden h-5 w-px bg-white/20 sm:block" />
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
