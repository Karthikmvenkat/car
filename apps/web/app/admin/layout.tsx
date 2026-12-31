'use client';
import { BrandLogo } from '@/components/layout/BrandLogo';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api-client';
import { canManageSales, isStaffRole } from '@/lib/admin-auth';

type IconName =
  | 'grid'
  | 'car'
  | 'tag'
  | 'users'
  | 'mail'
  | 'file'
  | 'star'
  | 'layout'
  | 'settings'
  | 'chevron'
  | 'bell'
  | 'menu'
  | 'close'
  | 'logout'
  | 'external'
  | 'briefcase';

type NavChild = { href: string; label: string };
type NavItem = { href: string; label: string; icon: IconName; children?: NavChild[] };

const NAV_ITEMS: NavItem[] = [
  { href: '/admin', label: 'Dashboard', icon: 'grid' },
  {
    href: '/admin/vehicles',
    label: 'Cars',
    icon: 'car',
    children: [
      { href: '/admin/vehicles', label: 'Vehicle Inventory' },
      { href: '/admin/vehicles/new', label: 'Add Vehicle' },
      { href: '/admin/price-list', label: 'Price List' },
    ],
  },
  { href: '/admin/brands', label: 'Brands', icon: 'tag' },
  {
    href: '/admin/vendors',
    label: 'Vendors',
    icon: 'briefcase',
    children: [
      { href: '/admin/vendors', label: 'Vendor Management' },
      { href: '/admin/vendor-vehicles', label: 'Vehicle Verification' },
    ],
  },
  { href: '/admin/users', label: 'Users', icon: 'users' },
  {
    href: '/admin/enquiries',
    label: 'Inquiries',
    icon: 'mail',
    children: [
      { href: '/admin/enquiries', label: 'Enquiries' },
      { href: '/admin/quotations', label: 'Quotation Requests' },
      { href: '/admin/customers', label: 'Customers' },
    ],
  },
  { href: '/admin/testimonials', label: 'Reviews', icon: 'star' },
  {
    href: '/admin/content',
    label: 'Content',
    icon: 'layout',
    children: [
      { href: '/admin/content', label: 'Homepage' },
      { href: '/admin/showcase', label: 'Body Type Photos' },
      { href: '/admin/faqs', label: 'FAQs' },
    ],
  },
  { href: '/admin/settings', label: 'Settings', icon: 'settings' },
];

const PAGE_TITLES: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/vehicles': 'Cars',
  '/admin/vehicles/new': 'Add Vehicle',
  '/admin/vehicles/pipeline': 'Vehicle Review',
  '/admin/price-list': 'Price List',
  '/admin/brands': 'Brands',
  '/admin/vendors': 'Vendor Management',
  '/admin/vendor-vehicles': 'Vehicle Verification',
  '/admin/enquiries': 'Inquiries',
  '/admin/quotations': 'Quotation Requests',
  '/admin/customers': 'Customers',
  '/admin/bookings': 'Test Drives',
  '/admin/content': 'Content',
  '/admin/testimonials': 'Reviews',
  '/admin/faqs': 'FAQs',
  '/admin/users': 'Users',
  '/admin/settings': 'Settings',
};

function pageTitle(pathname: string | null) {
  if (!pathname) return 'Dashboard';
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  const match = Object.keys(PAGE_TITLES)
    .filter((href) => href !== '/admin' && pathname.startsWith(href + '/'))
    .sort((a, b) => b.length - a.length)[0];
  if (match) return PAGE_TITLES[match];
  const last = pathname.split('/').filter(Boolean).pop();
  return last ? last.replace(/-/g, ' ') : 'Dashboard';
}

function roleLabel(role?: string | null) {
  const map: Record<string, string> = {
    SUPER_ADMIN: 'Super Admin',
    ADMIN: 'Administrator',
    INVENTORY_MANAGER: 'Inventory Manager',
    SALES_MANAGER: 'Sales Manager',
    CONTENT_EDITOR: 'Content Editor',
    ANALYST: 'Analyst',
  };
  return role ? map[role] || role.replace(/_/g, ' ') : '';
}

type NotifItem = {
  id: string;
  kind: 'enquiry' | 'quotation';
  title: string;
  who: string;
  detail: string;
  createdAt: string;
  href: string;
};

function timeAgo(iso: string) {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return '';
  const seconds = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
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
  switch (name) {
    case 'grid':
      return (
        <svg {...common}>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
        </svg>
      );
    case 'car':
      return (
        <svg {...common}>
          <path d="M5 17h14M4.5 17a2 2 0 0 1-1.6-3.2l1.4-2.9 1.8-4.1A2 2 0 0 1 7.9 5.6h8.2a2 2 0 0 1 1.8 1.2l1.8 4.1 1.4 2.9A2 2 0 0 1 19.5 17" />
          <path d="M4.5 17v1.5a.5.5 0 0 0 .5.5h2a.5.5 0 0 0 .5-.5V17m9.5 0v1.5a.5.5 0 0 0 .5.5h2a.5.5 0 0 0 .5-.5V17M4.9 12h14.2" />
          <circle cx="7.5" cy="14.5" r=".8" fill="currentColor" stroke="none" />
          <circle cx="16.5" cy="14.5" r=".8" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'tag':
      return (
        <svg {...common}>
          <path d="M7 7h.01M7 3h5a2 2 0 0 1 1.4.6l7 7a2 2 0 0 1 0 2.8l-7 7a2 2 0 0 1-2.8 0l-7-7A2 2 0 0 1 3 12V7a4 4 0 0 1 4-4Z" />
        </svg>
      );
    case 'users':
      return (
        <svg {...common}>
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
        </svg>
      );
    case 'briefcase':
      return (
        <svg {...common}>
          <rect x="3" y="7" width="18" height="13" rx="2" />
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18" />
        </svg>
      );
    case 'mail':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3.5 7 7.6 5a1.6 1.6 0 0 0 1.8 0l7.6-5" />
        </svg>
      );
    case 'file':
      return (
        <svg {...common}>
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
          <path d="M14 3v5h5M9 13h6M9 17h6" />
        </svg>
      );
    case 'star':
      return (
        <svg {...common}>
          <path d="m12 3 2.7 5.5 6 .9-4.4 4.3 1 6-5.3-2.8-5.3 2.8 1-6L3.3 9.4l6-.9L12 3Z" />
        </svg>
      );
    case 'layout':
      return (
        <svg {...common}>
          <rect x="3" y="3.5" width="18" height="17" rx="2" />
          <path d="M3 9h18M9 20.5v-11" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.14.6.66 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
      );
    case 'chevron':
      return (
        <svg {...common}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case 'bell':
      return (
        <svg {...common}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8" />
          <path d="M10.3 20a2 2 0 0 0 3.4 0" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...common}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      );
    case 'close':
      return (
        <svg {...common}>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      );
    case 'logout':
      return (
        <svg {...common}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
        </svg>
      );
    case 'external':
      return (
        <svg {...common}>
          <path d="M14 3h7v7M21 3l-9 9M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" />
        </svg>
      );
    default:
      return null;
  }
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, token, isLoading, logout } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [leadRows, setLeadRows] = useState<Array<{ kind: 'enquiry' | 'quotation'; createdAt: string }>>([]);
  const [seen, setSeen] = useState({ enquiries: 0, quotations: 0 });
  const [notifications, setNotifications] = useState<NotifItem[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifLoading, setNotifLoading] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const [desktop, setDesktop] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const update = () => {
      setDesktop(media.matches);
      if (media.matches) setIsSidebarOpen(false);
    };
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  // Open the submenu that owns the current page.
  useEffect(() => {
    if (!pathname) return;
    setOpenGroups((current) => {
      const next = new Set(current);
      for (const item of NAV_ITEMS) {
        if (item.children?.some((child) => pathname === child.href || pathname.startsWith(child.href + '/'))) {
          next.add(item.label);
        }
      }
      return [...next];
    });
  }, [pathname]);

  useEffect(() => {
    if (!isSidebarOpen || desktop) return;
    const panel = sidebarRef.current;
    const previous = document.activeElement as HTMLElement | null;
    const focusable = () => Array.from(panel?.querySelectorAll<HTMLElement>('a[href],button:not([disabled])') ?? []);
    focusable()[0]?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsSidebarOpen(false);
      }
      if (e.key === 'Tab') {
        const items = focusable();
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('keydown', key);
      queueMicrotask(() => {
        if (menuButtonRef.current?.isConnected) menuButtonRef.current.focus();
        else previous?.focus();
      });
    };
  }, [isSidebarOpen, desktop]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: MouseEvent) => {
      if (!userMenuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', escape);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!notifOpen) return;
    const close = (event: MouseEvent) => {
      if (!notifRef.current?.contains(event.target as Node)) setNotifOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', escape);
    };
  }, [notifOpen]);

  const isLogin = pathname === '/admin/login';
  const allowed = !!user && isStaffRole(user.role);
  const manager = ['SUPER_ADMIN', 'ADMIN'].includes(user?.role ?? '');
  const inventory = ['SUPER_ADMIN', 'ADMIN', 'INVENTORY_MANAGER'].includes(user?.role ?? '');
  const sales = canManageSales(user?.role);

  useEffect(() => {
    sidebarRef.current?.toggleAttribute('inert', !desktop && !isSidebarOpen);
    contentRef.current?.toggleAttribute('inert', !desktop && isSidebarOpen);
  }, [desktop, isSidebarOpen, allowed]);

  useEffect(() => {
    if (isLogin || isLoading || allowed) return;
    const next = typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/admin';
    router.replace(`/admin/login?next=${encodeURIComponent(next)}`);
  }, [isLogin, isLoading, allowed, router]);

  // A section's badge counts the leads that arrived since staff last opened it.
  useEffect(() => {
    setSeen({
      enquiries: Number(localStorage.getItem('admin-seen-enquiries') ?? 0),
      quotations: Number(localStorage.getItem('admin-seen-quotations') ?? 0),
    });
  }, []);
  useEffect(() => {
    if (!token) return;
    const section =
      pathname === '/admin/enquiries'
        ? 'enquiries'
        : pathname === '/admin/quotations'
          ? 'quotations'
          : '';
    if (!section) return;
    const now = Date.now();
    localStorage.setItem('admin-seen-' + section, String(now));
    setSeen((current) => ({ ...current, [section]: now }));
  }, [pathname, token]);
  const enquiryUnseen = leadRows.filter(
    (row) => row.kind === 'enquiry' && Date.parse(row.createdAt) > seen.enquiries,
  ).length;
  const quotationUnseen = leadRows.filter(
    (row) => row.kind === 'quotation' && Date.parse(row.createdAt) > seen.quotations,
  ).length;
  const inquiryCount = enquiryUnseen + quotationUnseen;

  // Live lead badge + the individual notifications behind the top-bar bell.
  useEffect(() => {
    if (!token || !sales) return;
    let active = true;
    if (notifications.length === 0) setNotifLoading(true);
    Promise.allSettled([
      api.get<
        Array<{
          id: string;
          name?: string | null;
          email?: string | null;
          message?: string | null;
          status?: string;
          createdAt: string;
          vehicle?: { year?: number; brand?: { name?: string }; model?: { name?: string } } | null;
          user?: { name?: string | null; email?: string | null } | null;
        }>
      >('/enquiries', token),
      api.get<{
        total: number;
        items: Array<{
          id: string;
          email?: string | null;
          phone?: string | null;
          createdAt: string;
          registrationState?: string | null;
          vehicleSnapshot?: { title?: string; variant?: string; colour?: string } | null;
        }>;
      }>('/quotations?limit=50&status=NEW', token),
    ]).then(([enquiries, quotations]) => {
      if (!active) return;
      const items: NotifItem[] = [];
      const rows: Array<{ kind: 'enquiry' | 'quotation'; createdAt: string }> = [];
      if (enquiries.status === 'fulfilled') {
        const fresh = enquiries.value.filter((row) => row.status === 'NEW');
        for (const row of fresh) {
          rows.push({ kind: 'enquiry', createdAt: row.createdAt });
          const vehicle = row.vehicle;
          const title =
            vehicle?.brand?.name && vehicle?.model?.name
              ? [vehicle.brand.name, vehicle.model.name, vehicle.year].filter(Boolean).join(' ')
              : 'General enquiry';
          items.push({
            id: `enquiry-${row.id}`,
            kind: 'enquiry',
            title,
            who: row.name || row.user?.name || row.email || row.user?.email || 'Website visitor',
            detail: row.message?.trim() || row.email || '',
            createdAt: row.createdAt,
            href: '/admin/enquiries',
          });
        }
      }
      if (quotations.status === 'fulfilled') {
        for (const row of quotations.value.items ?? []) {
          const snapshot = row.vehicleSnapshot;
          rows.push({ kind: 'quotation', createdAt: row.createdAt });
          items.push({
            id: `quotation-${row.id}`,
            kind: 'quotation',
            title: snapshot?.title || 'Quotation request',
            who: row.email || row.phone || 'Website visitor',
            detail: [snapshot?.variant, snapshot?.colour, row.registrationState ? `Reg. ${row.registrationState}` : '']
              .filter(Boolean)
              .join(' · '),
            createdAt: row.createdAt,
            href: '/admin/quotations',
          });
        }
      }
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setNotifications(items);
      setLeadRows(rows);
      setNotifLoading(false);
    });
    return () => {
      active = false;
    };
  }, [token, sales, pathname]);

  if (isLogin) return <>{children}</>;

  if (!allowed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F8F2]">
        <p className="text-sm text-primary-muted">{isLoading ? 'Checking your session…' : 'Redirecting to admin login…'}</p>
      </div>
    );
  }

  const matches = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname === href || !!pathname?.startsWith(href + '/'));

  const visibleNav = NAV_ITEMS.map((item) => {
    if (item.label === 'Users' && !manager) return null;
    if (item.label === 'Inquiries') {
      if (!sales) return null;
      return {
        ...item,
        children: item.children?.filter((child) =>
          child.href === '/admin/customers' ? manager : child.href === '/admin/quotations' ? sales : true,
        ),
      };
    }
    if (item.label === 'Cars') {
      return {
        ...item,
        children: item.children?.filter((child) =>
          child.href === '/admin/price-list' ? inventory : true,
        ),
      };
    }
    if (item.label === 'Vendors') {
      const children = item.children?.filter((child) =>
        child.href === '/admin/vendors' ? manager : inventory,
      );
      if (!children?.length) return null;
      return { ...item, children };
    }
    return item;
  }).filter(Boolean) as NavItem[];

  const initials =
    user.name
      ?.split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'A';

  const toggleGroup = (label: string) =>
    setOpenGroups((current) => (current.includes(label) ? current.filter((entry) => entry !== label) : [...current, label]));

  return (
    <div className="carpal-admin min-h-screen bg-[#F4F8F2]">
      {isSidebarOpen && (
        <div className="fixed inset-0 z-40 bg-[#061C10]/60 backdrop-blur-[2px] lg:hidden" onClick={() => setIsSidebarOpen(false)} />
      )}

      <aside
        ref={sidebarRef}
        id="admin-sidebar"
        role={!desktop && isSidebarOpen ? 'dialog' : undefined}
        aria-modal={!desktop && isSidebarOpen ? true : undefined}
        aria-label="Admin navigation"
        aria-hidden={!desktop && !isSidebarOpen ? true : undefined}
        className={cn(
          'admin-sidebar fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col bg-[#0B3320] text-white transition-transform duration-300 lg:translate-x-0',
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-start justify-between gap-3 px-6 pb-6 pt-7">
          <div className="min-w-0">
            <BrandLogo tone="light" imgClassName="h-auto w-[190px] max-w-full object-contain" />
            <p className="mt-1 pl-0.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/55">Admin Panel</p>
          </div>
          <button
            type="button"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close admin navigation"
            onClick={() => setIsSidebarOpen(false)}
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>

        <nav className="admin-nav flex-1 overflow-y-auto px-4 pb-6" aria-label="Admin sections">
          <ul className="space-y-1">
            {visibleNav.map((item) => {
              const hasChildren = !!item.children?.length;
              const groupActive = hasChildren ? item.children!.some((child) => matches(child.href)) : false;
              const active = !hasChildren && matches(item.href);
              const expanded = openGroups.includes(item.label) || groupActive;

              if (!hasChildren) {
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setIsSidebarOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'group flex items-center gap-3.5 rounded-xl px-4 py-3 text-sm font-medium transition-colors',
                        active
                          ? 'bg-lime font-semibold text-[#0B3320] shadow-[0_10px_25px_-12px_rgba(200,255,25,0.65)]'
                          : 'text-white/75 hover:bg-white/[0.07] hover:text-white',
                      )}
                    >
                      <Icon name={item.icon} className={cn('h-5 w-5 shrink-0', active ? 'text-[#0B3320]' : 'text-white/70 group-hover:text-lime')} />
                      <span className="flex-1">{item.label}</span>
                      {item.label === 'Inquiries' && inquiryCount > 0 && (
                        <span
                          className={cn(
                            'grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold',
                            active ? 'bg-[#0B3320] text-lime' : 'bg-lime text-[#0B3320]',
                          )}
                        >
                          {inquiryCount > 99 ? '99+' : inquiryCount}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              }

              return (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() => toggleGroup(item.label)}
                    aria-expanded={expanded}
                    className={cn(
                      'group flex w-full items-center gap-3.5 rounded-xl px-4 py-3 text-left text-sm font-medium transition-colors',
                      groupActive || (expanded && item.label === 'Inquiries')
                        ? 'bg-white/[0.06] text-white'
                        : 'text-white/75 hover:bg-white/[0.07] hover:text-white',
                    )}
                  >
                    <Icon name={item.icon} className={cn('h-5 w-5 shrink-0', groupActive ? 'text-lime' : 'text-white/70 group-hover:text-lime')} />
                    <span className="flex-1">{item.label}</span>
                    {item.label === 'Inquiries' && inquiryCount > 0 && (
                      <span className="grid h-5 min-w-5 place-items-center rounded-full bg-lime px-1.5 text-[11px] font-bold text-[#0B3320]">
                        {inquiryCount > 99 ? '99+' : inquiryCount}
                      </span>
                    )}
                    <Icon name="chevron" className={cn('h-4 w-4 shrink-0 text-white/50 transition-transform', expanded && 'rotate-180')} />
                  </button>
                  {expanded && (
                    <ul className="mt-1 space-y-0.5 pb-1 pl-[3.4rem] pr-2">
                      {item.children!.map((child) => {
                        const childActive = pathname === child.href;
                        return (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              onClick={() => setIsSidebarOpen(false)}
                              aria-current={childActive ? 'page' : undefined}
                              className={cn(
                                'flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] transition-colors',
                                childActive ? 'bg-white/[0.08] font-semibold text-lime' : 'text-white/60 hover:bg-white/[0.06] hover:text-white',
                              )}
                            >
                              <span className={cn('h-1 w-1 rounded-full', childActive ? 'bg-lime' : 'bg-white/30')} />
                              <span className="flex-1">{child.label}</span>
                              {child.href === '/admin/enquiries' && enquiryUnseen > 0 && (
                                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-lime px-1.5 text-[11px] font-bold text-[#0B3320]">
                                  {enquiryUnseen > 99 ? '99+' : enquiryUnseen}
                                </span>
                              )}
                              {child.href === '/admin/quotations' && quotationUnseen > 0 && (
                                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-lime px-1.5 text-[11px] font-bold text-[#0B3320]">
                                  {quotationUnseen > 99 ? '99+' : quotationUnseen}
                                </span>
                              )}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="admin-sidebar-art relative mt-auto shrink-0 overflow-hidden">
          <img
            src="/images/home/hero.webp"
            alt=""
            className="h-44 w-full object-cover object-[62%_center] opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B3320] via-[#0B3320]/45 to-[#0B3320]/5" />
          <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#0B3320] to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-lime/80">PrimeDrive4U</p>
            <p className="mt-1 text-[11px] text-white/55">Premium cars, managed end to end.</p>
          </div>
        </div>
      </aside>

      <div ref={contentRef} className="flex min-h-screen min-w-0 flex-col lg:pl-[272px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-4 border-b border-[#E5EDE3] bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-xl text-primary-text hover:bg-[#F0F5EE] lg:hidden"
              ref={menuButtonRef}
              aria-label="Open admin navigation"
              aria-expanded={isSidebarOpen}
              aria-controls="admin-sidebar"
            >
              <Icon name="menu" />
            </button>
            <h1 className="truncate font-heading text-lg font-bold tracking-tight text-primary-text sm:text-xl">
              {pageTitle(pathname)}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {sales && (
              <>
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => setNotifOpen((open) => !open)}
                    aria-haspopup="dialog"
                    aria-expanded={notifOpen}
                    className={cn(
                      'relative grid h-10 w-10 place-items-center rounded-xl text-primary-muted transition-colors hover:bg-[#F0F5EE] hover:text-primary-text',
                      notifOpen && 'bg-[#F0F5EE] text-primary-text',
                    )}
                    aria-label={inquiryCount > 0 ? `${inquiryCount} new notifications` : 'Notifications'}
                  >
                    <Icon name="bell" className="h-5 w-5" />
                    {inquiryCount > 0 && (
                      <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#1F6B3A] px-1 text-[9px] font-bold leading-none text-lime ring-2 ring-white">
                        {inquiryCount > 9 ? '9+' : inquiryCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div
                      role="dialog"
                      aria-label="Notifications"
                      className="fixed left-4 right-4 top-[80px] z-50 overflow-hidden rounded-2xl border border-[#E5EDE3] bg-white shadow-[0_18px_50px_-20px_rgba(11,51,32,0.45)] sm:absolute sm:left-auto sm:right-0 sm:top-[calc(100%+8px)] sm:w-[360px]"
                    >
                      <div className="flex items-center justify-between gap-3 border-b border-[#EEF3EC] px-4 py-3">
                        <div className="min-w-0">
                          <p className="font-heading text-sm font-bold text-primary-text">Notifications</p>
                          <p className="truncate text-[11px] text-primary-muted">
                            {notifications.filter((n) => n.kind === 'enquiry').length} enquiries ·{' '}
                            {notifications.filter((n) => n.kind === 'quotation').length} quotation requests
                          </p>
                        </div>
                        {inquiryCount > 0 && (
                          <span className="grid h-6 min-w-6 shrink-0 place-items-center rounded-full bg-[#DDF3C4] px-2 text-xs font-bold text-[#1F6B3A]">
                            {inquiryCount > 99 ? '99+' : inquiryCount}
                          </span>
                        )}
                      </div>

                      {notifLoading ? (
                        <div className="px-4 py-10 text-center text-xs text-primary-muted">Loading notifications…</div>
                      ) : notifications.length === 0 ? (
                        <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                          <span className="grid h-12 w-12 place-items-center rounded-full bg-[#F0F5EE] text-[#1F6B3A]">
                            <Icon name="bell" className="h-5 w-5" />
                          </span>
                          <p className="text-sm font-semibold text-primary-text">You&apos;re all caught up</p>
                          <p className="max-w-[230px] text-xs text-primary-muted">
                            New enquiries and quotation requests will appear here.
                          </p>
                        </div>
                      ) : (
                        <div className="notif-list max-h-[min(420px,60vh)] overflow-y-auto p-1.5">
                          {notifications.map((item) => (
                            <Link
                              key={item.id}
                              href={item.href}
                              onClick={() => setNotifOpen(false)}
                              className="group flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-[#F4F8F2]"
                            >
                              <span
                                className={cn(
                                  'mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg',
                                  item.kind === 'enquiry' ? 'bg-[#DDF3C4] text-[#1F6B3A]' : 'bg-[#0B3320] text-lime',
                                )}
                              >
                                <Icon name={item.kind === 'enquiry' ? 'mail' : 'file'} className="h-4 w-4" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex items-baseline justify-between gap-2">
                                  <span className="truncate text-[13px] font-semibold text-primary-text">{item.title}</span>
                                  <span className="shrink-0 text-[10px] font-medium text-primary-muted">{timeAgo(item.createdAt)}</span>
                                </span>
                                <span className="mt-1 flex items-center gap-1.5">
                                  <span
                                    className={cn(
                                      'shrink-0 rounded px-1.5 py-px text-[9px] font-bold uppercase tracking-wide',
                                      item.kind === 'enquiry' ? 'bg-[#E7F3DC] text-[#1F6B3A]' : 'bg-[#DDF3C4] text-[#0B3320]',
                                    )}
                                  >
                                    {item.kind === 'enquiry' ? 'Enquiry' : 'Quotation'}
                                  </span>
                                  <span className="truncate text-xs font-medium text-primary-text">{item.who}</span>
                                </span>
                                {item.detail && (
                                  <span className="mt-0.5 block truncate text-[11px] text-primary-muted">{item.detail}</span>
                                )}
                              </span>
                            </Link>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 border-t border-[#EEF3EC] bg-[#F7FAF5] px-4 py-2.5">
                        <Link
                          href="/admin/enquiries"
                          onClick={() => setNotifOpen(false)}
                          className="text-xs font-semibold text-[#1F6B3A] transition-colors hover:text-[#0B3320]"
                        >
                          All enquiries
                        </Link>
                        <Link
                          href="/admin/quotations"
                          onClick={() => setNotifOpen(false)}
                          className="text-xs font-semibold text-[#1F6B3A] transition-colors hover:text-[#0B3320]"
                        >
                          Quotation requests
                        </Link>
                      </div>
                    </div>
                  )}
                </div>

                <span className="hidden h-8 w-px bg-[#E5EDE3] sm:block" />
              </>
            )}

            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="flex items-center gap-2.5 rounded-xl p-1.5 pr-2 transition-colors hover:bg-[#F0F5EE] sm:pr-3"
              >
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#DDF3C4] text-sm font-bold text-[#1F6B3A] ring-2 ring-white">
                  {initials}
                </span>
                <span className="hidden text-left leading-tight sm:block">
                  <span className="block max-w-[150px] truncate text-[13px] font-semibold text-primary-text">{user.name}</span>
                  <span className="block text-[11px] text-primary-muted">{roleLabel(user.role)}</span>
                </span>
                <Icon name="chevron" className={cn('hidden h-4 w-4 text-primary-muted transition-transform sm:block', menuOpen && 'rotate-180')} />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%+8px)] w-56 overflow-hidden rounded-2xl border border-[#E5EDE3] bg-white p-1.5 shadow-[0_18px_50px_-20px_rgba(11,51,32,0.45)]"
                >
                  <div className="px-3 py-2">
                    <p className="truncate text-sm font-semibold text-primary-text">{user.name}</p>
                    <p className="truncate text-xs text-primary-muted">{user.email}</p>
                  </div>
                  <div className="my-1 h-px bg-[#EDF2EB]" />
                  <Link
                    href="/"
                    role="menuitem"
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-primary-text hover:bg-[#F4F8F2]"
                    onClick={() => setMenuOpen(false)}
                  >
                    <Icon name="external" className="h-4 w-4 text-primary-muted" />
                    View site
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                      router.replace('/admin/login');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                  >
                    <Icon name="logout" className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">{children}</div>
      </div>
    </div>
  );
}
