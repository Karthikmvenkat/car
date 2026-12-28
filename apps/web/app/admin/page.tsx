'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { canManageConfigurator, canManageSales } from '@/lib/admin-auth';
import { api } from '@/lib/api-client';
import { brandLogoSrc } from '@/lib/brand-logos';
import { cn, displayLabel, formatPrice } from '@/lib/utils';

type AdminVehicle = {
  id: string;
  slug: string;
  make: string;
  model: string;
  variant?: string | null;
  year: number;
  fuelType?: string | null;
  price: number;
  currency?: string | null;
  publicationStatus: 'PUBLISHED' | 'UNPUBLISHED';
  assetStatus: string;
  thumbnailUrl?: string | null;
  brandSlug?: string | null;
  brandLogoUrl?: string | null;
  createdAt: string;
  updatedAt: string;
};

type AdminUser = { id: string; role: string; createdAt: string };
type EnquiryRow = { id: string; status?: string; createdAt: string };
type QuotationPage = { total: number; items: Array<{ id: string; status?: string; createdAt: string }> };

type SeriesPoint = { label: string; count: number };

const FUEL_COLORS = ['#14532D', '#1F6B3A', '#4CAF50', '#C8FF19', '#DCEBD5'];

const nf = new Intl.NumberFormat('en-IN');

function monthSeries(dates: Array<string | Date>, months: number): SeriesPoint[] {
  const now = new Date();
  const buckets: Array<SeriesPoint & { key: string }> = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      label: date.toLocaleString('en-US', { month: 'short' }),
      key: `${date.getFullYear()}-${date.getMonth()}`,
      count: 0,
    });
  }
  const index = new Map(buckets.map((bucket) => [bucket.key, bucket]));
  for (const value of dates) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) continue;
    const bucket = index.get(`${date.getFullYear()}-${date.getMonth()}`);
    if (bucket) bucket.count += 1;
  }
  return buckets.map(({ label, count }) => ({ label, count }));
}

function niceMax(value: number) {
  if (value <= 4) return 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)));
  const normalised = value / magnitude;
  const step = normalised <= 1 ? 1 : normalised <= 2 ? 2 : normalised <= 5 ? 5 : 10;
  return step * magnitude;
}

function sparkPoints(values: number[], width = 96, height = 34) {
  const max = Math.max(...values, 1);
  const step = values.length > 1 ? width / (values.length - 1) : width;
  return values
    .map((value, index) => {
      const x = index * step;
      const y = height - 2 - (value / max) * (height - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

function trendFor(series: SeriesPoint[]) {
  const current = series[series.length - 1]?.count ?? 0;
  const previous = series[series.length - 2]?.count ?? 0;
  if (!current && !previous) return { text: 'No activity yet', direction: 0 };
  if (!previous) return { text: `+${current} this month`, direction: 1 };
  const change = Math.round(((current - previous) / previous) * 100);
  return {
    text: `${change > 0 ? '+' : ''}${change}% vs last month`,
    direction: Math.sign(change),
  };
}

function statusOf(vehicle: AdminVehicle) {
  if (vehicle.publicationStatus === 'PUBLISHED')
    return { label: 'Published', className: 'bg-[#E5F6D8] text-[#1F6B3A]' };
  if (vehicle.assetStatus === 'DRAFT' || vehicle.assetStatus === 'READY_FOR_REVIEW')
    return { label: 'Pending', className: 'bg-amber-50 text-amber-700' };
  return { label: 'Draft', className: 'bg-[#F1F4EF] text-primary-muted' };
}

function StatIcon({ name, className = 'h-5 w-5' }: { name: 'cars' | 'users' | 'quote' | 'mail'; className?: string }) {
  const common = {
    className,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  if (name === 'users')
    return (
      <svg {...common}>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
      </svg>
    );
  if (name === 'quote')
    return (
      <svg {...common}>
        <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z" />
        <path d="M14 3v6h6M8 13h8M8 17h5" />
      </svg>
    );
  if (name === 'mail')
    return (
      <svg {...common}>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3.5 7 7.6 5a1.6 1.6 0 0 0 1.8 0l7.6-5" />
      </svg>
    );
  return (
    <svg {...common}>
      <path d="M5 17h14M4.5 17a2 2 0 0 1-1.6-3.2l1.4-2.9 1.8-4.1A2 2 0 0 1 7.9 5.6h8.2a2 2 0 0 1 1.8 1.2l1.8 4.1 1.4 2.9A2 2 0 0 1 19.5 17" />
      <path d="M4.5 17v1.5a.5.5 0 0 0 .5.5h2a.5.5 0 0 0 .5-.5V17m9.5 0v1.5a.5.5 0 0 0 .5.5h2a.5.5 0 0 0 .5-.5V17M4.9 12h14.2" />
    </svg>
  );
}

function ActionIcon({ name }: { name: 'eye' | 'pencil' | 'arrow' | 'plus' | 'tag' | 'layers' | 'external' | 'mail' }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className: 'h-4 w-4',
  };
  switch (name) {
    case 'eye':
      return (
        <svg {...common}>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'pencil':
      return (
        <svg {...common}>
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      );
    case 'arrow':
      return (
        <svg {...common}>
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case 'tag':
      return (
        <svg {...common}>
          <path d="M7 7h.01M7 3h5a2 2 0 0 1 1.4.6l7 7a2 2 0 0 1 0 2.8l-7 7a2 2 0 0 1-2.8 0l-7-7A2 2 0 0 1 3 12V7a4 4 0 0 1 4-4Z" />
        </svg>
      );
    case 'layers':
      return (
        <svg {...common}>
          <path d="m12 3 9 5-9 5-9-5 9-5Z" />
          <path d="m3 13 9 5 9-5M3 17.5l9 5 9-5" />
        </svg>
      );
    case 'external':
      return (
        <svg {...common}>
          <path d="M14 3h7v7M21 3l-9 9M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" />
        </svg>
      );
    case 'mail':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3.5 7 7.6 5a1.6 1.6 0 0 0 1.8 0l7.6-5" />
        </svg>
      );
  }
}

export default function AdminDashboardPage() {
  const { token, user } = useAuth();
  const inventory = canManageConfigurator(user?.role);
  const sales = canManageSales(user?.role);
  const manager = ['SUPER_ADMIN', 'ADMIN'].includes(user?.role ?? '');

  const [vehicles, setVehicles] = useState<AdminVehicle[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);
  const [quotations, setQuotations] = useState<QuotationPage>({ total: 0, items: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [range, setRange] = useState(8);

  useEffect(() => {
    if (!token || !user) return;
    let active = true;
    setLoading(true);
    setError('');
    Promise.allSettled([
      inventory
        ? api.get<AdminVehicle[]>('/admin/configurator/vehicles', token)
        : Promise.resolve([] as AdminVehicle[]),
      manager ? api.get<AdminUser[]>('/users', token) : Promise.resolve([] as AdminUser[]),
      sales ? api.get<EnquiryRow[]>('/enquiries', token) : Promise.resolve([] as EnquiryRow[]),
      sales
        ? api.get<QuotationPage>('/quotations?limit=50', token)
        : Promise.resolve({ total: 0, items: [] } as QuotationPage),
    ]).then(([vehicleResult, userResult, enquiryResult, quotationResult]) => {
      if (!active) return;
      const failures: string[] = [];
      if (vehicleResult.status === 'fulfilled') setVehicles(vehicleResult.value);
      else failures.push('inventory');
      if (userResult.status === 'fulfilled') setUsers(userResult.value);
      else failures.push('users');
      if (enquiryResult.status === 'fulfilled') setEnquiries(enquiryResult.value);
      else failures.push('enquiries');
      if (quotationResult.status === 'fulfilled') setQuotations(quotationResult.value);
      else failures.push('quotations');
      if (failures.length) setError(`Could not load ${failures.join(', ')}. The rest of the dashboard is up to date.`);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [token, user?.role, inventory, manager, sales]);

  const vehicleSeries = useMemo(() => monthSeries(vehicles.map((v) => v.createdAt), range), [vehicles, range]);
  const userSeries = useMemo(() => monthSeries(users.map((u) => u.createdAt), 6), [users]);
  const enquirySeries = useMemo(() => monthSeries(enquiries.map((e) => e.createdAt), 6), [enquiries]);
  const quotationSeries = useMemo(() => monthSeries(quotations.items.map((q) => q.createdAt), 6), [quotations.items]);

  const chartMax = Math.max(1, ...vehicleSeries.map((point) => point.count));
  const chartTop = niceMax(chartMax);
  const ticks = [1, 0.75, 0.5, 0.25, 0];

  const pending = vehicles.filter(
    (vehicle) => vehicle.publicationStatus !== 'PUBLISHED' && ['DRAFT', 'READY_FOR_REVIEW'].includes(vehicle.assetStatus),
  ).length;

  const fuelGroups = useMemo(() => {
    const counts = new Map<string, number>();
    for (const vehicle of vehicles) {
      const label = displayLabel(vehicle.fuelType || 'Other');
      counts.set(label, (counts.get(label) || 0) + 1);
    }
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    if (sorted.length <= 4) return sorted.map(([label, count]) => ({ label, count }));
    const top = sorted.slice(0, 4).map(([label, count]) => ({ label, count }));
    const rest = sorted.slice(4).reduce((sum, [, count]) => sum + count, 0);
    return [...top, { label: 'Other', count: rest }];
  }, [vehicles]);

  const brandGroups = useMemo(() => {
    const counts = new Map<string, { name: string; slug?: string | null; logo?: string | null; count: number }>();
    for (const vehicle of vehicles) {
      const current = counts.get(vehicle.make) || {
        name: vehicle.make,
        slug: vehicle.brandSlug,
        logo: vehicle.brandLogoUrl,
        count: 0,
      };
      current.count += 1;
      if (!current.logo) current.logo = vehicle.brandLogoUrl;
      counts.set(vehicle.make, current);
    }
    return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 5);
  }, [vehicles]);

  const recent = vehicles.slice(0, 5);

  const cards: Array<{
    label: string;
    value: number;
    series: SeriesPoint[];
    href: string;
    icon: 'cars' | 'users' | 'quote' | 'mail';
    pending?: number;
  }> = [];
  if (inventory) cards.push({ label: 'Total Cars', value: vehicles.length, series: vehicleSeries, href: '/admin/vehicles', icon: 'cars', pending });
  if (manager) cards.push({ label: 'Total Users', value: users.length, series: userSeries, href: '/admin/users', icon: 'users' });
  if (sales) {
    cards.push({ label: 'Quotation Requests', value: quotations.total, series: quotationSeries, href: '/admin/quotations', icon: 'quote' });
    cards.push({ label: 'Enquiries', value: enquiries.length, series: enquirySeries, href: '/admin/enquiries', icon: 'mail' });
  }

  const quickActions = inventory
    ? [
        { href: '/admin/vehicles/new', label: 'Add New Car', icon: 'plus' as const },
        { href: '/admin/brands', label: 'Add Brand', icon: 'tag' as const },
        { href: '/admin/price-list', label: 'Price & Variants', icon: 'layers' as const },
        { href: '/vehicles', label: 'View Storefront', icon: 'external' as const },
      ]
    : [
        { href: '/admin/enquiries', label: 'Review Enquiries', icon: 'mail' as const },
        { href: '/admin/quotations', label: 'Quotations', icon: 'layers' as const },
        { href: '/admin/customers', label: 'Customers', icon: 'tag' as const },
        { href: '/vehicles', label: 'View Storefront', icon: 'external' as const },
      ];

  return (
    <div className="space-y-6">
      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {/* Welcome banner */}
      <section className="relative overflow-hidden rounded-[26px] bg-[#0B3320] text-white">
        <img
          src="/images/home/hero.webp"
          alt=""
          aria-hidden="true"
          className="absolute inset-y-0 right-0 h-full w-full object-cover object-[70%_center] sm:w-[68%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B3320] via-[#0B3320]/92 to-[#0B3320]/25 sm:via-[#0B3320]/80 sm:to-transparent" />
        <div className="relative z-10 max-w-xl px-6 py-8 sm:px-9 sm:py-10">
          <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-lime">
            {loading ? 'Loading live workspace' : 'Your workspace at a glance'}
          </span>
          <h2 className="mt-3 font-heading text-[28px] font-bold leading-tight sm:text-[34px]">
            Welcome back, <span className="text-lime">{user?.name?.split(' ')[0] || 'Admin'}</span>
          </h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-white/70">
            Manage your cars, brands, users and website content from one place.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {inventory && (
              <Link
                href="/admin/vehicles/new"
                className="inline-flex items-center gap-2 rounded-xl bg-lime px-5 py-2.5 text-sm font-bold text-[#0B3320] transition-colors hover:bg-lime-300"
              >
                <ActionIcon name="plus" />
                Add New Car
              </Link>
            )}
            {sales && (
              <Link
                href="/admin/enquiries"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-lime hover:text-lime"
              >
                Review inquiries
                <ActionIcon name="arrow" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Live counters */}
      <div className={cn('grid gap-4 sm:grid-cols-2', cards.length >= 4 ? 'xl:grid-cols-4' : cards.length === 3 ? 'xl:grid-cols-3' : 'xl:grid-cols-2')}>
        {cards.map((card) => {
          const trend = trendFor(card.series);
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group rounded-2xl border border-[#E7EFE4] bg-white p-5 shadow-[0_1px_2px_rgba(15,45,28,0.04)] transition-all hover:-translate-y-0.5 hover:border-[#CFE5C6] hover:shadow-[0_16px_35px_-24px_rgba(15,45,28,0.5)]"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#EAF6DF] text-[#1F6B3A]">
                  <StatIcon name={card.icon} />
                </span>
                {!!card.pending && (
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700">
                    {card.pending} pending
                  </span>
                )}
              </div>
              <p className="mt-4 text-sm text-primary-muted">{card.label}</p>
              <div className="mt-1 flex items-end justify-between gap-3">
                <p className="font-heading text-[32px] font-bold leading-none text-primary-text">
                  {loading ? '—' : nf.format(card.value)}
                </p>
                <svg viewBox="0 0 96 34" className="h-8 w-24 shrink-0" aria-hidden="true">
                  <polyline
                    points={sparkPoints(card.series.map((point) => point.count))}
                    fill="none"
                    stroke="#7CCB5C"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-[#4D8A3D]">
                {trend.direction > 0 && <ArrowUp />}
                {trend.direction < 0 && <ArrowDown />}
                <span className={trend.direction < 0 ? 'text-red-500' : undefined}>{trend.text}</span>
              </p>
            </Link>
          );
        })}
      </div>

      {inventory && (
        <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr_0.9fr]">
          {/* Listings chart */}
          <section className="rounded-2xl border border-[#E7EFE4] bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-heading text-base font-bold text-primary-text">Car Listings Overview</h3>
                <p className="mt-0.5 text-xs text-primary-muted">Cars added to inventory, month by month</p>
              </div>
              <label className="text-[11px] font-medium text-primary-muted">
                <span className="sr-only">Chart range</span>
                <select
                  value={range}
                  onChange={(event) => setRange(Number(event.target.value))}
                  className="rounded-lg border border-[#E2EAE0] bg-white px-2.5 py-1.5 text-xs text-primary-text outline-none focus:border-primary-accent"
                >
                  <option value={6}>Last 6 months</option>
                  <option value={8}>Last 8 months</option>
                  <option value={12}>Last 12 months</option>
                </select>
              </label>
            </div>

            <div className="mt-6 flex gap-2">
              <div className="relative h-52 w-7 shrink-0" aria-hidden="true">
                {ticks.map((tick) => (
                  <span
                    key={tick}
                    className="absolute right-0 -translate-y-1/2 text-[10px] leading-none text-primary-muted"
                    style={{ bottom: `${tick * 100}%` }}
                  >
                    {Math.round(chartTop * tick)}
                  </span>
                ))}
              </div>
              <div className="relative h-52 flex-1">
                {ticks.map((tick) => (
                  <div key={tick} className="absolute inset-x-0 border-t border-dashed border-[#EDF3EA]" style={{ bottom: `${tick * 100}%` }} />
                ))}
                <div className="absolute inset-0 flex items-end justify-between gap-2 sm:gap-3">
                  {vehicleSeries.map((point, index) => (
                    <div key={`${point.label}-${index}`} className="group flex h-full flex-1 flex-col items-center justify-end">
                      <span className="mb-1 text-[10px] font-semibold text-primary-accent opacity-0 transition-opacity group-hover:opacity-100">
                        {point.count}
                      </span>
                      <div
                        title={`${point.count} ${point.count === 1 ? 'car' : 'cars'} added in ${point.label}`}
                        className={cn(
                          'w-full max-w-[42px] rounded-t-md transition-all',
                          point.count ? 'bg-gradient-to-t from-[#1F6B3A] to-[#B6F14B]' : 'bg-[#EDF3EA]',
                        )}
                        style={{ height: `${Math.max(point.count ? 4 : 2, (point.count / chartTop) * 100)}%` }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-2 flex gap-2">
              <span className="w-7 shrink-0" aria-hidden="true" />
              <div className="flex flex-1 justify-between gap-2">
                {vehicleSeries.map((point, index) => (
                  <span key={`${point.label}-label-${index}`} className="flex-1 text-center text-[10px] font-medium text-primary-muted">
                    {point.label}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Fuel mix */}
          <section className="rounded-2xl border border-[#E7EFE4] bg-white p-5">
            <h3 className="font-heading text-base font-bold text-primary-text">Cars by Fuel Type</h3>
            <p className="mt-0.5 text-xs text-primary-muted">Live inventory mix</p>
            {fuelGroups.length ? (
              <>
                <div className="relative mx-auto mt-5 h-40 w-40">
                  <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
                    <circle cx="60" cy="60" r="46" fill="none" stroke="#EFF4EC" strokeWidth="15" />
                    {(() => {
                      const circumference = 2 * Math.PI * 46;
                      let offset = 0;
                      return fuelGroups.map((group, index) => {
                        const fraction = group.count / vehicles.length;
                        const dash = fraction * circumference;
                        const circle = (
                          <circle
                            key={group.label}
                            cx="60"
                            cy="60"
                            r="46"
                            fill="none"
                            stroke={FUEL_COLORS[index % FUEL_COLORS.length]}
                            strokeWidth="15"
                            strokeDasharray={`${dash} ${circumference - dash}`}
                            strokeDashoffset={-offset}
                          />
                        );
                        offset += dash;
                        return circle;
                      });
                    })()}
                  </svg>
                  <div className="absolute inset-0 grid place-items-center text-center">
                    <div>
                      <p className="font-heading text-2xl font-bold leading-none text-primary-text">{vehicles.length}</p>
                      <p className="mt-1 text-[10px] uppercase tracking-wide text-primary-muted">Total Cars</p>
                    </div>
                  </div>
                </div>
                <ul className="mt-5 space-y-2.5">
                  {fuelGroups.map((group, index) => (
                    <li key={group.label} className="flex items-center gap-2.5 text-xs">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: FUEL_COLORS[index % FUEL_COLORS.length] }} />
                      <span className="flex-1 font-medium text-primary-text">{group.label}</span>
                      <span className="text-primary-muted">{group.count}</span>
                      <span className="w-9 text-right font-semibold text-primary-text">
                        {Math.round((group.count / vehicles.length) * 100)}%
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-8 rounded-xl border border-dashed border-[#DCE8D7] bg-[#F7FAF5] p-4 text-xs leading-6 text-primary-muted">
                Fuel mix appears once cars are added to inventory.
              </p>
            )}
          </section>

          {/* Popular brands */}
          <section className="rounded-2xl border border-[#E7EFE4] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-heading text-base font-bold text-primary-text">Popular Brands</h3>
              <Link href="/admin/brands" className="text-[11px] font-semibold text-primary-accent hover:underline">
                Manage
              </Link>
            </div>
            <p className="mt-0.5 text-xs text-primary-muted">Most stock in inventory</p>
            {brandGroups.length ? (
              <ul className="mt-4 divide-y divide-[#F0F5ED]">
                {brandGroups.map((brand) => (
                  <li key={brand.name}>
                    <Link href="/admin/brands" className="flex items-center gap-3 py-2.5 transition-colors hover:text-primary-accent">
                      <BrandMark name={brand.name} slug={brand.slug} logo={brand.logo} />
                      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-primary-text">{brand.name}</span>
                      <span className="text-[11px] text-primary-muted">{brand.count} {brand.count === 1 ? 'Car' : 'Cars'}</span>
                      <span className="text-primary-muted">
                        <ActionIcon name="arrow" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-6 rounded-xl border border-dashed border-[#DCE8D7] bg-[#F7FAF5] p-4 text-xs leading-6 text-primary-muted">
                Brands appear here as soon as cars are added.
              </p>
            )}
          </section>
        </div>
      )}

      <div className={cn('grid min-w-0 gap-4', inventory ? 'xl:grid-cols-[1.85fr_1fr]' : '')}>
        {/* Recent listings */}
        {inventory && (
          <section className="min-w-0 rounded-2xl border border-[#E7EFE4] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-heading text-base font-bold text-primary-text">Recent Car Listings</h3>
                <p className="mt-0.5 text-xs text-primary-muted">Latest additions to your inventory</p>
              </div>
              <Link href="/admin/vehicles" className="inline-flex items-center gap-1 text-xs font-semibold text-primary-accent hover:underline">
                View All Cars <ActionIcon name="arrow" />
              </Link>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[600px] text-left">
                <thead>
                  <tr className="text-[10px] uppercase tracking-[0.14em] text-primary-muted">
                    <th className="pb-3 pr-3 font-semibold">Car Name</th>
                    <th className="hidden px-3 pb-3 font-semibold 2xl:table-cell">Brand</th>
                    <th className="px-3 pb-3 font-semibold">Variant</th>
                    <th className="px-3 pb-3 font-semibold">Fuel</th>
                    <th className="px-3 pb-3 font-semibold">Price</th>
                    <th className="px-3 pb-3 font-semibold">Status</th>
                    <th className="pb-3 pl-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="border-t border-[#F0F5ED] py-8 text-center text-sm text-primary-muted">
                        Loading live inventory…
                      </td>
                    </tr>
                  ) : recent.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="border-t border-[#F0F5ED] py-8 text-center text-sm text-primary-muted">
                        No cars yet. Add your first car to see it here.
                      </td>
                    </tr>
                  ) : (
                    recent.map((vehicle) => {
                      const status = statusOf(vehicle);
                      return (
                        <tr key={vehicle.id} className="border-t border-[#F0F5ED] text-[13px] transition-colors hover:bg-[#F9FCF7]">
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={vehicle.thumbnailUrl || '/images/placeholder-car.svg'}
                                alt=""
                                className="h-9 w-14 shrink-0 rounded-md border border-[#EAF0E7] bg-[#F5F8F3] object-cover"
                              />
                              <span className="whitespace-nowrap font-semibold text-primary-text">{vehicle.make} {vehicle.model}</span>
                            </div>
                          </td>
                          <td className="hidden px-3 py-3 text-primary-muted 2xl:table-cell">{vehicle.make}</td>
                          <td className="max-w-[120px] truncate px-3 py-3 text-primary-muted">{vehicle.variant || '—'}</td>
                          <td className="px-3 py-3">
                            <span className="rounded-md bg-[#F2F6EF] px-2 py-0.5 text-[11px] font-medium text-primary-text">
                              {displayLabel(vehicle.fuelType || '—')}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 font-semibold text-primary-text">
                            {vehicle.price ? formatPrice(vehicle.price, vehicle.currency || 'INR') : '—'}
                          </td>
                          <td className="px-3 py-3">
                            <span className={cn('rounded-full px-2.5 py-1 text-[10px] font-bold', status.className)}>{status.label}</span>
                          </td>
                          <td className="py-3 pl-3">
                            <div className="flex items-center justify-end gap-1">
                              <Link
                                href={`/vehicles/${vehicle.slug}`}
                                className="grid h-8 w-8 place-items-center rounded-lg text-primary-muted transition-colors hover:bg-[#EAF6DF] hover:text-primary-accent"
                                aria-label={`View ${vehicle.make} ${vehicle.model}`}
                              >
                                <ActionIcon name="eye" />
                              </Link>
                              <Link
                                href={`/admin/vehicles/pipeline?id=${encodeURIComponent(vehicle.id)}`}
                                className="grid h-8 w-8 place-items-center rounded-lg text-primary-muted transition-colors hover:bg-[#EAF6DF] hover:text-primary-accent"
                                aria-label={`Edit ${vehicle.make} ${vehicle.model}`}
                              >
                                <ActionIcon name="pencil" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Quick actions */}
        <section className="self-start rounded-2xl border border-[#E7EFE4] bg-white p-5">
          <h3 className="font-heading text-base font-bold text-primary-text">Quick Actions</h3>
          <p className="mt-0.5 text-xs text-primary-muted">Jump straight into daily tasks</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {quickActions.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="group flex min-h-[104px] flex-col items-start justify-between rounded-xl border border-[#EAF0E7] bg-[#F7FAF5] p-3.5 transition-all hover:-translate-y-0.5 hover:border-[#CFE5C6] hover:bg-white hover:shadow-[0_14px_28px_-24px_rgba(15,45,28,0.5)]"
              >
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-primary-accent ring-1 ring-[#E4EEDF] transition-colors group-hover:bg-[#EAF6DF]">
                  <ActionIcon name={action.icon} />
                </span>
                <span className="text-[12px] font-semibold leading-tight text-primary-text">{action.label}</span>
              </Link>
            ))}
          </div>

          {inventory && pending > 0 && (
            <Link
              href="/admin/vehicles"
              className="group mt-4 flex items-center gap-3 rounded-xl bg-[#0B3320] p-3.5 text-white transition-colors hover:bg-[#123F28]"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-lime text-sm font-bold text-[#0B3320]">
                {pending}
              </span>
              <span className="min-w-0 flex-1 text-[11px] leading-5 text-white/60">
                <span className="block text-[13px] font-semibold text-white">Awaiting approval</span>
                Review and publish to go live
              </span>
              <span className="text-lime transition-transform group-hover:translate-x-0.5">
                <ActionIcon name="arrow" />
              </span>
            </Link>
          )}
        </section>
      </div>
    </div>
  );
}

function ArrowUp() {
  return (
    <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ArrowDown() {
  return (
    <svg viewBox="0 0 12 12" className="h-3 w-3 text-red-500" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M6 2v8M2.5 6.5 6 10l3.5-3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function BrandMark({ name, slug, logo }: { name: string; slug?: string | null; logo?: string | null }) {
  const src = brandLogoSrc(slug, logo);
  if (!src) {
    return (
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#EAF6DF] text-[11px] font-bold text-primary-accent">
        {name.charAt(0).toUpperCase()}
      </span>
    );
  }
  return (
    <span className="grid h-9 w-14 shrink-0 place-items-center rounded-lg border border-[#EDF2EA] bg-white px-1.5">
      <img src={src} alt="" className="max-h-6 max-w-[44px] object-contain" loading="lazy" />
    </span>
  );
}
