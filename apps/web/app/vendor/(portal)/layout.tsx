'use client';

import { ReactNode, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { VendorAuthProvider, useVendorAuth } from '@/components/vendor/VendorAuthContext';
import { cn } from '@/lib/utils';

type PortalIcon = 'car' | 'plus' | 'check' | 'price' | 'logout' | 'menu' | 'close';

const NAV_ITEMS: { href: string; label: string; icon: PortalIcon }[] = [
  { href: '/vendor/vehicles/new', label: 'Add Vehicle', icon: 'plus' },
  { href: '/vendor/approval-status', label: 'Vehicle Acceptance Status', icon: 'check' },
  { href: '/vendor/vehicles', label: 'Stock List', icon: 'car' },
  { href: '/vendor/price-list', label: 'Dealer Price List', icon: 'price' },
];

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === '/vendor/vehicles') return pathname === '/vendor/vehicles' || pathname === '/vendor/vehicles/edit';
  if (href === '/vendor/vehicles/new') return pathname === '/vendor/vehicles/new';
  return pathname === href || pathname.startsWith(href + '/');
}

function PortalIcon({ name, className = 'h-[18px] w-[18px]' }: { name: PortalIcon; className?: string }) {
  const common = {
    className,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (name) {
    case 'car':
      return (
        <svg {...common}>
          <path d="M5 17h14M3 13l2-5.5A2 2 0 0 1 6.9 6h10.2a2 2 0 0 1 1.9 1.5L21 13v4h-3M6 17H3v-4" />
          <circle cx="7.5" cy="17" r="2" />
          <circle cx="16.5" cy="17" r="2" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common}>
          <path d="M12 3 4.5 6v5.5c0 4.4 3 8.1 7.5 9.5 4.5-1.4 7.5-5.1 7.5-9.5V6L12 3Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'price':
      return (
        <svg {...common}>
          <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H13l7 7-6.5 6.5L6.5 12A2.5 2.5 0 0 1 4 9.5v-2Z" />
          <circle cx="8.5" cy="9.5" r="1.2" />
        </svg>
      );
    case 'logout':
      return (
        <svg {...common}>
          <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3" />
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
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      );
    default:
      return null;
  }
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, logout } = useVendorAuth();

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-5 pt-6">
        <Link href="/vendor" onClick={onNavigate} className="inline-flex text-white" aria-label="Vendor dashboard">
          <BrandLogo tone="light" />
        </Link>
        {session && (
          <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3">
            <p className="truncate text-sm font-semibold text-white">{session.vendor.businessName}</p>
            <p className="mt-0.5 font-mono text-[11px] text-white/45">{session.vendor.registrationId}</p>
          </div>
        )}
      </div>

      <nav aria-label="Vendor portal" className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors',
                active
                  ? 'bg-lime text-black'
                  : 'text-white/65 hover:bg-white/[0.06] hover:text-white',
              )}
            >
              <PortalIcon name={item.icon} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => {
            logout();
            router.replace('/vendor/login');
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white/65 transition-colors hover:bg-[#E10600]/15 hover:text-white"
        >
          <PortalIcon name="logout" />
          Logout
        </button>
      </div>
    </div>
  );
}

function PortalChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, loading } = useVendorAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!loading && !session) router.replace('/vendor/login');
  }, [loading, session, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070807] text-sm text-white/50">
        Loading your vendor dashboard…
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070807] text-sm text-white/50">
        Redirecting to vendor login…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070807] text-white">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-white/10 bg-[#0b0c0b] lg:block">
        <SidebarContent />
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#0b0c0b]/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/vendor" className="inline-flex text-white" aria-label="Vendor dashboard">
          <BrandLogo tone="light" />
        </Link>
        <button
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((value) => !value)}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 text-white"
        >
          <PortalIcon name={menuOpen ? 'close' : 'menu'} className="h-5 w-5" />
        </button>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-white/10 bg-[#0b0c0b] shadow-2xl">
            <SidebarContent onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

export default function VendorPortalLayout({ children }: { children: ReactNode }) {
  return (
    <VendorAuthProvider>
      <PortalChrome>{children}</PortalChrome>
    </VendorAuthProvider>
  );
}
