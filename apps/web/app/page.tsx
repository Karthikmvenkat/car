'use client';

import { Hero } from '@/components/home/Hero';
import { ExploreCollection } from '@/components/home/ExploreCollection';
import { ExploreBrands } from '@/components/home/ExploreBrands';
import { VehicleSearch } from '@/components/home/VehicleSearch';
import { PopularVehicles } from '@/components/home/PopularVehicles';
import { DemoCars } from '@/components/home/DemoCars';
import { TrustSection } from '@/components/home/TrustSection';
import { EditorialBanner } from '@/components/home/EditorialBanner';
import { Testimonials } from '@/components/home/Testimonials';
import { usePublishedVehicles } from '@/lib/use-published-vehicles';

export default function HomePage() {
  const { vehicles } = usePublishedVehicles();
  const demoVehicles = vehicles.slice(6, 12);

  return (
    <>
      <Hero />
      <VehicleSearch />
      <ExploreCollection />
      <ExploreBrands vehicles={vehicles} />
      <PopularVehicles vehicles={vehicles} />
      <DemoCars vehicles={demoVehicles} />
      <TrustSection />
      <EditorialBanner />
      <Testimonials />
    </>
  );
}
