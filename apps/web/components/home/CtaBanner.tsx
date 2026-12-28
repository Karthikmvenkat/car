'use client';

import Link from 'next/link';
import { useGsapContext, createScrollReveal, prefersReducedMotion } from '@/hooks/useGsap';
import { useSiteBranding } from '@/contexts/SiteBrandingContext';

export function CtaBanner() {
  const branding = useSiteBranding();
  const sectionRef = useGsapContext((ctx) => {
    if (prefersReducedMotion()) return;

    createScrollReveal('.cta-animate', {
      y: 20,
      duration: 0.55,
      stagger: 0.08,
      start: 'top 88%',
    });
  }, []);

  return (
    <section ref={sectionRef} className="container-main pb-16 md:pb-20">
      <div className="relative overflow-hidden rounded-3xl bg-forest px-6 py-12 text-center text-white sm:px-10 md:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 15% 20%, rgba(200,255,25,0.16), transparent 40%), radial-gradient(circle at 85% 85%, rgba(76,175,80,0.22), transparent 45%)',
          }}
        />
        <div className="relative mx-auto max-w-2xl">
          <p className="cta-animate eyebrow-light">Ready when you are</p>
          <h2 className="cta-animate mt-4 text-3xl font-bold tracking-tight md:text-4xl">
            Find a car you will love to drive
          </h2>
          <p className="cta-animate mt-4 text-sm leading-7 text-white/70 md:text-base">
            Browse the full collection, compare your favourites, and get in
            touch with {branding.siteName} when you are ready.
          </p>
          <div className="cta-animate mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/vehicles" className="btn-lime px-7">
              Browse cars
              <span aria-hidden="true">→</span>
            </Link>
            <Link href="/contact" className="btn-outline-light px-7">
              Contact us
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
