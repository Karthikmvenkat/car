'use client';

import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { API_URL, api, getApiBase } from '@/lib/api-client';
import { brandLogoSrc } from '@/lib/brand-logos';
import { useAuth } from '@/contexts/AuthContext';
import indiaCatalog from '@/lib/india-vehicle-catalog.json';

/* ─────────────────────────── constants ─────────────────────────── */

type Finish = 'solid' | 'metallic' | 'pearl' | 'matte';

interface ColourRow {
  imageUrl?: string;
  name: string;
  manufacturerPaintCode: string;
  previewHex: string;
  finish: Finish;
  availabilityStatus: 'UNVERIFIED' | 'AVAILABLE';
}

interface ImportResult {
  row: number;
  sheet: string;
  make: string;
  model: string;
  variant: string;
  status: 'created' | 'updated' | 'skipped';
  vehicleId?: string;
  error?: string;
}

interface DetailsLookupResponse {
  specifications?: Record<string, string>;
  features?: string[];
  message?: string;
  sourceUrl?: string;
}

const BODY_TYPES = ['SUV', 'Compact SUV', 'Sedan', 'Hatchback', 'MPV', 'MUV', 'Coupe', 'Convertible', 'Sports Car', 'Luxury Sedan', 'Luxury SUV', 'Pickup Truck', 'Van', 'Crossover', 'Other'];
const FUEL_TYPES = ['Petrol', 'Diesel', 'CNG', 'LPG', 'Hybrid', 'Mild Hybrid', 'Strong Hybrid', 'Plug-in Hybrid', 'Electric', 'Hydrogen', 'Other'];
const TRANSMISSIONS = ['Manual', 'Automatic', 'AMT', 'CVT', 'DCT', 'DSG', 'Torque Converter', 'e-CVT', 'Single-Speed Automatic', 'Other'];
const DRIVETRAINS = ['FWD', 'RWD', 'AWD', '4WD', '4x4', 'Other'];
const FINISHES: Array<{ value: Finish; label: string }> = [
  { value: 'solid', label: 'Solid' },
  { value: 'metallic', label: 'Metallic' },
  { value: 'pearl', label: 'Pearl' },
  { value: 'matte', label: 'Matte' },
];
const GENERATION_HINTS = ['1st Generation', '2nd Generation', '3rd Generation', '4th Generation', 'Mid-cycle facelift'];

const SPEC_GROUPS: Array<{ title: string; fields: Array<[string, string, string?]> }> = [
  {
    title: 'Engine',
    fields: [
      ['engineCapacity', 'Engine capacity', 'cc'],
      ['engineType', 'Engine type', 'e.g. 1.5L TSI'],
      ['maxPower', 'Maximum power', 'e.g. 150 PS'],
      ['maxTorque', 'Maximum torque', 'e.g. 250 Nm'],
      ['cylinders', 'Number of cylinders', '4'],
      ['valves', 'Valves', '16'],
      ['induction', 'Induction', 'Turbocharged / naturally aspirated'],
    ],
  },
  {
    title: 'Performance',
    fields: [
      ['mileage', 'Mileage / fuel efficiency', 'e.g. 19.6 km/l'],
      ['topSpeed', 'Top speed', 'e.g. 190 km/h'],
      ['acceleration', '0–100 acceleration', 'e.g. 9.8 s'],
    ],
  },
  {
    title: 'Dimensions',
    fields: [
      ['length', 'Length', 'mm'],
      ['width', 'Width', 'mm'],
      ['height', 'Height', 'mm'],
      ['wheelbase', 'Wheelbase', 'mm'],
      ['groundClearance', 'Ground clearance', 'mm'],
      ['kerbWeight', 'Kerb weight', 'kg'],
      ['bootSpace', 'Boot space', 'litres'],
      ['fuelTank', 'Fuel tank capacity', 'litres'],
    ],
  },
  {
    title: 'Safety',
    fields: [
      ['airbags', 'Airbags', 'Number'],
      ['abs', 'ABS', 'Yes / No'],
      ['ebd', 'EBD', 'Yes / No'],
      ['esc', 'ESC', 'Yes / No'],
      ['ncapRating', 'NCAP rating', 'e.g. 5 star'],
      ['safetyFeatures', 'Other safety features', ''],
    ],
  },
  {
    title: 'General',
    fields: [
      ['seatingCapacity', 'Seating capacity', 'Number of seats'],
      ['doors', 'Number of doors', '4'],
      ['wheelSize', 'Wheel size', 'e.g. 17 inch'],
      ['tyreSize', 'Tyre size', 'e.g. 215/60 R17'],
      ['infotainment', 'Infotainment', 'e.g. 10.25-inch touchscreen'],
      ['warranty', 'Manufacturer warranty', 'e.g. 3 years / 100,000 km'],
    ],
  },
];

const FEATURE_GROUPS: Array<{ title: string; items: string[] }> = [
  {
    title: 'Safety',
    items: ['ABS', 'EBD', 'ESC', 'Traction Control', 'Hill Hold Assist', 'Hill Descent Control', 'Rear Parking Sensors', 'Front Parking Sensors', '360° Camera', 'Rear Camera', 'Airbags', 'TPMS', 'ISOFIX'],
  },
  {
    title: 'Comfort',
    items: ['Automatic Climate Control', 'Rear AC Vents', 'Cruise Control', 'Adaptive Cruise Control', 'Keyless Entry', 'Push Button Start', 'Ventilated Seats', 'Heated Seats', 'Electrically Adjustable Seats', 'Memory Seats', 'Sunroof', 'Panoramic Sunroof'],
  },
  {
    title: 'Technology',
    items: ['Touchscreen Infotainment', 'Android Auto', 'Apple CarPlay', 'Wireless Android Auto', 'Wireless Apple CarPlay', 'Bluetooth', 'Navigation', 'Digital Instrument Cluster', 'Wireless Charging', 'Connected Car Technology'],
  },
  {
    title: 'Exterior',
    items: ['LED Headlights', 'DRLs', 'Alloy Wheels', 'Roof Rails', 'Fog Lamps', 'Automatic Headlamps', 'Rain-Sensing Wipers'],
  },
];
const FEATURE_CATEGORY = new Map(FEATURE_GROUPS.flatMap((group) => group.items.map((item) => [item, group.title] as const)));

const STEPS = [
  { n: 1, label: 'Basic Details', icon: 'car' as const },
  { n: 2, label: 'Pricing & Variants', icon: 'rupee' as const },
  { n: 3, label: 'Specifications', icon: 'layers' as const },
  { n: 4, label: 'Features', icon: 'sparkle' as const },
  { n: 5, label: 'Colours & Media', icon: 'camera' as const },
  { n: 6, label: 'Review & Create', icon: 'check' as const },
];
const STEP_COPY: Record<number, { title: string; subtitle: string; icon: IconName }> = {
  1: { title: 'Basic Vehicle Details', subtitle: 'Enter the core information about the vehicle.', icon: 'car' },
  2: { title: 'Pricing & Variants', subtitle: 'Set the ex-showroom price and pricing source.', icon: 'rupee' },
  3: { title: 'Specifications', subtitle: 'Add engine, performance, dimensions and safety details. All fields are optional.', icon: 'layers' },
  4: { title: 'Features & Equipment', subtitle: 'Tick the equipment this variant actually has.', icon: 'sparkle' },
  5: { title: 'Colours & Media', subtitle: 'Review manufacturer colour photos or set colours manually.', icon: 'camera' },
  6: { title: 'Review & Create', subtitle: 'Check everything before saving. The car stays unpublished until review.', icon: 'check' },
};

const THIS_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: THIS_YEAR + 2 - 1990 }, (_, index) => THIS_YEAR + 1 - index);

const emptyColour = (): ColourRow => ({ name: '', manufacturerPaintCode: '', previewHex: '#9a9d9f', finish: 'metallic', availabilityStatus: 'UNVERIFIED' });
const splitList = (value: string) => value.split(/[\n,]/).map((item) => item.trim()).filter(Boolean);
const formatInr = (value: number) => '₹' + value.toLocaleString('en-IN');

/* ─────────────────────────── icons ─────────────────────────── */

type IconName = 'pencil' | 'sheet' | 'check' | 'eye' | 'camera' | 'layers' | 'rupee' | 'car' | 'pin' | 'info' | 'refresh' | 'plus' | 'x' | 'download' | 'left' | 'right' | 'save' | 'search' | 'chevron' | 'sparkle';

function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  const paths: Record<IconName, ReactNode> = {
    pencil: <><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></>,
    sheet: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M3 15h18M9 3v18M15 3v18" /></>,
    check: <path d="M20 6 9 17l-5-5" />,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
    camera: <><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2Z" /><circle cx="12" cy="13" r="4" /></>,
    layers: <><path d="m12 2 10 5-10 5L2 7Z" /><path d="m2 12 10 5 10-5" /><path d="m2 17 10 5 10-5" /></>,
    rupee: <path d="M6 3h12M6 8h12M6 13h3a5 5 0 0 0 0-10M9 13l9 8" />,
    car: <><path d="M5 17h14M6 17v-5l2-5h8l2 5v5" /><circle cx="8" cy="17.5" r="1.5" /><circle cx="16" cy="17.5" r="1.5" /><path d="M6 12h12" /></>,
    pin: <><path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11Z" /><circle cx="12" cy="10" r="2.5" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 16v-4M12 8h.01" /></>,
    refresh: <><path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 3v6h-6" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    x: <path d="M18 6 6 18M6 6l12 12" />,
    download: <><path d="M12 3v12M7 10l5 5 5-5" /><path d="M5 21h14" /></>,
    left: <><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></>,
    right: <><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>,
    save: <><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" /><path d="M17 21v-8H7v8M7 3v5h8" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></>,
    chevron: <path d="m6 9 6 6 6-6" />,
    sparkle: <path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z" />,
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {paths[name]}
    </svg>
  );
}

/* ─────────────────────────── small UI helpers ─────────────────────────── */

const inputClass = 'h-11 w-full rounded-xl border border-[#DCEBD5] bg-white px-3 text-sm text-primary-text outline-none transition focus:border-primary-accent focus:ring-2 focus:ring-primary-accent/15 disabled:bg-[#F7FBF4] disabled:text-primary-muted';
const textareaClass = 'w-full rounded-xl border border-[#DCEBD5] bg-white px-3 py-2.5 text-sm text-primary-text outline-none transition focus:border-primary-accent focus:ring-2 focus:ring-primary-accent/15';
const labelClass = 'mb-1.5 block text-[13px] font-semibold text-primary-text';
const outlineBtn = 'inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#CFE3C6] bg-white px-4 text-sm font-semibold text-primary-text transition hover:border-primary-accent hover:text-primary-accent disabled:opacity-50';
const darkBtn = 'inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary-dark px-4 text-sm font-semibold text-white transition hover:bg-[#123D24] disabled:opacity-50';
const limeBtn = 'inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-lime px-5 text-sm font-bold text-primary-dark transition hover:bg-lime-300 disabled:opacity-50';

function Label({ children, required }: { children: ReactNode; required?: boolean }) {
  return (
    <span className={labelClass}>
      {children}
      {required && <span className="ml-0.5 text-[#D64545]">*</span>}
    </span>
  );
}

function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-[#E3EEDD] bg-white shadow-[0_1px_2px_rgba(11,46,26,0.04)] ${className}`}>{children}</section>;
}

function StepHeader({ step }: { step: number }) {
  const copy = STEP_COPY[step];
  return (
    <header className="flex items-center gap-3 border-b border-[#EDF4E8] px-5 py-4">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EAF5E3] text-primary-accent">
        <Icon name={copy.icon} className="h-5 w-5" />
      </span>
      <div>
        <h2 className="font-heading text-lg font-bold text-primary-text">
          Step {step}: {copy.title}
        </h2>
        <p className="text-[13px] text-primary-muted">{copy.subtitle}</p>
      </div>
    </header>
  );
}

function Logo({ name, logoUrl }: { name: string; logoUrl?: string | null }) {
  const bundled = brandLogoSrc(name, null);
  if (bundled) {
    return <img src={bundled} alt="" className="max-h-6 w-auto max-w-[64px] object-contain" loading="lazy" />;
  }
  if (logoUrl) {
    const src = /^https?:/i.test(logoUrl)
      ? logoUrl
      : logoUrl.startsWith('/uploads')
        ? `${API_URL.replace(/\/api$/, '')}${logoUrl}`
        : logoUrl;
    return <img src={src} alt="" className="max-h-6 w-auto max-w-[64px] object-contain" />;
  }
  return <span className="grid h-6 w-6 place-items-center rounded-full bg-[#EAF5E3] text-[10px] font-bold text-primary-accent">{name.slice(0, 2).toUpperCase()}</span>;
}

/* ─────────────────────────── searchable make dropdown ─────────────────────────── */

interface MakeOption { name: string; logoUrl?: string | null }

function MakeDropdown({ options, value, onChange, disabled, loading }: {
  options: MakeOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.name === value);
  const filtered = options.filter((option) => option.name.toLowerCase().includes(query.trim().toLowerCase()));

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  useEffect(() => { setActive(0); }, [query, open]);

  const choose = (name: string) => {
    onChange(name);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        className={`${inputClass} flex items-center gap-2 text-left`}
        onClick={() => setOpen((current) => !current)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {selected ? <Logo name={selected.name} logoUrl={selected.logoUrl} /> : <Icon name="search" className="h-4 w-4 text-primary-muted" />}
        <span className={`flex-1 truncate ${selected ? '' : 'text-primary-muted'}`}>
          {loading ? 'Loading brands…' : selected?.name || (options.length ? 'Select make' : 'No brands selected')}
        </span>
        <Icon name="chevron" className={`h-4 w-4 text-primary-muted transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl border border-[#DCEBD5] bg-white shadow-lg">
          <div className="flex items-center gap-2 border-b border-[#EDF4E8] px-3 py-2">
            <Icon name="search" className="h-4 w-4 text-primary-muted" />
            <input
              autoFocus
              className="h-8 w-full border-0 text-sm outline-none"
              placeholder="Search brands"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setOpen(false);
                if (event.key === 'ArrowDown') { event.preventDefault(); setActive((index) => Math.min(index + 1, filtered.length - 1)); }
                if (event.key === 'ArrowUp') { event.preventDefault(); setActive((index) => Math.max(index - 1, 0)); }
                if (event.key === 'Enter' && filtered[active]) { event.preventDefault(); choose(filtered[active].name); }
              }}
            />
          </div>
          <ul role="listbox" className="max-h-64 overflow-auto py-1">
            {filtered.length === 0 && <li className="px-3 py-2 text-sm text-primary-muted">No matching brand</li>}
            {filtered.map((option, index) => (
              <li key={option.name}>
                <button
                  type="button"
                  role="option"
                  aria-selected={option.name === value}
                  className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-[#F3F8EF] ${index === active ? 'bg-[#F3F8EF]' : ''}`}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(option.name)}
                >
                  <Logo name={option.name} logoUrl={option.logoUrl} />
                  <span className="flex-1">{option.name}</span>
                  {option.name === value && <Icon name="check" className="h-4 w-4 text-primary-accent" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────── page ─────────────────────────── */

function AutoFillNote({
  loading,
  message,
  sourceUrl,
  onRefresh,
}: {
  loading: boolean;
  message: string;
  sourceUrl: string;
  onRefresh: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#CFE3C6] bg-[#F2FBF0] px-4 py-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-primary-accent">
        <Icon name="sparkle" className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-primary-text">
          {loading ? 'Fetching manufacturer data…' : message}
        </p>
        {sourceUrl && !loading && (
          <a href={sourceUrl} target="_blank" rel="noreferrer" className="text-xs font-medium text-primary-accent hover:underline">
            View source
          </a>
        )}
      </div>
      <button
        type="button"
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CFE3C6] bg-white px-2.5 text-xs font-semibold text-primary-accent hover:bg-[#F3F8EF] disabled:cursor-not-allowed disabled:opacity-60"
        onClick={onRefresh}
        disabled={loading}
      >
        <Icon name="refresh" className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
        Refresh
      </button>
    </div>
  );
}

type Mode = 'manual' | 'excel';

export default function NewConfiguratorVehiclePage() {
  const router = useRouter();
  const { token } = useAuth();

  const [mode, setMode] = useState<Mode>('manual');
  const [step, setStep] = useState(1);

  const [form, setForm] = useState({
    make: '', model: '', year: String(THIS_YEAR), generation: '', market: 'India', marketOther: '', variant: '',
    bodyType: 'SUV', fuelType: 'Petrol', transmission: 'Automatic', drivetrain: '',
    interiorOptions: '', wheelOptions: '', price: '', currency: 'INR', priceVerified: false,
    manufacturerUrl: '', description: '',
  });
  const [customModel, setCustomModel] = useState(false);
  const [customVariant, setCustomVariant] = useState(false);

  const [colours, setColours] = useState<ColourRow[]>([emptyColour()]);
  const [photoMode, setPhotoMode] = useState(true);
  const [photoLookup, setPhotoLookup] = useState('Enter make, model and year to find manufacturer photos.');
  const [lookingUp, setLookingUp] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(0);
  const [manualColours, setManualColours] = useState(false);
  const [referenceImages, setReferenceImages] = useState<File[]>([]);

  const [specs, setSpecs] = useState<Record<string, string>>({});
  const [customSpecs, setCustomSpecs] = useState<Array<{ key: string; value: string }>>([]);
  const [features, setFeatures] = useState<string[]>([]);
  const [customFeature, setCustomFeature] = useState('');
  const [customFeatures, setCustomFeatures] = useState<string[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsMessage, setDetailsMessage] = useState('Select make, model, year and variant to auto-fill specifications and features.');
  const [detailsSource, setDetailsSource] = useState('');
  const [detailsRefresh, setDetailsRefresh] = useState(0);
  const autoSpecKeys = useRef<string[]>([]);
  const autoFeatureNames = useRef<string[]>([]);

  // Registration state drives the on-road price, matching the quotation form
  // and the dealer price sheet's PY / BH / TN registration columns.
  const [registrationState, setRegistrationState] = useState('TN');

  const [brands, setBrands] = useState<MakeOption[]>([]);
  const [allowedMakes, setAllowedMakes] = useState<string[]>([]);
  const [brandsLoading, setBrandsLoading] = useState(true);

  const [variants, setVariants] = useState<string[]>([]);
  const [variantLoading, setVariantLoading] = useState(false);
  const [variantNotice, setVariantNotice] = useState('Select make and model first.');
  const [variantRefresh, setVariantRefresh] = useState(0);

  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  // Excel import mode
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [excelBodyType, setExcelBodyType] = useState('SUV');
  const [excelSync, setExcelSync] = useState(true);
  const [excelBusy, setExcelBusy] = useState(false);
  const [excelNotice, setExcelNotice] = useState('');
  const [excelError, setExcelError] = useState('');
  const [excelResults, setExcelResults] = useState<ImportResult[]>([]);

  /* data loads */
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    setBrandsLoading(true);
    Promise.allSettled([
      api.get<{ brandNames: string[] }>('/brands/vehicle-selection', token),
      api.get<Array<{ name: string; logoUrl?: string | null }>>('/brands'),
    ])
      .then(([selection, allBrands]) => {
        if (cancelled) return;
        const names = selection.status === 'fulfilled' ? selection.value.brandNames : [];
        const logos = allBrands.status === 'fulfilled' ? allBrands.value : [];
        const logoByName = new Map(logos.map((brand) => [brand.name.toLowerCase(), brand.logoUrl ?? null]));
        setAllowedMakes(names);
        setBrands(names.map((name) => ({ name, logoUrl: logoByName.get(name.toLowerCase()) ?? null })));
        if (selection.status === 'rejected') setError('Could not load allowed brands. Reload this page to retry.');
      })
      .finally(() => { if (!cancelled) setBrandsLoading(false); });
    return () => { cancelled = true; };
  }, [token]);

  /* variant lookup — debounced 500 ms */
  useEffect(() => {
    setVariants([]);
    setCustomVariant(false);
    setForm((current) => ({ ...current, variant: '' }));
    if (!token || !form.make.trim() || !form.model.trim()) { setVariantLoading(false); setVariantNotice('Select make and model first.'); return; }
    let cancelled = false;
    setVariantLoading(true);
    setVariantNotice('Fetching variants…');
    const timer = setTimeout(() => {
      const query = new URLSearchParams({ make: form.make, model: form.model });
      api.get<{ variants: string[]; message: string }>(`/admin/configurator/variant-lookup?${query}`, token)
        .then((result) => { if (!cancelled) { setVariants(result.variants); setVariantNotice(result.message); } })
        .catch(() => { if (!cancelled) setVariantNotice('Variants unavailable. Use Other variant.'); })
        .finally(() => { if (!cancelled) setVariantLoading(false); });
    }, 500);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [form.make, form.model, token, variantRefresh]);

  /* manufacturer photo lookup — debounced 700 ms, photo mode only */
  useEffect(() => {
    if (!photoMode || !token) return;
    if (!form.make.trim() || !form.model.trim() || !form.year) {
      setColours([emptyColour()]);
      setLookingUp(false);
      setPhotoLookup('Enter make, model and year to fetch colours and photos automatically.');
      return;
    }
    let cancelled = false;
    setColours([emptyColour()]);
    setPhotoLookup('Finding manufacturer colour photos…');
    setLookingUp(true);
    setSelectedPhoto(0);
    const timer = setTimeout(() => {
      const query = new URLSearchParams({ make: form.make.trim(), model: form.model.trim(), year: form.year });
      api.get<{ colours: ColourRow[]; message: string }>(`/admin/configurator/photo-lookup?${query}`, token)
        .then((result) => {
          if (cancelled) return;
          setPhotoLookup(result.message);
          setColours(result.colours.length ? result.colours : [emptyColour()]);
        })
        .catch(() => { if (!cancelled) setPhotoLookup('Photo lookup is unavailable. Please retry shortly.'); })
        .finally(() => { if (!cancelled) setLookingUp(false); });
    }, 700);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [form.make, form.model, form.year, photoMode, token]);

  /* manufacturer specifications and features — debounced 900 ms */
  useEffect(() => {
    if (!token) return;
    if (!form.make.trim() || !form.model.trim() || !form.year || !form.variant.trim()) {
      setDetailsLoading(false);
      setDetailsMessage('Select make, model, year and variant to auto-fill specifications and features.');
      setDetailsSource('');
      if (autoSpecKeys.current.length) {
        const staleKeys = autoSpecKeys.current;
        autoSpecKeys.current = [];
        setSpecs((current) => {
          const next = { ...current };
          staleKeys.forEach((key) => { delete next[key]; });
          return next;
        });
      }
      if (autoFeatureNames.current.length) {
        const staleFeatures = new Set(autoFeatureNames.current);
        autoFeatureNames.current = [];
        setFeatures((current) => current.filter((item) => !staleFeatures.has(item)));
      }
      return;
    }
    let cancelled = false;
    setDetailsLoading(true);
    setDetailsMessage('Fetching specifications and features…');
    const timer = setTimeout(() => {
      const query = new URLSearchParams({
        make: form.make.trim(),
        model: form.model.trim(),
        year: String(form.year),
        variant: form.variant.trim(),
      });
      api.get<DetailsLookupResponse>(`/admin/configurator/details-lookup?${query}`, token)
        .then((result) => {
          if (cancelled) return;
          const incoming = result.specifications ?? {};
          const previousKeys = autoSpecKeys.current;
          const incomingKeys = Object.keys(incoming);
          autoSpecKeys.current = incomingKeys;
          setSpecs((current) => {
            const next = { ...current };
            previousKeys.forEach((key) => { delete next[key]; });
            return { ...next, ...incoming };
          });
          const previousFeatures = new Set(autoFeatureNames.current);
          const incomingFeatures = (result.features ?? []).filter((name) => FEATURE_CATEGORY.has(name));
          autoFeatureNames.current = incomingFeatures;
          setFeatures((current) => Array.from(new Set([
            ...current.filter((item) => !previousFeatures.has(item) || incomingFeatures.includes(item)),
            ...incomingFeatures,
          ])));
          setDetailsMessage(result.message || 'Specifications and features auto-filled. Edit anything that differs.');
          setDetailsSource(result.sourceUrl || '');
        })
        .catch(() => {
          if (!cancelled) setDetailsMessage('Specification lookup is unavailable. Enter specs and features manually.');
        })
        .finally(() => { if (!cancelled) setDetailsLoading(false); });
    }, 900);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [form.make, form.model, form.year, form.variant, token, detailsRefresh]);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((current) => ({ ...current, [key]: value }));  const setColour = (index: number, patch: Partial<ColourRow>) => setColours((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const makeModels = indiaCatalog.makes.find((make) => make.name === form.make)?.models ?? [];
  const namedColours = colours.filter((colour) => colour.name.trim());
  const previewColour = namedColours[selectedPhoto] ?? namedColours[0];
  // Variant names from lookups often repeat the model ("Sonet HTE"), so avoid
  // showing "Kia Sonet Sonet HTE" in the generated display name.
  const variantLabel =
    form.variant && form.model && form.variant.toLowerCase().startsWith(`${form.model.toLowerCase()} `)
      ? form.variant.slice(form.model.length).trim()
      : form.variant;
  const displayName = [form.year, form.make, form.model, variantLabel].filter(Boolean).join(' ');
  const marketValue = form.market === 'Other market' ? form.marketOther.trim() : form.market;
  const selectedFeatures = [...features, ...customFeatures];

  const toggleFeature = (name: string) =>
    setFeatures((current) => (current.includes(name) ? current.filter((item) => item !== name) : [...current, name]));

  const addCustomFeature = () => {
    const name = customFeature.trim();
    if (!name) return;
    if (!selectedFeatures.some((item) => item.toLowerCase() === name.toLowerCase())) setCustomFeatures((current) => [...current, name]);
    setCustomFeature('');
  };

  const specCount = Object.values(specs).filter((value) => value.trim()).length + customSpecs.filter((row) => row.key.trim() && row.value.trim()).length;

  /* validation — each step checks its own mandatory fields */
  const validateStep = (target: number): string | null => {
    if (target === 1) {
      if (!['TN', 'PY', 'BH'].includes(registrationState)) return 'Select a registration state for this car.';
      if (brandsLoading || !form.make.trim() || !allowedMakes.includes(form.make)) return 'Select a saved, allowed brand from the Make dropdown.';
      if (!form.model.trim() || !form.variant.trim()) return 'Model and variant are required.';
      if (form.market === 'Other market' && !form.marketOther.trim()) return 'Enter the market name.';
      const year = Number(form.year);
      if (!Number.isInteger(year) || year < 1950 || year > 2100) return 'Select a valid model year.';
    }
    if (target === 2) {
      if (form.manufacturerUrl && !/^https?:\/\//i.test(form.manufacturerUrl)) return 'Manufacturer URL must start with https://';
      const price = Number(form.price);
      if (photoMode && (!Number.isFinite(price) || price <= 0)) return 'Enter a positive ex-showroom price for photo mode.';
      if (form.price && (!Number.isFinite(price) || price < 0)) return 'Price must be a positive number.';
    }
    if (target === 5) {
      if (photoMode && lookingUp) return 'Finding manufacturer photos. Please wait for the lookup to finish.';
      if (!namedColours.length) return photoMode ? 'No automatic photos found. Retry the lookup or open manual colour setup.' : 'Add at least one exterior colour.';
      if (photoMode && namedColours.some((colour) => !colour.imageUrl || !/^https:\/\//i.test(colour.imageUrl))) return 'Every colour needs a manufacturer photo in photo mode. Retry the lookup or open manual colour setup.';
      const names = namedColours.map((colour) => colour.name.trim().toLowerCase());
      if (new Set(names).size !== names.length) return 'Colour names must be unique.';
      if (referenceImages.length > 6) return 'Upload at most 6 reference images at once.';
    }
    return null;
  };

  const validateAll = (): { message: string; step: number } | null => {
    for (const target of [1, 2, 5]) {
      const message = validateStep(target);
      if (message) return { message, step: target };
    }
    return null;
  };

  /** Move between steps; forward navigation must pass every skipped step's
   *  mandatory checks and shows the alert instead of silently advancing. */
  const goToStep = (target: number) => {
    if (target > step) {
      for (let candidate = step; candidate < target; candidate += 1) {
        const message = validateStep(candidate);
        if (message) {
          setError(message);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
      }
    }
    setError('');
    setStep(target);
  };

  /* save */
  const submit = async (intent: 'draft' | 'review') => {
    if (busy) return;
    const problem = validateAll();
    if (problem) {
      setStep(problem.step);
      setError(problem.message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!token) return setError('Your session has expired. Sign in again.');
    setError('');

    const specificationPayload: Record<string, string> = {};
    Object.entries(specs).forEach(([key, value]) => { if (value.trim()) specificationPayload[key] = value.trim(); });
    customSpecs.forEach((row) => { if (row.key.trim() && row.value.trim()) specificationPayload[row.key.trim()] = row.value.trim(); });

    const body = {
      registrationState,
      photoMode,
      make: form.make.trim(),
      model: form.model.trim(),
      year: Number(form.year),
      generation: form.generation.trim() || undefined,
      market: marketValue || undefined,
      variant: form.variant.trim(),
      bodyType: form.bodyType,
      fuelType: form.fuelType,
      transmission: form.transmission,
      drivetrain: form.drivetrain || undefined,
      colours: namedColours.map((colour) => ({
        name: colour.name.trim(),
        manufacturerPaintCode: colour.manufacturerPaintCode.trim() || undefined,
        previewHex: colour.previewHex.toLowerCase(),
        finish: colour.finish,
        availabilityStatus: colour.availabilityStatus,
        imageUrl: photoMode ? colour.imageUrl : undefined,
      })),
      interiorOptions: splitList(form.interiorOptions),
      wheelOptions: splitList(form.wheelOptions),
      price: form.price ? Math.round(Number(form.price)) : undefined,
      currency: form.currency || 'INR',
      priceVerified: form.priceVerified,
      specifications: Object.keys(specificationPayload).length ? specificationPayload : undefined,
      manufacturerUrl: form.manufacturerUrl.trim() || undefined,
      description: form.description.trim() || undefined,
      features: selectedFeatures.map((name) => ({ name, category: FEATURE_CATEGORY.get(name) ?? 'Custom' })),
    };

    let vehicleId = '';
    try {
      setBusy('Saving vehicle…');
      const created = await api.post<{ vehicle: { id: string; slug: string } }>('/admin/configurator/vehicles', body, token);
      vehicleId = created.vehicle.id;

      if (referenceImages.length) {
        setBusy('Uploading reference images…');
        const formData = new FormData();
        referenceImages.forEach((file) => formData.append('files', file));
        await api.upload(`/admin/configurator/vehicles/${vehicleId}/reference-images`, formData, token);
      }

      router.push(intent === 'review' ? `/admin/vehicles/pipeline?id=${encodeURIComponent(vehicleId)}` : '/admin/vehicles');
    } catch (cause: any) {
      setBusy('');
      setError(
        vehicleId
          ? `Vehicle saved, but a follow-up step failed: ${cause.message}. Continue from the inventory page.`
          : cause.message || 'Could not save the vehicle.',
      );
      if (vehicleId) setTimeout(() => router.push('/admin/vehicles'), 2500);
    }
  };

  /* excel template download */
  const downloadTemplate = useCallback(async () => {
    if (!token) return;
    try {
      const response = await fetch(`${await getApiBase()}/admin/configurator/price-list/template`, { headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) throw new Error('Could not download the template.');
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'primedrive-price-list-template.xlsx';
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setExcelError(cause instanceof Error ? cause.message : 'Could not download the template.');
    }
  }, [token]);

  /* excel import */
  const importSheet = async () => {
    if (!token || !excelFile || excelBusy) return;
    if (!/\.xlsx$/i.test(excelFile.name)) { setExcelError('Upload the product sheet as a .xlsx file.'); return; }
    setExcelBusy(true);
    setExcelError('');
    setExcelNotice('');
    setExcelResults([]);
    try {
      const data = new FormData();
      data.append('file', excelFile);
      data.append('bodyType', excelBodyType);
      data.append('syncVehicles', String(excelSync));
      const response = await api.upload<{ imported: number; results: ImportResult[] }>('/admin/configurator/price-list', data, token);
      setExcelResults(response.results);
      const created = response.results.filter((result) => result.status === 'created').length;
      const updated = response.results.filter((result) => result.status === 'updated').length;
      const skipped = response.results.filter((result) => result.status === 'skipped').length;
      setExcelNotice(`Imported ${response.imported} row${response.imported === 1 ? '' : 's'}: ${created} new vehicle${created === 1 ? '' : 's'}, ${updated} updated${skipped ? `, ${skipped} skipped` : ''}. Open a car's review to fill specifications, features and manufacturer photos.`);
    } catch (cause) {
      setExcelError(cause instanceof Error ? cause.message : 'Could not import the product sheet.');
    } finally {
      setExcelBusy(false);
    }
  };

  /* render helpers */
  const completion: Record<number, string> = {
    1: form.make && form.model && form.variant ? 'Completed' : 'In progress',
    2: Number(form.price) > 0 ? formatInr(Number(form.price)) : 'Not started',
    3: specCount ? `${specCount} filled` : 'Optional',
    4: selectedFeatures.length ? `${selectedFeatures.length} selected` : 'Optional',
    5: namedColours.length ? `${namedColours.length} colour${namedColours.length === 1 ? '' : 's'}` : 'Not started',
    6: 'Review',
  };

  return (
    <div className="mx-auto w-full max-w-[1420px] space-y-5 pb-10">
      {/* header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-[32px] font-extrabold leading-tight text-primary-text">Add Vehicle</h1>
          <p className="mt-1 text-sm text-primary-muted">Create a new vehicle manually or import multiple vehicles from an Excel product sheet.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/admin/vehicles" className={outlineBtn}>
            <Icon name="left" className="h-4 w-4" /> Back to Vehicles
          </Link>
          <Link href="/admin/vehicles" className={darkBtn}>
            <Icon name="car" className="h-4 w-4" /> View Inventory
          </Link>
        </div>
      </div>

      {/* mode cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setMode('manual')}
          className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition ${mode === 'manual' ? 'border-primary-accent bg-[#EAF5E3]' : 'border-[#E3EEDD] bg-white hover:border-[#BFDDAF]'}`}
        >
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${mode === 'manual' ? 'bg-white text-primary-accent' : 'bg-[#F3F8EF] text-primary-muted'}`}>
            <Icon name="pencil" />
          </span>
          <span>
            <span className="block font-heading text-[15px] font-bold text-primary-text">Add Manually</span>
            <span className="block text-xs text-primary-muted">Enter vehicle details one by one.</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMode('excel')}
          className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition ${mode === 'excel' ? 'border-primary-accent bg-[#EAF5E3]' : 'border-[#E3EEDD] bg-white hover:border-[#BFDDAF]'}`}
        >
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${mode === 'excel' ? 'bg-white text-primary-accent' : 'bg-[#F3F8EF] text-primary-muted'}`}>
            <Icon name="sheet" />
          </span>
          <span>
            <span className="block font-heading text-[15px] font-bold text-primary-text">Import from Excel (XLSX)</span>
            <span className="block text-xs text-primary-muted">Upload a product sheet to add or update multiple vehicles.</span>
          </span>
        </button>
        <label className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 transition ${photoMode ? 'border-[#7BC67E] bg-[#F2FBF0]' : 'border-[#E3EEDD] bg-white'} ${mode === 'excel' ? 'opacity-60' : ''}`}>
          <input
            type="checkbox"
            className="peer sr-only"
            checked={photoMode}
            disabled={mode === 'excel'}
            onChange={(event) => { setPhotoMode(event.target.checked); setSelectedPhoto(0); }}
          />
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${photoMode ? 'bg-[#DDF3C4] text-primary-accent' : 'bg-[#F3F8EF] text-primary-muted'}`}>
            <Icon name="check" />
          </span>
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-heading text-[15px] font-bold text-primary-text">Photo Mode</span>
              <span className="rounded-full bg-[#EAF5E3] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-accent">Recommended</span>
            </span>
            <span className="block text-xs text-primary-muted">Auto-fetch manufacturer colours &amp; images based on make, model and year.</span>
          </span>
        </label>
      </div>

      {mode === 'excel' ? (
        <ExcelMode
          file={excelFile}
          setFile={setExcelFile}
          bodyType={excelBodyType}
          setBodyType={setExcelBodyType}
          sync={excelSync}
          setSync={setExcelSync}
          busy={excelBusy}
          notice={excelNotice}
          error={excelError}
          results={excelResults}
          onImport={importSheet}
          onTemplate={downloadTemplate}
        />
      ) : (
        <>
          {/* stepper */}
          <div className="flex items-center gap-1 overflow-x-auto rounded-2xl border border-[#E3EEDD] bg-white px-4 py-3">
            {STEPS.map((item, index) => {
              const active = step === item.n;
              const done = step > item.n;
              return (
                <div key={item.n} className="flex min-w-0 flex-1 items-center">
                  <button type="button" onClick={() => goToStep(item.n)} className="flex min-w-0 items-center gap-2 py-1">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border text-xs font-bold transition ${active ? 'border-primary-accent bg-primary-accent text-white' : done ? 'border-[#CDE8C0] bg-[#EAF5E3] text-primary-accent' : 'border-[#DCEBD5] bg-white text-primary-muted'}`}>
                      {done ? <Icon name="check" className="h-4 w-4" /> : item.n}
                    </span>
                    <span className={`hidden truncate text-[13px] font-semibold sm:block ${active ? 'text-primary-text' : 'text-primary-muted'}`}>{item.label}</span>
                  </button>
                  {index < STEPS.length - 1 && <span className={`mx-2 h-px flex-1 ${done ? 'bg-[#B7DFA6]' : 'bg-[#DCEBD5]'}`} />}
                </div>
              );
            })}
          </div>

          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="min-w-0 space-y-4">
              {error && (
                <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
                  <span className="flex-1">{error}</span>
                  <button type="button" onClick={() => setError('')} aria-label="Dismiss error"><Icon name="x" className="h-4 w-4" /></button>
                </div>
              )}

              <Card>
                <StepHeader step={step} />

                {step === 1 && (
                  <div className="space-y-5 p-5">
                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_180px_180px]">
                      <div>
                        <Label required>Registration State</Label>
                        <select aria-label="Registration state" className={inputClass} value={registrationState} onChange={(event) => setRegistrationState(event.target.value)}>
                          <option value="TN">TN — Tamil Nadu</option>
                          <option value="PY">PY — Puducherry</option>
                          <option value="BH">BH — Bharat series</option>
                        </select>
                        <p className="mt-1.5 text-xs text-primary-muted">Used for the on-road price, matching the quotation and price sheet.</p>
                      </div>
                      <div>
                        <Label>Status</Label>
                        <div className={`${inputClass} flex cursor-not-allowed items-center gap-2`}>
                          <span className="h-2 w-2 rounded-full bg-[#4CAF50]" />
                          <span className="flex-1">Draft (Unpublished)</span>
                        </div>
                      </div>
                      <div>
                        <Label required>Market</Label>
                        <select aria-label="Market" className={inputClass} value={form.market} onChange={(event) => set('market', event.target.value)}>
                          <option value="India">India</option>
                          <option value="Other market">Other market</option>
                        </select>
                        {form.market === 'Other market' && (
                          <input className={`${inputClass} mt-2`} placeholder="Enter market name" value={form.marketOther} onChange={(event) => set('marketOther', event.target.value)} />
                        )}
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <Label required>Make (Brand)</Label>
                        <MakeDropdown
                          options={brands}
                          value={form.make}
                          loading={brandsLoading}
                          onChange={(value) => {
                            setCustomModel(false);
                            setCustomVariant(false);
                            setForm((current) => ({ ...current, make: value, model: '', year: '', generation: '', variant: '' }));
                            setColours([emptyColour()]);
                            setSelectedPhoto(0);
                          }}
                        />
                        {!brandsLoading && brands.length === 0 && (
                          <p className="mt-1.5 text-xs text-primary-muted">
                            No brands enabled. Choose them in <Link href="/admin/brands" className="font-semibold text-primary-accent underline">Brands &amp; Models</Link>.
                          </p>
                        )}
                      </div>
                      <div>
                        <Label required>Model</Label>
                        <select
                          aria-label="Model"
                          className={inputClass}
                          disabled={!form.make}
                          value={customModel ? '__other' : form.model}
                          onChange={(event) => {
                            const other = event.target.value === '__other';
                            setCustomModel(other);
                            setCustomVariant(false);
                            setForm((current) => ({ ...current, model: other ? '' : event.target.value, year: '', generation: '', variant: '' }));
                          }}
                        >
                          <option value="">{form.make ? 'Select model' : 'Select make first'}</option>
                          {makeModels.map((model) => <option key={model} value={model}>{model}</option>)}
                          <option value="__other">Other / older model</option>
                        </select>
                        {customModel && (
                          <input className={`${inputClass} mt-2`} placeholder="Enter model name" value={form.model} onChange={(event) => set('model', event.target.value)} />
                        )}
                      </div>
                      <div>
                        <Label required>Model Year</Label>
                        <select aria-label="Model Year" className={inputClass} value={form.year} onChange={(event) => set('year', event.target.value)}>
                          <option value="">Select year</option>
                          {YEAR_OPTIONS.map((year) => <option key={year} value={year}>{year}</option>)}
                        </select>
                      </div>
                      <div>
                        <Label>Generation</Label>
                        <input className={inputClass} list="generation-options" placeholder="e.g. 2nd Generation" value={form.generation} onChange={(event) => set('generation', event.target.value)} />
                        <datalist id="generation-options">
                          {GENERATION_HINTS.map((hint) => <option key={hint} value={hint} />)}
                        </datalist>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                      <div>
                        <Label required>Variant</Label>
                        <select
                          aria-label="Variant"
                          className={inputClass}
                          value={customVariant ? '__other' : form.variant}
                          onChange={(event) => {
                            const other = event.target.value === '__other';
                            setCustomVariant(other);
                            set('variant', other ? '' : event.target.value);
                          }}
                        >
                          <option value="">{variantLoading ? 'Loading variants…' : 'Select variant'}</option>
                          {variants.map((variant) => <option key={variant} value={variant}>{variant}</option>)}
                          <option value="__other">Other / custom variant</option>
                        </select>
                        {customVariant && (
                          <input className={`${inputClass} mt-2`} placeholder="Enter variant / trim" value={form.variant} onChange={(event) => set('variant', event.target.value)} />
                        )}
                      </div>
                      <div>
                        <Label required>Body Type</Label>
                        <select aria-label="Body Type" className={inputClass} value={form.bodyType} onChange={(event) => set('bodyType', event.target.value)}>
                          {BODY_TYPES.map((bodyType) => <option key={bodyType}>{bodyType}</option>)}
                        </select>
                      </div>
                      <div>
                        <Label required>Fuel Type</Label>
                        <select aria-label="Fuel Type" className={inputClass} value={form.fuelType} onChange={(event) => set('fuelType', event.target.value)}>
                          {FUEL_TYPES.map((fuel) => <option key={fuel}>{fuel}</option>)}
                        </select>
                      </div>
                      <div>
                        <Label required>Transmission</Label>
                        <select aria-label="Transmission" className={inputClass} value={form.transmission} onChange={(event) => set('transmission', event.target.value)}>
                          {TRANSMISSIONS.map((transmission) => <option key={transmission}>{transmission}</option>)}
                        </select>
                      </div>
                      <div>
                        <Label>Drivetrain</Label>
                        <select aria-label="Drivetrain" className={inputClass} value={form.drivetrain} onChange={(event) => set('drivetrain', event.target.value)}>
                          <option value="">—</option>
                          {DRIVETRAINS.map((drivetrain) => <option key={drivetrain}>{drivetrain}</option>)}
                        </select>
                      </div>
                    </div>

                    <div className="grid items-end gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
                      <div>
                        <Label>Vehicle Name (Display)</Label>
                        <input className={inputClass} readOnly value={displayName || 'Generated from year, make, model and variant'} title="Display name is generated from the year, make, model and variant" />
                      </div>
                      <div className="flex h-11 items-center gap-3 rounded-xl border border-[#DCEBD5] bg-[#F7FBF4] px-4 text-xs text-primary-muted lg:max-w-[420px]">
                        <Icon name="info" className="h-4 w-4 shrink-0 text-primary-accent" />
                        <span className="flex-1">Model, variants and colour specs auto-fill from the catalog and manufacturer lookup.</span>
                        <button type="button" className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#CFE3C6] bg-white px-2.5 py-1.5 font-semibold text-primary-text hover:border-primary-accent" onClick={() => setVariantRefresh((value) => value + 1)} disabled={!form.make || !form.model || variantLoading}>
                          <Icon name="refresh" className="h-3.5 w-3.5" /> Lookup Variants
                        </button>
                      </div>
                    </div>
                    {variantNotice && <p className="text-xs text-primary-muted">{variantNotice}</p>}

                    {/* next steps */}
                    <div className="rounded-xl bg-[#F3F8EF] p-4">
                      <p className="flex items-center gap-2 text-[13px] font-bold text-primary-text">
                        <Icon name="check" className="h-4 w-4 text-primary-accent" /> Next Steps <span className="font-normal text-primary-muted">(complete all sections)</span>
                      </p>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {[
                          { step: 2, title: 'Pricing & Variants', text: 'Add price and variant details', icon: 'rupee' as IconName },
                          { step: 3, title: 'Specifications', text: 'Engine, dimensions, etc.', icon: 'layers' as IconName },
                          { step: 4, title: 'Features', text: 'Key features & packages', icon: 'sparkle' as IconName },
                          { step: 5, title: 'Colours & Media', text: 'Colours, photos, videos', icon: 'camera' as IconName },
                        ].map((item) => (
                          <button key={item.step} type="button" onClick={() => goToStep(item.step)} className="rounded-xl border border-[#E3EEDD] bg-white px-3 py-3 text-left transition hover:border-primary-accent hover:shadow-sm">
                            <span className="flex items-center justify-between">
                              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#EAF5E3] text-primary-accent"><Icon name={item.icon} className="h-4 w-4" /></span>
                              <span className="text-[10px] font-semibold uppercase tracking-wide text-primary-muted">{completion[item.step]}</span>
                            </span>
                            <span className="mt-2 block text-[13px] font-bold text-primary-text">{item.title}</span>
                            <span className="block text-[11px] text-primary-muted">{item.text}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-5 p-5">
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <Label required>Ex-showroom Price</Label>
                        <input aria-label="Ex-showroom Price" className={inputClass} type="number" min={0} placeholder="e.g. 1765000" value={form.price} onChange={(event) => set('price', event.target.value)} />
                      </div>
                      <div>
                        <Label>Currency</Label>
                        <input className={inputClass} maxLength={3} value={form.currency} onChange={(event) => set('currency', event.target.value.toUpperCase())} />
                      </div>
                    </div>
                    <label className="flex items-start gap-2.5 rounded-xl border border-[#E3EEDD] bg-[#F7FBF4] p-3.5 text-[13px] text-primary-muted">
                      <input type="checkbox" className="mt-0.5" checked={form.priceVerified} onChange={(event) => set('priceVerified', event.target.checked)} />
                      <span>I have verified this price against the manufacturer&apos;s official price list. Unverified prices are shown to customers as indicative.</span>
                    </label>
                    <div>
                      <Label>Manufacturer page (source for specs)</Label>
                      <input className={inputClass} placeholder="https://www.skoda-auto.co.in/models/kodiaq" value={form.manufacturerUrl} onChange={(event) => set('manufacturerUrl', event.target.value)} />
                    </div>
                    <div>
                      <Label>Description</Label>
                      <textarea className={textareaClass} rows={4} placeholder="Short listing description for customers" value={form.description} onChange={(event) => set('description', event.target.value)} />
                    </div>
                    <p className="flex items-start gap-2 rounded-xl bg-[#F3F8EF] px-4 py-3 text-xs text-primary-muted">
                      <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-primary-accent" />
                      Variant pricing and price-validity dates are not stored on this vehicle record; add them as specifications in the next step if needed.
                    </p>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-5 p-5">
                    <AutoFillNote
                      loading={detailsLoading}
                      message={detailsMessage}
                      sourceUrl={detailsSource}
                      onRefresh={() => setDetailsRefresh((value) => value + 1)}
                    />
                    {SPEC_GROUPS.map((group) => (
                      <div key={group.title}>
                        <h3 className="mb-2.5 flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-primary-accent">
                          <span className="h-1.5 w-1.5 rounded-full bg-primary-accent" /> {group.title}
                        </h3>
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {group.fields.map(([key, label, hint]) => (
                            <div key={key}>
                              <span className="mb-1 block text-xs font-medium text-primary-muted">{label}</span>
                              <input
                                className={inputClass}
                                placeholder={hint}
                                value={specs[key] ?? ''}
                                onChange={(event) => setSpecs((current) => ({ ...current, [key]: event.target.value }))}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}

                    <div className="rounded-xl border border-dashed border-[#CFE3C6] p-4">
                      <p className="text-[13px] font-bold text-primary-text">Custom specifications</p>
                      <p className="mb-3 text-xs text-primary-muted">Add any extra key-value pair. Empty rows are ignored and empty specifications never reach the public site.</p>
                      <div className="space-y-2">
                        {customSpecs.map((row, index) => (
                          <div key={index} className="flex gap-2">
                            <input className={inputClass} placeholder="Specification" value={row.key} onChange={(event) => setCustomSpecs((current) => current.map((item, i) => (i === index ? { ...item, key: event.target.value } : item)))} />
                            <input className={inputClass} placeholder="Value" value={row.value} onChange={(event) => setCustomSpecs((current) => current.map((item, i) => (i === index ? { ...item, value: event.target.value } : item)))} />
                            <button type="button" aria-label="Remove specification" className="shrink-0 px-2 text-primary-muted hover:text-red-600" onClick={() => setCustomSpecs((current) => current.filter((_, i) => i !== index))}>
                              <Icon name="x" className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                        <button type="button" className={outlineBtn} onClick={() => setCustomSpecs((current) => [...current, { key: '', value: '' }])}>
                          <Icon name="plus" className="h-4 w-4" /> Add specification
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-5 p-5">
                    <AutoFillNote
                      loading={detailsLoading}
                      message={detailsMessage}
                      sourceUrl={detailsSource}
                      onRefresh={() => setDetailsRefresh((value) => value + 1)}
                    />
                    {FEATURE_GROUPS.map((group) => {
                      const allSelected = group.items.every((item) => features.includes(item));
                      return (
                        <div key={group.title}>
                          <div className="mb-2 flex items-center justify-between">
                            <h3 className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-primary-accent">
                              <span className="h-1.5 w-1.5 rounded-full bg-primary-accent" /> {group.title}
                            </h3>
                            <button
                              type="button"
                              className="text-xs font-semibold text-primary-accent hover:underline"
                              onClick={() => setFeatures((current) => allSelected ? current.filter((item) => !group.items.includes(item)) : Array.from(new Set([...current, ...group.items])))}
                            >
                              {allSelected ? 'Clear all' : 'Select all'}
                            </button>
                          </div>
                          <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                            {group.items.map((item) => (
                              <label key={item} className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-[13px] transition ${features.includes(item) ? 'border-[#9FD38C] bg-[#F2FBF0] text-primary-text' : 'border-[#E3EEDD] bg-white text-primary-muted hover:border-[#CFE3C6]'}`}>
                                <input type="checkbox" className="accent-primary-accent" checked={features.includes(item)} onChange={() => toggleFeature(item)} />
                                {item}
                              </label>
                            ))}
                          </div>
                        </div>
                      );
                    })}

                    <div className="rounded-xl border border-dashed border-[#CFE3C6] p-4">
                      <p className="text-[13px] font-bold text-primary-text">Custom features</p>
                      <div className="mt-2 flex gap-2">
                        <input className={inputClass} placeholder="e.g. ADAS Level 2" value={customFeature} onChange={(event) => setCustomFeature(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addCustomFeature(); } }} />
                        <button type="button" className={outlineBtn} onClick={addCustomFeature} disabled={!customFeature.trim()}>
                          <Icon name="plus" className="h-4 w-4" /> Add
                        </button>
                      </div>
                      {customFeatures.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {customFeatures.map((item) => (
                            <span key={item} className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAF5E3] px-2.5 py-1 text-[13px] text-primary-text">
                              {item}
                              <button type="button" aria-label={`Remove ${item}`} onClick={() => setCustomFeatures((current) => current.filter((value) => value !== item))} className="text-primary-muted hover:text-red-600"><Icon name="x" className="h-3.5 w-3.5" /></button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <Label>Interior options</Label>
                        <textarea className={textareaClass} rows={2} placeholder="One per line or comma-separated" value={form.interiorOptions} onChange={(event) => set('interiorOptions', event.target.value)} />
                      </div>
                      <div>
                        <Label>Wheel options</Label>
                        <textarea className={textareaClass} rows={2} placeholder="One per line or comma-separated" value={form.wheelOptions} onChange={(event) => set('wheelOptions', event.target.value)} />
                      </div>
                    </div>
                  </div>
                )}

                {step === 5 && (
                  <div className="space-y-5 p-5">
                    {photoMode && (
                      <div className="rounded-xl border border-[#CDE8C0] bg-[#F2FBF0] p-4">
                        <div className="flex items-start gap-2.5">
                          <Icon name="camera" className="mt-0.5 h-4 w-4 shrink-0 text-primary-accent" />
                          <div className="flex-1">
                            <p className="text-[13px] font-semibold text-primary-text">Photo Mode is on</p>
                            <p className="text-xs text-primary-muted">{photoLookup}</p>
                          </div>
                          <button type="button" className="text-xs font-semibold text-primary-accent underline" onClick={() => setManualColours((value) => !value)}>
                            {manualColours ? 'Hide manual setup' : 'Manual colour setup'}
                          </button>
                        </div>
                      </div>
                    )}

                    {photoMode && !manualColours && (
                      <>
                        {previewColour?.imageUrl ? (
                          <img key={previewColour.imageUrl} src={previewColour.imageUrl} alt={`${form.make} ${form.model} in ${previewColour.name}`} className="h-64 w-full rounded-xl bg-[#F7FBF4] object-contain sm:h-80" />
                        ) : (
                          <div className="grid h-48 w-full place-items-center rounded-xl border border-dashed border-[#CFE3C6] bg-[#F7FBF4] text-sm text-primary-muted">
                            {lookingUp ? 'Fetching manufacturer photos…' : 'Colour photos appear here after the lookup.'}
                          </div>
                        )}
                        <div className="flex flex-wrap gap-2">
                          {namedColours.map((colour, index) => (
                            <button key={`${colour.name}-${index}`} type="button" aria-pressed={selectedPhoto === index} onClick={() => setSelectedPhoto(index)} className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[13px] font-medium transition ${selectedPhoto === index ? 'border-primary-accent bg-[#EAF5E3] text-primary-text' : 'border-[#E3EEDD] bg-white text-primary-muted hover:border-[#CFE3C6]'}`}>
                              <span className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: colour.previewHex }} />
                              {colour.name}
                            </button>
                          ))}
                          {namedColours.length === 0 && !lookingUp && <span className="text-sm text-primary-muted">No colours found yet. Open manual colour setup to add them.</span>}
                        </div>
                      </>
                    )}

                    {(!photoMode || manualColours) && (
                      <div>
                        <p className="mb-3 text-xs text-primary-muted">
                          Use the manufacturer&apos;s colour name and paint code. The swatch is a rendering colour only — mark a colour verified once checked against the manufacturer list.
                        </p>
                        <div className="space-y-3">
                          {colours.map((colour, index) => (
                            <div key={index} className="grid grid-cols-12 items-end gap-2 rounded-xl border border-[#E3EEDD] p-3">
                              <div className="col-span-12 sm:col-span-3">
                                <span className="mb-1 block text-xs font-medium text-primary-muted">{index === 0 ? 'Colour name (primary)' : 'Colour name'}</span>
                                <input className={inputClass} value={colour.name} placeholder="Aurora Black Pearl" onChange={(event) => setColour(index, { name: event.target.value })} />
                              </div>
                              <div className="col-span-6 sm:col-span-2">
                                <span className="mb-1 block text-xs font-medium text-primary-muted">Paint code</span>
                                <input className={inputClass} value={colour.manufacturerPaintCode} placeholder="ABP" onChange={(event) => setColour(index, { manufacturerPaintCode: event.target.value })} />
                              </div>
                              <div className="col-span-6 sm:col-span-2">
                                <span className="mb-1 block text-xs font-medium text-primary-muted">Swatch</span>
                                <div className="flex gap-1.5">
                                  <input type="color" className="h-11 w-11 shrink-0 rounded-xl border border-[#DCEBD5] bg-white p-1" value={colour.previewHex} onChange={(event) => setColour(index, { previewHex: event.target.value })} />
                                  <input className={inputClass} value={colour.previewHex} onChange={(event) => setColour(index, { previewHex: event.target.value })} />
                                </div>
                              </div>
                              <div className="col-span-6 sm:col-span-2">
                                <span className="mb-1 block text-xs font-medium text-primary-muted">Finish</span>
                                <select className={inputClass} value={colour.finish} onChange={(event) => setColour(index, { finish: event.target.value as Finish })}>
                                  {FINISHES.map((finish) => <option key={finish.value} value={finish.value}>{finish.label}</option>)}
                                </select>
                              </div>
                              <div className="col-span-6 sm:col-span-2">
                                <label className="flex h-11 items-center gap-2 text-xs text-primary-muted">
                                  <input type="checkbox" className="accent-primary-accent" checked={colour.availabilityStatus === 'AVAILABLE'} onChange={(event) => setColour(index, { availabilityStatus: event.target.checked ? 'AVAILABLE' : 'UNVERIFIED' })} />
                                  Verified colour
                                </label>
                              </div>
                              <div className="col-span-12 sm:col-span-1">
                                <button type="button" className="h-11 w-full text-xs font-semibold text-red-600 disabled:opacity-30" disabled={colours.length === 1} onClick={() => setColours((current) => current.filter((_, i) => i !== index))}>
                                  Remove
                                </button>
                              </div>
                              {photoMode && (
                                <div className="col-span-12">
                                  <span className="mb-1 block text-xs font-medium text-primary-muted">Colour photo URL</span>
                                  <input type="url" className={inputClass} placeholder="https://manufacturer.example/car-blue.png" value={colour.imageUrl ?? ''} onChange={(event) => setColour(index, { imageUrl: event.target.value })} />
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                        <button type="button" className={`${outlineBtn} mt-3`} onClick={() => setColours((current) => [...current, emptyColour()])} disabled={colours.length >= 24}>
                          <Icon name="plus" className="h-4 w-4" /> Add colour
                        </button>
                      </div>
                    )}

                    <div className="rounded-xl border border-[#E3EEDD] p-4">
                      <p className="text-[13px] font-bold text-primary-text">Reference images (optional)</p>
                      <p className="mb-2 text-xs text-primary-muted">Up to 6 official press photos. Used internally to help preview generation and never shown to customers as vehicle photos.</p>
                      <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="text-sm" onChange={(event) => setReferenceImages(Array.from(event.target.files ?? []).slice(0, 6))} />
                      {referenceImages.length > 0 && <p className="mt-1 text-xs text-primary-muted">{referenceImages.length} image(s) selected</p>}
                    </div>
                  </div>
                )}

                {step === 6 && (
                  <div className="space-y-5 p-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-xl bg-[#F7FBF4] p-4">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-primary-muted">Vehicle</p>
                        <p className="mt-1 font-heading text-lg font-bold text-primary-text">{displayName || '—'}</p>
                        <p className="text-sm text-primary-muted">{[form.bodyType, form.fuelType, form.transmission, form.drivetrain].filter(Boolean).join(' · ')}</p>
                        <p className="mt-1 text-sm text-primary-muted">{form.market === 'Other market' ? form.marketOther : form.market}</p>
                      </div>
                      <div className="rounded-xl bg-[#F7FBF4] p-4">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-primary-muted">Price</p>
                        <p className="mt-1 font-heading text-lg font-bold text-primary-text">{Number(form.price) > 0 ? formatInr(Number(form.price)) : 'Not set'}</p>
                        <p className="text-sm text-primary-muted">{form.currency} · {form.priceVerified ? 'Verified against manufacturer list' : 'Indicative (unverified)'}</p>
                      </div>
                      <div className="rounded-xl bg-[#F7FBF4] p-4">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-primary-muted">Registration State</p>
                        <p className="mt-1 text-sm text-primary-text">{registrationState === 'TN' ? 'TN — Tamil Nadu' : registrationState === 'PY' ? 'PY — Puducherry' : 'BH — Bharat series'}</p>
                        <p className="mt-2 text-[11px] font-bold uppercase tracking-wide text-primary-muted">Specifications</p>
                        <p className="text-sm text-primary-text">{specCount ? `${specCount} filled` : 'None added'}</p>
                      </div>
                      <div className="rounded-xl bg-[#F7FBF4] p-4">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-primary-muted">Features</p>
                        <p className="mt-1 text-sm text-primary-text">{selectedFeatures.length ? `${selectedFeatures.length} selected` : 'None selected'}</p>
                        <p className="mt-2 text-[11px] font-bold uppercase tracking-wide text-primary-muted">Colours</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          {namedColours.slice(0, 8).map((colour) => (
                            <span key={colour.name} title={colour.name} className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: colour.previewHex }} />
                          ))}
                          <span className="text-sm text-primary-text">{namedColours.length} colour{namedColours.length === 1 ? '' : 's'}</span>
                        </div>
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#CDE8C0] bg-[#F2FBF0] px-4 py-3 text-[13px] text-primary-text">
                      <strong>Nothing goes live yet.</strong> The vehicle is saved as <em>Draft (Unpublished)</em> and staff can review and publish it from inventory.
                    </div>
                  </div>
                )}

                {/* footer */}
                <div className="flex flex-wrap items-center gap-2.5 border-t border-[#EDF4E8] px-5 py-4">
                  <Link href="/admin/vehicles" className={outlineBtn}>Cancel</Link>
                  {step > 1 && (
                    <button type="button" className={outlineBtn} onClick={() => setStep((current) => current - 1)}>
                      <Icon name="left" className="h-4 w-4" /> Back
                    </button>
                  )}
                  <span className="flex-1" />
                  {step < 6 && (
                    <button type="button" className={outlineBtn} onClick={() => goToStep(step + 1)}>
                      Continue <Icon name="right" className="h-4 w-4" />
                    </button>
                  )}
                  <button type="button" className={outlineBtn} disabled={!!busy} onClick={() => void submit('draft')}>
                    <Icon name="save" className="h-4 w-4" /> Save as Draft
                  </button>
                  <button type="button" className={darkBtn} disabled={!!busy} onClick={() => void submit('review')}>
                    {busy || 'Save & Review'} <Icon name="right" className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            </div>

            {/* preview rail */}
            <aside className="min-w-0 space-y-4 xl:sticky xl:top-[88px]">
              <Card className="overflow-hidden">
                <div className="flex items-center justify-between gap-2 border-b border-[#EDF4E8] px-4 py-3">
                  <p className="flex items-center gap-2 text-[15px] font-bold text-primary-text"><Icon name="eye" className="h-4 w-4 text-primary-accent" /> Vehicle Preview</p>
                  <span className="rounded-full bg-[#FFF4DF] px-2.5 py-0.5 text-[11px] font-bold text-[#9A6400]">Draft</span>
                </div>
                <div className="aspect-[4/3] w-full bg-gradient-to-b from-[#EAF5E3] to-[#F7FBF4]">
                  {previewColour?.imageUrl ? (
                    <img src={previewColour.imageUrl} alt={`${form.make} ${form.model}`} className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full place-items-center text-primary-muted">
                      <div className="text-center">
                        <Icon name="car" className="mx-auto h-12 w-12 text-[#B9D3AE]" />
                        <p className="mt-2 text-xs">{photoMode ? 'Manufacturer photo appears after lookup' : 'No photo (manual colours)'}</p>
                      </div>
                    </div>
                  )}
                </div>
                <div className="space-y-3 p-4">
                  <div>
                    <p className="font-heading text-lg font-bold text-primary-text">{displayName || 'Year Make Model Variant'}</p>
                    <p className="text-xs text-primary-muted">{[form.bodyType, form.fuelType, form.transmission, specs.seatingCapacity ? `${specs.seatingCapacity} Seater` : '—'].filter(Boolean).join(' | ')}</p>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-[#F7FBF4] px-2 py-2.5 text-center">
                      <Icon name="rupee" className="mx-auto h-4 w-4 text-primary-accent" />
                      <p className="mt-1 text-[10px] font-semibold uppercase text-primary-muted">Price</p>
                      <p className="truncate text-[12px] font-bold text-primary-text">{Number(form.price) > 0 ? formatInr(Number(form.price)) : '—'}</p>
                    </div>
                    <div className="rounded-xl bg-[#F7FBF4] px-2 py-2.5 text-center">
                      <Icon name="camera" className="mx-auto h-4 w-4 text-primary-accent" />
                      <p className="mt-1 text-[10px] font-semibold uppercase text-primary-muted">Photos</p>
                      <p className="truncate text-[12px] font-bold text-primary-text">{photoMode ? (namedColours.filter((colour) => colour.imageUrl).length ? `${namedColours.filter((colour) => colour.imageUrl).length} fetched` : lookingUp ? 'Fetching…' : 'Auto fetch') : 'Manual'}</p>
                    </div>
                    <div className="rounded-xl bg-[#F7FBF4] px-2 py-2.5 text-center">
                      <Icon name="check" className="mx-auto h-4 w-4 text-primary-accent" />
                      <p className="mt-1 text-[10px] font-semibold uppercase text-primary-muted">Status</p>
                      <p className="text-[12px] font-bold text-primary-text">Draft</p>
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-4">
                <p className="flex items-center gap-2 text-[15px] font-bold text-primary-text"><Icon name="sheet" className="h-4 w-4 text-primary-accent" /> Excel Product Sheet (XLSX)</p>
                <p className="mt-1 text-xs text-primary-muted">Bulk add or update vehicles using your product sheet. New cars stay unpublished until review.</p>
                <div className="mt-3 rounded-xl border border-[#E3EEDD] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-primary-muted">Expected columns (sample)</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {['Make', 'Model', 'Variant', 'Year', 'BodyType', 'Fuel', 'Transmission', 'ExShowroomPrice', 'ColourName', 'ColourImageURL', 'EngineCC', 'PowerPS'].map((column) => (
                      <span key={column} className="rounded-md bg-[#F3F8EF] px-1.5 py-0.5 text-[10px] font-medium text-primary-text">{column}</span>
                    ))}
                    <span className="rounded-md bg-[#F3F8EF] px-1.5 py-0.5 text-[10px] font-medium text-primary-muted">…</span>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className={outlineBtn} onClick={() => void downloadTemplate()}>
                    <Icon name="download" className="h-4 w-4" /> Download Excel Template
                  </button>
                  <button type="button" className="inline-flex h-10 items-center text-xs font-semibold text-primary-accent underline" onClick={() => setMode('excel')}>
                    Import from Excel
                  </button>
                </div>
              </Card>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}

/* ─────────────────────────── Excel mode panel ─────────────────────────── */

function ExcelMode({ file, setFile, bodyType, setBodyType, sync, setSync, busy, notice, error, results, onImport, onTemplate }: {
  file: File | null;
  setFile: (file: File | null) => void;
  bodyType: string;
  setBodyType: (bodyType: string) => void;
  sync: boolean;
  setSync: (sync: boolean) => void;
  busy: boolean;
  notice: string;
  error: string;
  results: ImportResult[];
  onImport: () => void;
  onTemplate: () => void;
}) {
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-4">
        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" /> {error}
          </div>
        )}
        {notice && (
          <div role="status" className="flex items-start gap-2 rounded-xl border border-[#CDE8C0] bg-[#F2FBF0] px-4 py-3 text-sm text-primary-text">
            <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-primary-accent" /> {notice}
          </div>
        )}

        <Card>
          <header className="flex items-center gap-3 border-b border-[#EDF4E8] px-5 py-4">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#EAF5E3] text-primary-accent"><Icon name="sheet" /></span>
            <div>
              <h2 className="font-heading text-lg font-bold text-primary-text">Import from Excel (XLSX)</h2>
              <p className="text-[13px] text-primary-muted">Upload your product sheet. Rows are matched by headers, so column order can vary.</p>
            </div>
          </header>
          <div className="space-y-4 p-5">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CFE3C6] bg-[#FBFDF9] px-4 py-8 text-center transition hover:border-primary-accent">
              <Icon name="sheet" className="h-8 w-8 text-primary-accent" />
              <span className="mt-2 text-sm font-semibold text-primary-text">{file ? file.name : 'Choose or drop an .xlsx product sheet'}</span>
              <span className="mt-0.5 text-xs text-primary-muted">{file ? `${(file.size / 1024).toFixed(0)} KB selected` : 'Excel workbook (.xlsx), up to 10 MB'}</span>
              <input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Body style for these cars</Label>
                <select className={inputClass} value={bodyType} onChange={(event) => setBodyType(event.target.value)}>
                  {BODY_TYPES.map((option) => <option key={option}>{option}</option>)}
                </select>
              </div>
              <label className="flex items-start gap-2.5 self-end rounded-xl border border-[#E3EEDD] bg-[#F7FBF4] p-3 text-[13px] text-primary-muted">
                <input type="checkbox" className="mt-0.5" checked={sync} onChange={(event) => setSync(event.target.checked)} />
                Update matching vehicles in inventory (same make, model, variant and year).
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button type="button" className={darkBtn} onClick={onImport} disabled={!file || busy}>
                {busy ? 'Importing…' : 'Upload & Import'} <Icon name="right" className="h-4 w-4" />
              </button>
              <button type="button" className={outlineBtn} onClick={onTemplate}>
                <Icon name="download" className="h-4 w-4" /> Download Excel Template
              </button>
              <Link href="/admin/price-list" className="text-xs font-semibold text-primary-accent underline">Open full price list</Link>
            </div>
          </div>
        </Card>

        {results.length > 0 && (
          <Card>
            <div className="flex items-center justify-between border-b border-[#EDF4E8] px-5 py-3">
              <h2 className="font-heading text-base font-bold text-primary-text">Import results</h2>
              <span className="text-xs text-primary-muted">{results.length} row{results.length === 1 ? '' : 's'}</span>
            </div>
            <div className="max-h-96 overflow-auto">
              <table className="w-full min-w-[620px] text-left text-[13px]">
                <thead className="sticky top-0 bg-[#F7FBF4] text-[11px] uppercase tracking-wide text-primary-muted">
                  <tr>
                    <th className="px-4 py-2 font-semibold">Row</th>
                    <th className="px-4 py-2 font-semibold">Vehicle</th>
                    <th className="px-4 py-2 font-semibold">Status</th>
                    <th className="px-4 py-2 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF4E8]">
                  {results.map((result, index) => (
                    <tr key={`${result.sheet}-${result.row}-${index}`}>
                      <td className="px-4 py-2 text-primary-muted">{result.row}</td>
                      <td className="px-4 py-2 font-medium text-primary-text">{[result.make, result.model, result.variant].filter(Boolean).join(' ')}</td>
                      <td className="px-4 py-2">
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${result.status === 'created' ? 'bg-[#EAF5E3] text-primary-accent' : result.status === 'updated' ? 'bg-[#E8F1FF] text-[#25549A]' : 'bg-[#FFF4DF] text-[#9A6400]'}`}>{result.status}</span>
                      </td>
                      <td className="px-4 py-2 text-xs text-primary-muted">
                        {result.error || (result.vehicleId ? (
                          <Link href={`/admin/vehicles/pipeline?id=${encodeURIComponent(result.vehicleId)}`} className="font-semibold text-primary-accent underline">
                            Review details
                          </Link>
                        ) : '—')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <aside className="min-w-0 space-y-4">
        <Card className="p-4">
          <p className="flex items-center gap-2 text-[15px] font-bold text-primary-text"><Icon name="sheet" className="h-4 w-4 text-primary-accent" /> Expected columns</p>
          <p className="mt-1 text-xs text-primary-muted">Columns are matched by header name. These are the headers the importer reads today:</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {['Make', 'Model', 'Variant', 'Year', 'Fuel', 'Transmission', 'Colour', 'REGISTRATION', 'STOCK', 'EX-SHOWROOM PRICE', 'TCS 1%', 'INSURANCE premium 1+3', 'INSURANCE premium 3+3', 'REGISTRATION PY/BH/TN', 'TEMP CHARGES', 'FAST TAG', 'EXTENDED WARRANTY', 'ACCESSORIES', 'TRANSPORT CHARGES', 'AFFIDAVIT'].map((column) => (
              <span key={column} className="rounded-md bg-[#F3F8EF] px-1.5 py-0.5 text-[10px] font-medium text-primary-text">{column}</span>
            ))}
          </div>
          <button type="button" className={`${outlineBtn} mt-3 w-full`} onClick={onTemplate}>
            <Icon name="download" className="h-4 w-4" /> Download Template
          </button>
        </Card>
        <Card className="p-4">
          <p className="text-[13px] font-bold text-primary-text">How import works</p>
          <ol className="mt-2 space-y-1.5 text-xs text-primary-muted">
            <li>1. Download the template and fill one vehicle/variant per row.</li>
            <li>2. Upload the sheet and pick the body style for those cars.</li>
            <li>3. Matching cars are updated; new cars are created as drafts.</li>
            <li>4. Review every imported car: specifications, features and colour photos fill automatically from manufacturer data, then publish.</li>
          </ol>
        </Card>
      </aside>
    </div>
  );
}
