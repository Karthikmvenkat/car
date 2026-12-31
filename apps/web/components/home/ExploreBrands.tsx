'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api-client';
import { brandLogoSrc } from '@/lib/brand-logos';
import { Vehicle } from '@/lib/types';
import { useGsapContext, createScrollReveal, prefersReducedMotion } from '@/hooks/useGsap';

interface BrandItem {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  active?: boolean;
  _count?: { vehicles: number };
}

/**
 * What a tile shows when no emblem is bundled for the make.
 *
 * Initials were the old answer, and a make like Tata came out as a lone "T",
 * which reads as a mistake rather than a brand. The name itself always says
 * which make it is, so the tile stays useful until an emblem is added.
 */
function wordmark(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => (part.length > 3 ? part[0].toUpperCase() + part.slice(1).toLowerCase() : part.toUpperCase()))
    .join(' ');
}

function BrandMark({ brand }: { brand: BrandItem }) {
  const [failed, setFailed] = useState(false);
  const src = brandLogoSrc(brand.slug, brand.logoUrl) || '';

  if (!src || failed) {
    return (
      <span className="line-clamp-2 text-center text-sm font-bold leading-tight tracking-tight text-primary-text">
        {wordmark(brand.name)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={brand.name}
      loading="lazy"
      onError={() => setFailed(true)}
      className="max-h-11 w-auto max-w-[132px] object-contain"
    />
  );
}

export function ExploreBrands({ vehicles }: { vehicles: Vehicle[] }) {
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get<BrandItem[]>('/brands')
      .then((items) => {
        if (!active) return;
        const list = items.filter((brand) => brand.active !== false && (brand._count?.vehicles ?? 0) > 0);
        if (list.length > 0) {
          setBrands(list);
          return;
        }
        throw new Error('empty');
      })
      .catch(() => {
        if (!active) return;
        // Fall back to the makes present in live inventory.
        const makes = [...new Set(vehicles.map((vehicle) => vehicle.make))].sort();
        setBrands(
          makes.map((name) => ({
            id: name,
            name,
            slug: name.toLowerCase().replace(/\s+/g, '-'),
            _count: { vehicles: vehicles.filter((vehicle) => vehicle.make === name).length },
          })),
        );
      });
    return () => {
      active = false;
    };
  }, [vehicles]);

  const syncScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const total = Math.max(1, Math.ceil(el.scrollWidth / Math.max(1, el.clientWidth)));
    setCanPrev(el.scrollLeft > 2);
    setCanNext(el.scrollLeft < max - 2);
    setPages(total);
    setPage(Math.min(total - 1, Math.round(el.scrollLeft / Math.max(1, el.clientWidth))));
  }, []);

  useEffect(() => {
    syncScrollState();
    window.addEventListener('resize', syncScrollState);
    return () => window.removeEventListener('resize', syncScrollState);
  }, [brands.length, syncScrollState]);

  const scrollByPage = (direction: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.85, behavior: 'smooth' });
  };

  const goToPage = (index: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({ left: index * el.clientWidth, behavior: 'smooth' });
  };

  const sectionRef = useGsapContext((ctx) => {
    if (prefersReducedMotion()) return;
    createScrollReveal('.brands-animate', { y: 20, duration: 0.5, stagger: 0.06, start: 'top 88%' });
  }, [brands.length]);

  if (brands.length === 0) return null;

  return (
    <section ref={sectionRef} className="container-main pb-4 pt-8 md:pt-10">
      <div className="brands-animate flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold tracking-tight text-primary-text md:text-[2rem]">
          Explore by Brand
        </h2>
        <Link
          href="/vehicles"
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary-accent transition-colors hover:text-forest"
        >
          View All Brands <span aria-hidden="true">→</span>
        </Link>
      </div>

      <div className="brands-animate relative mt-5">
        <button
          type="button"
          onClick={() => scrollByPage(-1)}
          disabled={!canPrev}
          aria-label="Scroll brands left"
          className="absolute -left-3 top-1/2 z-10 hidden h-10 min-h-0 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-primary-border bg-white p-0 text-primary-text shadow-[0_8px_20px_-12px_rgba(11,46,26,0.5)] transition-all hover:border-moss hover:text-primary-accent disabled:pointer-events-none disabled:opacity-0 sm:flex"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => scrollByPage(1)}
          disabled={!canNext}
          aria-label="Scroll brands right"
          className="absolute -right-3 top-1/2 z-10 hidden h-10 min-h-0 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-primary-border bg-white p-0 text-primary-text shadow-[0_8px_20px_-12px_rgba(11,46,26,0.5)] transition-all hover:border-moss hover:text-primary-accent disabled:pointer-events-none disabled:opacity-0 sm:flex"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>

        <div
          ref={scrollerRef}
          onScroll={syncScrollState}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-1 pt-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {brands.map((brand) => (
            <Link
              key={brand.id}
              href={`/vehicles?make=${encodeURIComponent(brand.name)}`}
              aria-label={`Browse ${brand.name} cars`}
              title={brand.name}
              className="group flex h-[84px] w-[142px] shrink-0 snap-start items-center justify-center rounded-2xl border border-primary-border bg-white px-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-moss/60 hover:shadow-md sm:w-[158px]"
            >
              <BrandMark brand={brand} />
            </Link>
          ))}
        </div>
      </div>

      {pages > 1 && (
        <div className="brands-animate mt-4 flex items-center justify-center gap-1.5" role="tablist" aria-label="Brand pages">
          {Array.from({ length: pages }).map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => goToPage(index)}
              aria-label={`Go to brand page ${index + 1}`}
              aria-selected={page === index}
              role="tab"
              className={`h-1.5 min-h-0 rounded-full p-0 transition-all ${
                page === index ? 'w-5 bg-primary-accent' : 'w-1.5 bg-primary-border hover:bg-moss/60'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
