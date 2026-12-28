'use client';

import Link from 'next/link';
import { useGsapContext, createScrollReveal, prefersReducedMotion } from '@/hooks/useGsap';

export function EditorialBanner() {
  const sectionRef = useGsapContext((ctx) => {
    if (prefersReducedMotion()) return;

    createScrollReveal('.editorial-animate', {
      y: 20,
      duration: 0.55,
      stagger: 0.07,
      start: 'top 85%',
    });
  }, []);

  return (
    <section ref={sectionRef} className="container-main pb-10">
      <div className="relative isolate overflow-hidden rounded-2xl bg-forest text-white">
        <img
          src="/images/home/electric.webp"
          alt=""
          loading="lazy"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[72%_center]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-r from-forest via-forest/85 to-forest/25 md:via-forest/70 md:to-transparent"
        />
        <div className="relative max-w-xl px-6 py-9 md:px-10 md:py-10">
          <h2 className="editorial-animate text-3xl font-bold leading-tight tracking-tight md:text-[2.35rem]">
            Drive the <span className="text-lime">Electric Future.</span>
          </h2>
          <p className="editorial-animate mt-3 max-w-md text-sm leading-6 text-white/80 md:text-base">
            Explore our curated selection of electric and hybrid vehicles.
            Premium performance meets sustainable driving.
          </p>
          <div className="editorial-animate mt-6 flex flex-wrap gap-3">
            <Link href="/vehicles?fuelType=Electric" className="btn-lime !rounded-lg px-5">
              Explore EVs
              <span aria-hidden="true">→</span>
            </Link>
            <Link href="/vehicles?fuelType=Hybrid" className="btn-outline-light !rounded-lg px-5">
              View Hybrids
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
