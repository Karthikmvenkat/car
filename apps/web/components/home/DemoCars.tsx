'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { Vehicle } from '@/lib/types';
import { VehicleCard } from '@/components/vehicles/VehicleCard';
import { useGsapContext, createScrollReveal, prefersReducedMotion } from '@/hooks/useGsap';

interface DemoCarsProps {
  vehicles: Vehicle[];
}

export function DemoCars({ vehicles }: DemoCarsProps) {
  const sectionRef = useGsapContext((ctx) => {
    if (prefersReducedMotion()) return;

    createScrollReveal('.demo-animate', {
      y: 30,
      duration: 0.7,
      stagger: 0.1,
      start: 'top 82%',
    });
  }, [vehicles]);

  useEffect(() => {
    if (vehicles.length > 0 && window.location.hash === '#demo-cars') {
      document.getElementById('demo-cars')?.scrollIntoView({ block: 'start' });
    }
  }, [vehicles]);

  if (vehicles.length === 0) return null;

  return (
    <section ref={sectionRef} id="demo-cars" className="section-padding bg-primary-sand/50">
      <div className="container-main">
        <div className="demo-animate mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="mb-2 text-caption text-primary-accent">Drive Before You Decide</p>
            <h2 className="text-display-md font-bold tracking-tight text-primary-text">Demo Cars</h2>
            <p className="mt-3 max-w-lg text-body-lg text-primary-muted">
              Get behind the wheel before you buy. These cars are ready for a hands-on demo drive —
              book a slot and experience them in person.
            </p>
          </div>
          <Link
            href="/contact"
            className="group inline-flex shrink-0 items-center gap-2 text-body-md font-medium text-primary-accent transition-colors hover:text-primary-text"
          >
            Book a demo drive
            <svg
              className="h-4 w-4 transition-transform group-hover:translate-x-1"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((vehicle, index) => (
            <div key={vehicle.id} className="demo-animate">
              <VehicleCard vehicle={vehicle} index={index} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
