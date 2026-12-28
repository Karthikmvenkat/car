'use client';

import { useGsapContext, createScrollReveal, prefersReducedMotion } from '@/hooks/useGsap';
import { useSiteBranding } from '@/contexts/SiteBrandingContext';

const values = [
  {
    icon: (
      <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
    title: 'Curated Inventory',
    description: 'Verified & quality checked cars',
  },
  {
    icon: (
      <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v10M9.6 9.2c0-1 .9-1.7 2.4-1.7s2.4.7 2.4 1.7c0 2.6-4.8 1.4-4.8 4 0 1 .9 1.7 2.4 1.7s2.4-.7 2.4-1.7" />
      </svg>
    ),
    title: 'Transparent Pricing',
    description: 'No hidden charges',
  },
  {
    icon: (
      <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
        <path d="M18 19c0 1.1-.9 2-2 2h-2M4 14a2 2 0 0 0 2 2h1v-5H6a2 2 0 0 0-2 2zM20 14a2 2 0 0 1-2 2h-1v-5h1a2 2 0 0 1 2 2z" />
      </svg>
    ),
    title: 'Expert Guidance',
    description: 'From search to ownership',
  },
  {
    icon: (
      <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="m13 2-9 12h7l-1 8 9-12h-7l1-8z" />
      </svg>
    ),
    title: 'Seamless Experience',
    description: 'Simple, fast and hassle-free',
  },
];

export function TrustSection() {
  const branding = useSiteBranding();
  const sectionRef = useGsapContext((ctx) => {
    if (prefersReducedMotion()) return;

    createScrollReveal('.trust-animate', {
      y: 20,
      duration: 0.5,
      stagger: 0.06,
      start: 'top 88%',
    });
  }, []);

  return (
    <section ref={sectionRef} className="container-main pb-10">
      <div className="rounded-2xl bg-primary-surface px-6 py-8 md:px-8 md:py-9">
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-[1.7fr_repeat(4,1fr)] lg:gap-0">
          <div className="trust-animate lg:pr-8">
            <h2 className="text-2xl font-bold tracking-tight text-primary-text md:text-[2rem]">
              Why Choose {branding.siteName}?
            </h2>
            <p className="mt-2 max-w-xs text-sm leading-6 text-primary-muted">
              A seamless and trustworthy car buying experience built around your needs.
            </p>
          </div>

          {values.map((value) => (
            <div
              key={value.title}
              className="trust-animate flex flex-col items-center gap-2 text-center lg:border-l lg:border-primary-border lg:px-4"
            >
              <span className="shrink-0 text-primary-accent">{value.icon}</span>
              <div>
                <h3 className="text-sm font-bold text-primary-text">{value.title}</h3>
                <p className="mt-0.5 text-xs leading-5 text-primary-muted">{value.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
