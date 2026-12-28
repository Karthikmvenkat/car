'use client';

import { useEffect, useState } from 'react';
import { api, assetUrl } from './api-client';
import { ColorOption, Vehicle } from './types';
import { useLocations } from '@/contexts/LocationContext';

interface PublishedListing {
  locations?: Array<{ id: string; name: string; city: string }>;
  id: string; slug: string; make: string; model: string; variant: string | null;
  year: number; price: number; currency: string; bodyStyle: string;
  fuelType: string; transmission: string; mileage: number;
  drivetrain?: string | null; exteriorColor?: string | null; interiorColor?: string | null;
  specifications?: Record<string, unknown> | null;
  features?: string[];
  colours?: Array<{ name: string; hex?: string | null }>;
  condition: Vehicle['condition']; featured: boolean;
  createdAt: string; updatedAt: string; imageUrl: string | null;
}

export function toListingVehicle(v: PublishedListing): Vehicle {
  return { ...v, variant: v.variant || undefined, status: 'available',
    specifications: v.specifications ?? null,
    features: v.features ?? [],
    drivetrain: v.drivetrain ?? undefined,
    interiorColor: v.interiorColor ?? undefined,
    availableColors: (v.colours ?? []).map((colour) => ({ name: colour.name, hex: colour.hex || '#9a9d9f', type: 'exterior' as const })),
    detailsHref: `/configurator?vehicle=${encodeURIComponent(v.slug)}`,
    exteriorColor: v.exteriorColor || '', locationId: '',
    images: v.imageUrl ? [{ id: `${v.id}-primary`, url: assetUrl(v.imageUrl)!, alt: `${v.year} ${v.make} ${v.model}`, isPrimary: true, order: 0 }] : [],
  };
}

/** Collapse published variants into one card per make + model; buyers pick the variant on the details page. */
export function groupVehiclesByModel(vehicles: Vehicle[], sortBy = 'popular'): Vehicle[] {
  const byModel = new Map<string, Vehicle[]>();
  for (const vehicle of vehicles) {
    const key = `${vehicle.make.toLowerCase()}|${vehicle.model.toLowerCase()}`;
    const group = byModel.get(key);
    if (group) group.push(vehicle);
    else byModel.set(key, [vehicle]);
  }

  const groups = [...byModel.values()].map((list) => {
    if (list.length === 1) return { ...list[0], variantCount: 1 };
    const entry = list.reduce(
      (low, v) => (v.price > 0 && (low.price <= 0 || v.price < low.price) ? v : low),
      list[0]
    );
    const colours = new Map<string, ColorOption>();
    for (const vehicle of list) {
      for (const colour of vehicle.availableColors ?? []) {
        const key = colour.name.toLowerCase();
        if (!colours.has(key)) colours.set(key, colour);
      }
    }
    return {
      ...entry,
      year: Math.max(...list.map((v) => v.year)),
      featured: list.some((v) => v.featured),
      createdAt: list.reduce((latest, v) => (v.createdAt > latest ? v.createdAt : latest), list[0].createdAt),
      availableColors: [...colours.values()],
      variant: undefined,
      variantCount: list.length,
    };
  });

  const newestFirst = (a: Vehicle, b: Vehicle) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  return [...groups].sort((a, b) => {
    if (sortBy === 'price-asc') return a.price - b.price;
    if (sortBy === 'price-desc') return b.price - a.price;
    if (sortBy === 'mileage-asc') return a.mileage - b.mileage;
    if (sortBy === 'newest' || sortBy === 'year-desc') return newestFirst(a, b);
    return Number(b.featured) - Number(a.featured) || newestFirst(a, b);
  });
}

export function usePublishedVehicles() {
  const { selectedId, loading: locationsLoading } = useLocations();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    if (locationsLoading) return;
    let active = true;
    setLoading(true); setVehicles([]);
    const refresh = () => api.get<PublishedListing[]>('/configurator/vehicles' + (selectedId ? '?locationId=' + encodeURIComponent(selectedId) : ''))
      .then((items) => { if (active) { setVehicles(items.map(toListingVehicle)); setError(''); } })
      .catch(() => { if (active) { setVehicles([]); setError('Unable to load vehicles for this location. Choose another location or refresh to retry.'); } })
      .finally(() => { if (active) setLoading(false); });
    refresh();
    window.addEventListener('focus', refresh);
    return () => { active = false; window.removeEventListener('focus', refresh); };
  }, [selectedId, locationsLoading]);
  return { vehicles, loading, error };
}
