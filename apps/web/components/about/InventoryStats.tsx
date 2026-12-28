'use client';

import { usePublishedVehicles } from '@/lib/use-published-vehicles';

export function InventoryStats() {
  const { vehicles, loading } = usePublishedVehicles();
  const stats = [
    { label: 'Cars in the collection', value: vehicles.length },
    { label: 'Brands represented', value: new Set(vehicles.map((v) => v.make)).size },
    { label: 'Electric & hybrid cars', value: vehicles.filter((v) => /electric|hybrid/i.test(v.fuelType)).length },
    { label: 'Body styles to choose from', value: new Set(vehicles.map((v) => v.bodyStyle)).size },
  ];

  return (
    <dl className="grid grid-cols-2 gap-6 border-t border-white/10 pt-8 md:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label}>
          <dd className="text-3xl font-extrabold text-lime">
            {loading ? '—' : stat.value}
          </dd>
          <dt className="mt-2 text-xs uppercase tracking-[0.14em] text-white/60">{stat.label}</dt>
        </div>
      ))}
    </dl>
  );
}
