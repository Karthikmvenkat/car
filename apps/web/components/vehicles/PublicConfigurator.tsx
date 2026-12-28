'use client';

import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useFavorites } from '@/contexts/FavoritesContext';
import { api, assetUrl } from '@/lib/api-client';
import {
  PublicVehicle,
  PublicColour,
  formatPrice,
} from '@/lib/configurator-types';
import { calculateEmi } from '@/lib/emi';
import { QuotationRequest } from './QuotationRequest';

interface ListingVehicle {
  id: string;
  slug: string;
  make: string;
  model: string;
  variant: string | null;
  year: number;
  price: number;
  currency: string;
  bodyStyle: string;
  fuelType: string;
  transmission: string;
  mileage: number;
  condition: string;
  featured: boolean;
  imageUrl: string | null;
}

type GalleryPhoto = { url: string; alt: string; colourId?: string };

const TABS = ['Overview', 'Specifications', 'Features', 'Variants & Prices', 'Gallery', 'Reviews'] as const;
type Tab = (typeof TABS)[number];
const tabId = (tab: Tab) => `tab-${tab.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

type IconName =
  | 'fuel' | 'gear' | 'body' | 'calendar' | 'gauge' | 'shield' | 'tag' | 'phone'
  | 'heart' | 'check' | 'rupee' | 'steering' | 'headset' | 'left' | 'right'
  | 'expand' | 'info' | 'emi' | 'close';

function Icon({ name, className = 'h-4 w-4', fill = false }: { name: IconName; className?: string; fill?: boolean }) {
  const base = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true,
  };
  switch (name) {
    case 'fuel':
      return (
        <svg {...base}>
          <path d="M5 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16M3.5 21h12" />
          <path d="M5 9h9" />
          <path d="M14 12h1.5a2 2 0 0 1 2 2v3a1.5 1.5 0 0 0 3 0V8l-2-2" />
        </svg>
      );
    case 'gear':
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="3.2" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" />
        </svg>
      );
    case 'body':
      return (
        <svg {...base}>
          <path d="M3 15h18M5.2 15 7 9.9A2 2 0 0 1 8.9 8.5h6.2a2 2 0 0 1 1.9 1.4L18.8 15" />
          <path d="M4.5 15v3h3v-3M16.5 15v3h3v-3" />
        </svg>
      );
    case 'calendar':
    case 'emi':
      return (
        <svg {...base}>
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M8 3v4M16 3v4M3 10h18" />
          {name === 'emi' && <path d="M8 14h4M8 17h6" />}
        </svg>
      );
    case 'gauge':
      return (
        <svg {...base}>
          <path d="M4 18a9 9 0 1 1 16 0" />
          <path d="M12 14l3.5-4.5" />
          <circle cx="12" cy="14" r="1.4" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...base}>
          <path d="M12 3 5 6v5c0 4.5 3 7.6 7 9 4-1.4 7-4.5 7-9V6l-7-3Z" />
          <path d="m9.2 11.8 1.9 1.9 3.9-3.9" />
        </svg>
      );
    case 'tag':
      return (
        <svg {...base}>
          <path d="M20.6 13.6 13.6 20.6a2 2 0 0 1-2.8 0l-7.4-7.4A2 2 0 0 1 2.8 11.8V4.8a2 2 0 0 1 2-2h7a2 2 0 0 1 1.4.6l7.4 7.4a2 2 0 0 1 0 2.8Z" />
          <circle cx="7.5" cy="7.5" r="1.2" />
        </svg>
      );
    case 'phone':
      return (
        <svg {...base}>
          <path d="M6.5 3.5 9 4l1.5 4-2 1.5a11 11 0 0 0 6 6L16 13.5l4 1.5.5 2.5a2 2 0 0 1-2.2 2.3A16.5 16.5 0 0 1 4.2 5.7 2 2 0 0 1 6.5 3.5Z" />
        </svg>
      );
    case 'heart':
      return (
        <svg {...base} fill={fill ? 'currentColor' : 'none'}>
          <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21.2l7.8-7.7 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
        </svg>
      );
    case 'check':
      return (
        <svg {...base} strokeWidth={2.4}>
          <path d="m5 12 4.5 4.5L19 7" />
        </svg>
      );
    case 'rupee':
      return (
        <svg {...base}>
          <path d="M6 4h12M6 9h12" />
          <path d="M15 4c0 4.5-3.5 5-9 5l9 11" />
        </svg>
      );
    case 'steering':
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="2.5" />
          <path d="M12 14.5V21M3.2 10.5 9.6 12M20.8 10.5 14.4 12" />
        </svg>
      );
    case 'headset':
      return (
        <svg {...base}>
          <path d="M4 13v-1a8 8 0 0 1 16 0v1" />
          <rect x="2.5" y="12.5" width="4" height="6" rx="1.5" />
          <rect x="17.5" y="12.5" width="4" height="6" rx="1.5" />
          <path d="M20 18.5v1a2.5 2.5 0 0 1-2.5 2.5H13" />
        </svg>
      );
    case 'left':
      return (
        <svg {...base} strokeWidth={2}>
          <path d="m15 18-6-6 6-6" />
        </svg>
      );
    case 'right':
      return (
        <svg {...base} strokeWidth={2}>
          <path d="m9 6 6 6-6 6" />
        </svg>
      );
    case 'expand':
      return (
        <svg {...base} strokeWidth={2}>
          <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" />
        </svg>
      );
    case 'info':
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8h.01" />
        </svg>
      );
    case 'close':
      return (
        <svg {...base} strokeWidth={2}>
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      );
  }
}

interface SpecRow {
  label: string;
  value: string;
  icon: IconName;
}

function prettyKey(key: string) {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function specValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function baseSpecRows(vehicle: PublicVehicle): SpecRow[] {
  return [
    { label: 'Fuel type', value: vehicle.fuelType, icon: 'fuel' },
    { label: 'Transmission', value: vehicle.transmission, icon: 'gear' },
    { label: 'Body type', value: vehicle.bodyType, icon: 'body' },
    ...(vehicle.drivetrain ? [{ label: 'Drivetrain', value: vehicle.drivetrain, icon: 'gear' as IconName }] : []),
  ];
}

function detailSpecRows(vehicle: PublicVehicle): SpecRow[] {
  return Object.entries(vehicle.specifications ?? {}).map(([key, value]) => ({
    label: prettyKey(key),
    value: specValue(value),
    icon: 'check',
  }));
}

function EmptyPanel({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-primary-border bg-white px-6 py-14 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary-surface text-primary-accent">
        <Icon name="shield" className="h-6 w-6" />
      </span>
      <h2 className="mt-4 text-xl font-bold">{title}</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-primary-muted">{text}</p>
    </div>
  );
}

const TRUST_ITEMS: Array<{ icon: IconName; title: string; text: string }> = [
  { icon: 'shield', title: 'Authorized Dealer', text: 'Genuine cars with warranty' },
  { icon: 'rupee', title: 'Best Price', text: 'Transparent & fair pricing' },
  { icon: 'steering', title: 'Test Drive', text: 'Experience before you buy' },
  { icon: 'headset', title: 'Expert Support', text: 'Get help from our car experts' },
];

export default function PublicConfiguratorContent({ slugOverride }: { slugOverride?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const slug = slugOverride || searchParams.get('vehicle');
  const configToken = searchParams.get('config');
  const { isFavorite, toggleFavorite } = useFavorites();
  const photoDialog = useRef<HTMLDialogElement>(null);
  const similarRef = useRef<HTMLDivElement>(null);

  const [galleryPhoto, setGalleryPhoto] = useState<GalleryPhoto | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('Overview');

  const [vehicle, setVehicle] = useState<PublicVehicle | null>(null);
  const [listing, setListing] = useState<ListingVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedColour, setSelectedColour] = useState<PublicColour | null>(null);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [savedToken, setSavedToken] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) {
      setError('No vehicle specified');
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    setGalleryPhoto(null);
    setSavedToken(null);
    setActiveTab('Overview');
    api
      .get<PublicVehicle>(`/configurator/vehicles/${slug}`)
      .then((data) => {
        if (!active) return;
        setVehicle(data);
        setSelectedColour(data.colours[0] ?? null);
        setSelectedVariant(data.variant ?? '');
        if (configToken) {
          api
            .get(`/configurator/configurations/${configToken}`)
            .then((cfg: any) => {
              if (!active) return;
              if (cfg.selectedColour) {
                const colour = data.colours.find((item) => item.name === cfg.selectedColour);
                if (colour) setSelectedColour(colour);
              }
              if (cfg.selectedVariant) setSelectedVariant(cfg.selectedVariant);
            })
            .catch(() => {});
        }
      })
      .catch((cause: any) => {
        if (active) setError(cause.message || 'Failed to load vehicle');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, configToken]);

  useEffect(() => {
    let active = true;
    api
      .get<ListingVehicle[]>('/configurator/vehicles')
      .then((items) => {
        if (active) setListing(Array.isArray(items) ? items : []);
      })
      .catch(() => {
        if (active) setListing([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const title = vehicle ? `${vehicle.make} ${vehicle.model}` : '';
  const currentListing = useMemo(
    () => (vehicle ? listing.find((item) => item.slug === vehicle.slug) ?? null : null),
    [vehicle, listing],
  );

  const baseSpecs = useMemo(
    () => (vehicle ? baseSpecRows(vehicle) : []),
    [vehicle],
  );
  const detailedSpecs = useMemo(() => (vehicle ? detailSpecRows(vehicle) : []), [vehicle]);
  const keySpecs = useMemo(() => {
    const seen = new Set<string>();
    return [...baseSpecs, ...detailedSpecs]
      .filter((row) => {
        const key = row.label.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 7);
  }, [baseSpecs, detailedSpecs]);
  const stripSpecs = useMemo(
    () => baseSpecs.filter((row) => ['Fuel type', 'Transmission', 'Body type'].includes(row.label)),
    [baseSpecs],
  );

  const photos = useMemo(() => {
    if (!vehicle) return [];
    const name = `${vehicle.make} ${vehicle.model}`;
    const orderedColours = selectedColour
      ? [selectedColour, ...vehicle.colours.filter((colour) => colour.id !== selectedColour.id)]
      : vehicle.colours;
    const items: GalleryPhoto[] = [
      ...orderedColours
        .filter((colour) => colour.imageUrl)
        .map((colour) => ({ url: assetUrl(colour.imageUrl)!, alt: colour.name, colourId: colour.id })),
      ...(vehicle.images ?? []).map((item) => ({ url: assetUrl(item.url)!, alt: item.alt || name })),
      ...vehicle.aiPreviews.map((item) => ({ url: assetUrl(item.assetUrl)!, alt: `AI illustration: ${item.label}` })),
    ];
    return items.filter((item, index) => !!item.url && items.findIndex((other) => other.url === item.url) === index);
  }, [vehicle, selectedColour]);

  const similar = useMemo(() => {
    if (!vehicle || !listing.length) return [];
    const withImages = listing.filter((item) => item.slug !== vehicle.slug && item.imageUrl);
    const others = withImages.length >= 4 ? withImages : listing.filter((item) => item.slug !== vehicle.slug);
    const related = others.filter((item) => item.make === vehicle.make || item.bodyStyle === vehicle.bodyType);
    const rest = others.filter((item) => !related.includes(item));
    return [...related, ...rest].slice(0, 8);
  }, [vehicle, listing]);

  const emi = useMemo(
    () => (vehicle?.price ? calculateEmi(vehicle.price.amount, 9, 60) : null),
    [vehicle],
  );

  if (loading) {
    return (
      <div role="status" className="flex min-h-screen items-center justify-center text-primary-muted">
        Loading vehicle…
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-shell container-main">
        <div className="surface p-10">
          <h1 className="text-2xl font-bold">This vehicle is unavailable</h1>
          <p role="alert" className="mt-3 text-primary-muted">{error}</p>
          <Link href="/vehicles" className="btn-primary mt-6">Explore available cars</Link>
        </div>
      </div>
    );
  }

  if (!vehicle) {
    return <div className="flex min-h-screen items-center justify-center text-primary-muted">Vehicle not found.</div>;
  }

  const features = vehicle.features ?? [];
  const photo = galleryPhoto ?? photos[0];
  const currency = vehicle.price?.currency ?? 'INR';
  const badge =
    currentListing?.condition === 'new'
      ? 'New Arrival'
      : currentListing?.condition === 'certified'
        ? 'Certified'
        : currentListing?.featured
          ? 'Featured'
          : null;
  const shareUrl = savedToken
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/configurator?vehicle=${encodeURIComponent(vehicle.slug)}&config=${savedToken}`
    : null;

  const step = (direction: number) => {
    if (!photos.length) return;
    const current = photos.findIndex((item) => item.url === photo?.url);
    setGalleryPhoto(photos[(current + direction + photos.length) % photos.length]);
  };

  const handleSave = async () => {
    if (!selectedColour) return;
    setSaving(true);
    setSaveError('');
    try {
      const result = await api.post('/configurator/configurations', {
        vehicleSlug: vehicle.slug,
        selectedVariant,
        selectedColour: selectedColour.name,
      });
      setSavedToken(result.shareToken);
    } catch (cause: any) {
      setSaveError(cause.message);
    } finally {
      setSaving(false);
    }
  };

  const scrollSimilar = (direction: number) => {
    similarRef.current?.scrollBy({ left: direction * 300, behavior: 'smooth' });
  };

  const fallbackImage = (event: SyntheticEvent<HTMLImageElement>) => {
    event.currentTarget.src = '/images/placeholder-car.svg';
  };

  return (
    <div className="min-h-screen bg-primary-bg pb-14">
      <section className="detail-hero relative isolate overflow-hidden text-white">
        <img
          src="/images/home/hero.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[70%_center] opacity-60"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-primary-dark via-primary-dark/95 to-primary-dark/20"
        />
        <div className="container-main relative pb-28 pt-[calc(var(--header-height)+1rem)] md:pb-32 md:pt-[calc(var(--header-height)+1.5rem)]">
          <nav aria-label="Breadcrumb" className="text-xs text-white/60">
            <Link href="/" className="hover:text-lime">Home</Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <Link href="/vehicles" className="hover:text-lime">Cars</Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <Link href={`/vehicles?make=${encodeURIComponent(vehicle.make)}`} className="hover:text-lime">{vehicle.make}</Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <span className="text-white/90">{vehicle.model}</span>
          </nav>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">{title}</h1>
            {badge && (
              <span className="rounded-full bg-lime px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-primary-dark">
                {badge}
              </span>
            )}
          </div>
          <p className="mt-3 text-sm text-white/75 sm:text-base">
            {[vehicle.variant, vehicle.bodyType, vehicle.fuelType, vehicle.transmission].filter(Boolean).join(' · ')}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/70">
            <span className="inline-flex items-center gap-1.5 text-lime">
              <Icon name="shield" className="h-4 w-4" /> Verified inventory
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="tag" className="h-4 w-4" />
              {vehicle.price?.verified ? 'Price verified' : 'Indicative price'}
            </span>
            {vehicle.locations?.[0] && (
              <span className="inline-flex items-center gap-1.5">
                <Icon name="body" className="h-4 w-4" /> Available at {vehicle.locations[0].name}
              </span>
            )}
          </div>
        </div>
      </section>

      <div className="container-main relative z-10 -mt-24 md:-mt-28">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(340px,1fr)] lg:items-start">
          {/* Gallery + spec strip */}
          <div className="min-w-0 rounded-2xl border border-primary-border bg-white p-3 shadow-sm sm:p-4">
            <div className="relative overflow-hidden rounded-xl bg-primary-surface">
              <div className="relative aspect-[4/3] sm:aspect-[16/10]">
                {photo ? (
                  <img
                    key={photo.url}
                    src={photo.url}
                    alt={`${title} · ${photo.alt}`}
                    onError={fallbackImage}
                    className="gallery-image h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center px-6 text-center text-sm text-primary-muted">
                    Photos are not available for this vehicle yet.
                  </div>
                )}

                {photo && (
                  <button
                    type="button"
                    aria-label="Expand vehicle photo"
                    onClick={() => photoDialog.current?.showModal()}
                    className="absolute right-3 top-3 z-10 grid h-10 w-10 min-h-0 place-items-center rounded-full bg-white/95 text-primary-text shadow transition-colors hover:text-primary-accent"
                  >
                    <Icon name="expand" className="h-4 w-4" />
                  </button>
                )}

                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous photo"
                      onClick={() => step(-1)}
                      className="absolute left-3 top-1/2 z-10 grid h-10 w-10 min-h-0 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-primary-text shadow transition-colors hover:text-primary-accent"
                    >
                      <Icon name="left" className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next photo"
                      onClick={() => step(1)}
                      className="absolute right-3 top-1/2 z-10 grid h-10 w-10 min-h-0 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-primary-text shadow transition-colors hover:text-primary-accent"
                    >
                      <Icon name="right" className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="mt-3 flex max-w-full gap-2 overflow-x-auto pb-1">
              {photos.map((item, index) => (
                <button
                  key={item.url}
                  type="button"
                  aria-label={`View photo ${index + 1}: ${item.alt}`}
                  aria-pressed={photo?.url === item.url}
                  onClick={() => {
                    if (item.colourId) {
                      const colour = vehicle.colours.find((entry) => entry.id === item.colourId);
                      if (colour) {
                        setSelectedColour(colour);
                        setSavedToken(null);
                        setSaveError('');
                      }
                    }
                    setGalleryPhoto(item);
                  }}
                  className={`relative aspect-[16/10] w-[88px] min-h-0 shrink-0 overflow-hidden rounded-lg border-2 bg-white p-0 transition-colors ${
                    photo?.url === item.url ? 'border-primary-accent' : 'border-primary-border hover:border-moss'
                  }`}
                >
                  <img src={item.url} alt={item.alt} onError={fallbackImage} className="h-full w-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-primary-muted">
              Photo preview · illustrated trim and screen colours may differ.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-xl border border-primary-border/80 px-4 py-3.5">
              {stripSpecs.map((item) => (
                <div key={item.label} className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-surface text-primary-accent">
                    <Icon name={item.icon} className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-primary-text">{item.value || '—'}</p>
                    <p className="text-[10px] uppercase tracking-wide text-primary-muted">{item.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Price + actions */}
          <aside className="min-w-0 rounded-2xl border border-primary-border bg-white p-5 shadow-sm sm:p-6">
            <p className="text-sm font-medium text-primary-muted">Ex-Showroom Price</p>
            <div className="mt-1 flex items-center gap-2">
              <strong className="font-heading text-3xl font-extrabold tracking-tight text-primary-text sm:text-4xl">
                {vehicle.price ? formatPrice(vehicle.price.amount, currency) : 'Price on request'}
              </strong>
              {vehicle.price && (
                <span
                  title={vehicle.price.label}
                  aria-label={vehicle.price.label}
                  className="grid h-5 w-5 place-items-center rounded-full border border-primary-border text-primary-muted"
                >
                  <Icon name="info" className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-primary-muted">
              {vehicle.price?.label || 'Confirm price with dealer'}
            </p>

            {emi && vehicle.price && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-primary-surface px-4 py-3">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-primary-text">
                  <Icon name="emi" className="h-5 w-5 text-primary-accent" /> EMI starts at
                </span>
                <span className="text-right">
                  <strong className="block text-xl font-extrabold text-primary-accent">
                    {formatPrice(Math.round(emi.monthly), currency)}
                  </strong>
                  <span className="text-[10px] font-medium uppercase tracking-wide text-primary-muted">/ month</span>
                </span>
              </div>
            )}
            {emi && (
              <p className="mt-1.5 text-[10px] text-primary-muted">Indicative EMI at 9% p.a. over 60 months.</p>
            )}

            <div className="mt-5">
              <p className="text-sm font-bold text-primary-text">Choose Variant</p>
              {vehicle.variants.length > 1 ? (
                <select
                  aria-label="Choose variant"
                  value={selectedVariant}
                  onChange={(event) => {
                    const next = vehicle.variants.find((item) => item.variant === event.target.value);
                    if (next) router.push(`/configurator?vehicle=${encodeURIComponent(next.slug)}`);
                  }}
                  className="input-field mt-2"
                >
                  {!vehicle.variants.some((item) => item.variant === selectedVariant) && (
                    <option value={selectedVariant}>{selectedVariant || vehicle.variant || 'Standard'}</option>
                  )}
                  {vehicle.variants.map((item) => (
                    <option key={item.slug} value={item.variant ?? ''}>
                      {[item.variant || vehicle.model, item.fuelType && `(${item.fuelType})`].filter(Boolean).join(' ')}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="mt-2 rounded-xl border border-primary-border bg-primary-sand px-4 py-3 text-sm font-medium text-primary-text">
                  {vehicle.variant || vehicle.model}
                </p>
              )}
            </div>

            {!!vehicle.colours.length && (
              <div className="mt-5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-sm font-bold text-primary-text">Exterior Colour</p>
                  {selectedColour && (
                    <p className="truncate text-xs text-primary-muted">
                      {selectedColour.name} ({selectedColour.finish})
                    </p>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {vehicle.colours.map((colour) => {
                    const active = selectedColour?.id === colour.id;
                    return (
                      <button
                        key={colour.id}
                        type="button"
                        aria-pressed={active}
                        aria-label={`Select ${colour.name}`}
                        title={colour.name}
                        onClick={() => {
                          setSelectedColour(colour);
                          setGalleryPhoto(null);
                          setSavedToken(null);
                          setSaveError('');
                        }}
                        className={`relative grid h-11 w-11 min-h-0 place-items-center rounded-full border-2 bg-white transition-colors ${
                          active ? 'border-primary-accent' : 'border-transparent hover:border-primary-border'
                        }`}
                      >
                        <span
                          className="h-8 w-8 rounded-full border border-black/10 shadow-inner"
                          style={{ background: `linear-gradient(145deg, rgba(255,255,255,.55), transparent 55%, rgba(0,0,0,.4)), ${colour.hex}` }}
                        />
                        {active && (
                          <span className="absolute -right-0.5 -top-0.5 grid h-4 w-4 place-items-center rounded-full bg-primary-accent text-white">
                            <Icon name="check" className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-6 space-y-2.5">
              <QuotationRequest
                vehicleSlug={vehicle.slug}
                vehicleTitle={title}
                colourId={selectedColour?.id}
                className="btn-lime w-full text-sm"
                label="Request Quotation →"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <Link href={`/enquire?vehicle=${encodeURIComponent(vehicle.slug)}`} className="btn-secondary w-full px-3 text-xs sm:text-sm">
                  <Icon name="phone" className="h-4 w-4" /> Contact Dealer
                </Link>
                <button
                  type="button"
                  aria-pressed={isFavorite(vehicle.id)}
                  onClick={() => toggleFavorite(vehicle.id)}
                  className="btn-secondary w-full px-3 text-xs sm:text-sm"
                >
                  <Icon name="heart" fill={isFavorite(vehicle.id)} className="h-4 w-4" />
                  {isFavorite(vehicle.id) ? 'Saved' : 'Save Car'}
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || !selectedColour}
                className="min-h-0 font-semibold text-primary-accent hover:underline disabled:opacity-50"
              >
                {saving ? 'Saving configuration…' : 'Save configuration'}
              </button>
              <Link href={`/compare?vehicle=${encodeURIComponent(vehicle.slug)}`} className="font-semibold text-primary-muted transition-colors hover:text-primary-accent">
                Compare this car ↔
              </Link>
            </div>
            {saveError && <p role="alert" className="mt-3 text-sm text-red-700">{saveError}</p>}
            {shareUrl && (
              <div className="mt-3 rounded-xl border border-primary-border bg-primary-sand p-3">
                <p role="status" className="text-xs font-semibold text-primary-accent">Configuration saved</p>
                <label className="mt-2 block text-[10px] uppercase tracking-wide text-primary-muted">
                  Share link
                  <input
                    readOnly
                    value={shareUrl}
                    onClick={(event) => event.currentTarget.select()}
                    className="mt-1 w-full rounded-lg border border-primary-border bg-white p-2 text-xs text-primary-text"
                  />
                </label>
              </div>
            )}
          </aside>
        </div>

        {/* Tabs */}
        <div className="mt-9 flex gap-1 overflow-x-auto border-b border-primary-border pb-3" role="tablist" aria-label="Vehicle information">
          {TABS.map((tab) => {
            const selected = activeTab === tab;
            return (
              <button
                key={tab}
                id={tabId(tab)}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="vehicle-information"
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab)}
                onKeyDown={(event) => {
                  let next = TABS.indexOf(tab);
                  if (event.key === 'ArrowRight') next = (next + 1) % TABS.length;
                  else if (event.key === 'ArrowLeft') next = (next - 1 + TABS.length) % TABS.length;
                  else if (event.key === 'Home') next = 0;
                  else if (event.key === 'End') next = TABS.length - 1;
                  else return;
                  event.preventDefault();
                  setActiveTab(TABS[next]);
                  document.getElementById(tabId(TABS[next]))?.focus();
                }}
                className={`min-h-0 shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${
                  selected
                    ? 'bg-primary-dark text-white shadow-sm'
                    : 'text-primary-muted hover:bg-primary-surface hover:text-primary-text'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div id="vehicle-information" role="tabpanel" tabIndex={0} aria-labelledby={tabId(activeTab)} className="pt-7">
          {activeTab === 'Overview' && (
            <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)_minmax(0,0.85fr)]">
              <div>
                <h2 className="text-2xl font-bold text-primary-text">About the {vehicle.make} {vehicle.model}</h2>
                <p className="mt-3 text-sm leading-7 text-primary-muted">
                  {vehicle.description ||
                    `This ${vehicle.bodyType.toLowerCase()} is listed by PrimeDrive4U in the ${vehicle.market || 'India'} market. Speak to our team for availability, variant details and a personalised quotation.`}
                </p>
                {features.length > 0 ? (
                  <ul className="mt-5 space-y-2.5">
                    {features.slice(0, 8).map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5 text-sm text-primary-text">
                        <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lime text-primary-dark">
                          <Icon name="check" className="h-3 w-3" />
                        </span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-5 rounded-xl border border-dashed border-primary-border bg-primary-sand p-4 text-xs leading-6 text-primary-muted">
                    Detailed feature information has not been published for this listing yet.
                  </p>
                )}
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link href={`/enquire?vehicle=${encodeURIComponent(vehicle.slug)}`} className="text-sm font-semibold text-primary-muted hover:text-primary-accent">
                    Ask a question
                  </Link>
                </div>
              </div>

              <div className="flex min-h-[220px] items-center justify-center rounded-2xl bg-primary-surface p-5">
                {photo ? (
                  <img
                    key={photo.url}
                    src={photo.url}
                    alt={`${title} · ${photo.alt}`}
                    onError={fallbackImage}
                    className="max-h-[240px] w-full object-contain"
                  />
                ) : (
                  <p className="text-sm text-primary-muted">Photo coming soon</p>
                )}
              </div>

              <div className="rounded-2xl border border-primary-border bg-white p-4">
                <h3 className="text-lg font-bold text-primary-text">Key Specifications</h3>
                <dl className="mt-2 divide-y divide-primary-border/70">
                  {keySpecs.map((row) => (
                    <div key={row.label} className="flex items-center gap-2.5 py-2.5">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary-surface text-primary-accent">
                        <Icon name={row.icon} className="h-3.5 w-3.5" />
                      </span>
                      <dt className="text-xs text-primary-muted">{row.label}</dt>
                      <dd className="ml-auto text-right text-xs font-bold text-primary-text">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          )}

          {activeTab === 'Specifications' && (
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-primary-border bg-white p-5">
                <h2 className="text-xl font-bold text-primary-text">General</h2>
                <dl className="mt-3 divide-y divide-primary-border/70">
                  {baseSpecs.map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-4 py-3 text-sm">
                      <dt className="text-primary-muted">{row.label}</dt>
                      <dd className="text-right font-semibold text-primary-text">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="rounded-2xl border border-primary-border bg-white p-5">
                <h2 className="text-xl font-bold text-primary-text">Manufacturer specifications</h2>
                {detailedSpecs.length > 0 ? (
                  <dl className="mt-3 divide-y divide-primary-border/70">
                    {detailedSpecs.map((row) => (
                      <div key={row.label} className="flex items-center justify-between gap-4 py-3 text-sm">
                        <dt className="text-primary-muted">{row.label}</dt>
                        <dd className="text-right font-semibold text-primary-text">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <div className="mt-3 rounded-xl bg-primary-sand p-4 text-sm leading-6 text-primary-muted">
                    Additional manufacturer specifications have not been published for this listing. Contact our team for the full specification sheet.
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'Features' && (
            features.length > 0 ? (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 rounded-xl border border-primary-border bg-white p-4 text-sm text-primary-text">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lime text-primary-dark">
                      <Icon name="check" className="h-3 w-3" />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyPanel
                title="Feature details coming soon"
                text="The manufacturer feature list has not been published for this listing yet. Our team can share the full equipment list when you enquire."
              />
            )
          )}

          {activeTab === 'Variants & Prices' && (
            <div className="space-y-3">
              {vehicle.variants.length > 0 ? (
                vehicle.variants.map((variant) => (
                  <div key={variant.slug} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary-border bg-white p-4 sm:p-5">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-bold text-primary-text">
                        {variant.variant || vehicle.model}
                        {variant.variant === vehicle.variant && (
                          <span className="rounded-full bg-lime px-2 py-0.5 text-[10px] uppercase tracking-wide text-primary-dark">Current</span>
                        )}
                      </p>
                      <p className="mt-1 text-xs text-primary-muted">
                        {[variant.fuelType, variant.transmission].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="font-bold text-primary-text">{formatPrice(variant.price, variant.currency)}</p>
                        <p className="text-[10px] text-primary-muted">{variant.priceVerified ? 'Verified price' : 'Indicative price'}</p>
                      </div>
                      <Link
                        href={`/configurator?vehicle=${encodeURIComponent(variant.slug)}`}
                        className="rounded-xl border border-primary-border px-4 py-2 text-sm font-semibold text-primary-accent transition-colors hover:border-moss"
                      >
                        View →
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyPanel
                  title="Single variant listed"
                  text={`This ${title} is currently published as a single variant. Contact our team to check whether other trims or colour combinations are available.`}
                />
              )}
            </div>
          )}

          {activeTab === 'Gallery' && (
            photos.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((item) => (
                  <button
                    key={item.url}
                    type="button"
                    onClick={() => { setGalleryPhoto(item); photoDialog.current?.showModal(); }}
                    className="group min-h-0 overflow-hidden rounded-xl border border-primary-border bg-white p-2 text-left transition-colors hover:border-moss"
                  >
                    <img
                      src={item.url}
                      alt={item.alt}
                      onError={fallbackImage}
                      loading="lazy"
                      className="h-32 w-full rounded-lg object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="mt-2 block truncate text-xs text-primary-muted">{item.alt}</span>
                  </button>
                ))}
              </div>
            ) : (
              <EmptyPanel
                title="No photos yet"
                text="Photos for this listing have not been published yet. Please contact our team for the latest vehicle images."
              />
            )
          )}

          {activeTab === 'Reviews' && (
            <EmptyPanel
              title="No reviews yet"
              text="Customer reviews are not available for this listing yet. Every PrimeDrive4U listing is checked by our team before it is published."
            />
          )}
        </div>

        {/* Similar cars */}
        {similar.length > 0 && (
          <section className="mt-12">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-2xl font-bold text-primary-text">Similar Cars</h2>
              <Link href="/vehicles" className="text-sm font-semibold text-primary-accent hover:underline">View All Cars →</Link>
            </div>
            <div className="relative mt-4">
              {similar.length > 3 && (
                <button
                  type="button"
                  aria-label="Scroll similar cars left"
                  onClick={() => scrollSimilar(-1)}
                  className="absolute -left-4 top-1/2 z-10 hidden h-10 w-10 min-h-0 -translate-y-1/2 place-items-center rounded-full border border-primary-border bg-white text-primary-text shadow sm:grid"
                >
                  <Icon name="left" className="h-5 w-5" />
                </button>
              )}
              <div ref={similarRef} className="flex snap-x gap-3 overflow-x-auto pb-2">
                {similar.map((item) => {
                  const saved = isFavorite(item.id);
                  return (
                    <article
                      key={item.id}
                      className="relative w-[230px] shrink-0 snap-start rounded-xl border border-primary-border bg-white p-3 sm:w-[250px]"
                    >
                      <button
                        type="button"
                        aria-label={saved ? `Remove ${item.make} ${item.model} from saved` : `Save ${item.make} ${item.model}`}
                        aria-pressed={saved}
                        onClick={() => toggleFavorite(item.id)}
                        className={`absolute right-4 top-4 z-10 grid h-8 w-8 min-h-0 place-items-center rounded-full shadow-sm transition-colors ${
                          saved ? 'bg-primary-dark text-lime' : 'bg-white/95 text-primary-text hover:text-primary-accent'
                        }`}
                      >
                        <Icon name="heart" fill={saved} className="h-3.5 w-3.5" />
                      </button>
                      <Link href={`/configurator?vehicle=${encodeURIComponent(item.slug)}`} className="group block">
                        <div className="overflow-hidden rounded-lg bg-primary-surface">
                          <img
                            src={assetUrl(item.imageUrl) || '/images/placeholder-car.svg'}
                            alt={`${item.make} ${item.model}`}
                            onError={fallbackImage}
                            loading="lazy"
                            className="h-28 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <p className="mt-2 truncate text-sm font-bold text-primary-text group-hover:text-primary-accent">
                          {item.make} {item.model}
                        </p>
                        <p className="truncate text-[11px] text-primary-muted">{item.variant || item.bodyStyle}</p>
                        <p className="mt-1 text-sm font-bold text-primary-text">
                          {formatPrice(item.price, item.currency)}{' '}
                          <span className="text-[10px] font-normal text-primary-muted">onwards</span>
                        </p>
                      </Link>
                    </article>
                  );
                })}
              </div>
              {similar.length > 3 && (
                <button
                  type="button"
                  aria-label="Scroll similar cars right"
                  onClick={() => scrollSimilar(1)}
                  className="absolute -right-4 top-1/2 z-10 hidden h-10 w-10 min-h-0 -translate-y-1/2 place-items-center rounded-full border border-primary-border bg-white text-primary-text shadow sm:grid"
                >
                  <Icon name="right" className="h-5 w-5" />
                </button>
              )}
            </div>
          </section>
        )}

        {/* Trust bar */}
        <section className="relative mt-10 overflow-hidden rounded-2xl bg-primary-dark text-white">
          <img
            src="/images/home/hero.webp"
            alt=""
            aria-hidden="true"
            className="absolute inset-y-0 right-0 h-full w-2/3 object-cover opacity-30"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-primary-dark via-primary-dark/95 to-primary-dark/50" />
          <div className="relative grid gap-6 px-6 py-7 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-white/15">
            {TRUST_ITEMS.map((item) => (
              <div key={item.title} className="flex items-start gap-3 lg:px-6 lg:first:pl-0 lg:last:pr-0">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/25 text-white">
                  <Icon name={item.icon} className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-5 text-white/60">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <dialog
        ref={photoDialog}
        aria-label="Vehicle photo"
        className="photo-dialog m-auto max-h-[90vh] w-[min(95vw,1100px)] rounded-2xl p-4 backdrop:bg-primary-text/80"
      >
        <div className="mb-3 flex items-center justify-between gap-4">
          <p className="text-sm font-semibold text-primary-text">{title} · {photo?.alt}</p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => photoDialog.current?.close()}
            aria-label="Close photo"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
        {photo && <img src={photo.url} alt={photo.alt} className="max-h-[72vh] w-full object-contain" />}
      </dialog>
    </div>
  );
}
