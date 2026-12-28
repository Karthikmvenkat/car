import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Explore Our Cars',
  description:
    'Browse new and pre-owned cars from the PrimeDrive4U collection. Filter by brand, body style, fuel, transmission and budget.',
};

export default function VehiclesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
