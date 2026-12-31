'use client';
import Link from 'next/link';
import { BrandLogo } from './BrandLogo';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useFavorites } from '@/contexts/FavoritesContext';
import { useSiteBranding } from '@/contexts/SiteBrandingContext';
import { isStaffRole } from '@/lib/admin-auth';
import { isVendorPortalPath } from '@/lib/vendor-auth';
import { cn } from '@/lib/utils';

const links = [
  { href: '/', label: 'Home' },
  { href: '/vehicles', label: 'Cars' },
  { href: '/#demo-cars', label: 'Demo Cars' },
  { href: '/compare', label: 'Compare' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

function HeartIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

export function Navbar() {
  const branding = useSiteBranding();
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { count } = useFavorites();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        document.querySelector<HTMLButtonElement>('[aria-controls="mobile-navigation"]')?.focus();
      }
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [open]);

  if (pathname?.startsWith('/admin') || isVendorPortalPath(pathname)) return null;

  const active = (href: string) =>
    href.includes('#') ? false : href === '/' ? pathname === '/' : !!pathname?.startsWith(href);
  const transparent = pathname === '/' && !scrolled && !open;

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 border-b backdrop-blur transition-[background-color,box-shadow,border-color] duration-300',
        transparent
          ? 'border-transparent bg-transparent text-white'
          : 'border-primary-border bg-white/95 text-primary-text shadow-[0_18px_40px_-32px_rgba(11,46,26,0.55)]',
      )}
    >
      <nav
        aria-label="Main navigation"
        className="container-main flex h-[var(--header-height)] items-center justify-between gap-3 sm:gap-5"
      >
        <Link href="/" aria-label={`${branding.siteName} home`} className="shrink-0">
          <BrandLogo tone={transparent ? 'light' : 'dark'} />
        </Link>

        <div className="hidden items-center gap-0.5 lg:flex xl:gap-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active(link.href) ? 'page' : undefined}
              className={cn(
                'whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold transition-colors duration-200 xl:px-4',
                active(link.href)
                  ? 'bg-lime text-primary-dark shadow-sm'
                  : transparent
                    ? 'text-white/80 hover:bg-white/10 hover:text-white'
                    : 'text-primary-text/75 hover:bg-primary-surface hover:text-primary-accent',
              )}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-2 lg:flex xl:gap-3">
          <Link
            href="/vendors"
            className={cn(
              'hidden whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold transition-colors xl:inline-flex',
              transparent
                ? 'text-white/80 hover:bg-white/10 hover:text-white'
                : 'text-primary-text/75 hover:bg-primary-surface hover:text-primary-accent',
            )}
          >
            Become a Vendor
          </Link>
          <Link
            href="/favorites"
            className={cn(
              'relative flex h-11 w-11 items-center justify-center rounded-full border transition-colors',
              transparent
                ? 'border-white/30 text-white hover:border-white/60 hover:bg-white/10'
                : 'border-primary-border text-primary-text hover:border-moss hover:bg-primary-surface hover:text-primary-accent',
            )}
            aria-label={`Saved cars${count ? `, ${count} saved` : ''}`}
          >
            <HeartIcon filled={count > 0} />
            {count > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-moss px-1 text-[10px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>
          {user ? (
            <details className="relative">
              <summary
                className={cn(
                  'list-none whitespace-nowrap text-sm [&::-webkit-details-marker]:hidden',
                  transparent ? 'btn-outline-light !px-5' : 'btn-primary !px-5',
                )}
              >
                My account
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              <div className="surface absolute right-0 top-full mt-3 w-56 p-2 text-primary-text shadow-xl">
                <Link href="/profile" className="block rounded-lg px-4 py-3 text-sm hover:bg-primary-surface">
                  My profile
                </Link>
                <Link href="/favorites" className="block rounded-lg px-4 py-3 text-sm hover:bg-primary-surface">
                  Saved cars
                </Link>
                {isStaffRole(user.role) && (
                  <Link href="/admin" className="block rounded-lg px-4 py-3 text-sm hover:bg-primary-surface">
                    Admin dashboard
                  </Link>
                )}
                <button
                  className="w-full rounded-lg px-4 py-3 text-left text-sm hover:bg-primary-surface"
                  onClick={() => {
                    logout();
                    router.push('/');
                  }}
                >
                  Sign out
                </button>
              </div>
            </details>
          ) : (
            <Link
              href="/signin"
              className={cn('whitespace-nowrap text-sm !px-5', transparent ? 'btn-outline-light' : 'btn-secondary')}
            >
              Sign In
            </Link>
          )}
        </div>

        <button
          type="button"
          aria-expanded={open}
          aria-controls="mobile-navigation"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(!open)}
          className={cn(
            'flex h-11 w-11 items-center justify-center rounded-xl border text-lg lg:hidden',
            transparent ? 'border-white/30 text-white' : 'border-primary-border text-primary-text',
          )}
        >
          {open ? '✕' : '☰'}
        </button>
      </nav>

      {open && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="motion-menu max-h-[calc(100dvh-var(--header-height))] space-y-1 overflow-y-auto border-t border-primary-border bg-white px-4 py-5 lg:hidden"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'block rounded-xl px-4 py-3 font-semibold',
                active(link.href)
                  ? 'bg-lime text-primary-dark'
                  : 'text-primary-text hover:bg-primary-surface',
              )}
            >
              {link.label}
            </Link>
          ))}
          <Link href="/favorites" className="block rounded-xl px-4 py-3 font-semibold hover:bg-primary-surface">
            Saved vehicles ({count})
          </Link>
          <Link href="/vendors" className="block rounded-xl px-4 py-3 font-semibold hover:bg-primary-surface">
            Become a Vendor
          </Link>
          <Link href="/vendor/login" className="block rounded-xl px-4 py-3 font-semibold hover:bg-primary-surface">
            Vendor Login
          </Link>
          <Link href={user ? '/profile' : '/signin'} className="btn-primary mt-2 w-full">
            {user ? 'My account' : 'Sign In'}
          </Link>
          {user && (
            <>
              {isStaffRole(user.role) && (
                <Link href="/admin" className="block px-4 py-3 font-semibold hover:bg-primary-surface">
                  Admin dashboard
                </Link>
              )}
              <button
                className="block w-full px-4 py-3 text-left font-semibold hover:bg-primary-surface"
                onClick={() => {
                  logout();
                  setOpen(false);
                  router.push('/');
                }}
              >
                Sign out
              </button>
            </>
          )}
        </nav>
      )}
    </header>
  );
}
