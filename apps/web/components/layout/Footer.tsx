'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { BrandLogo } from './BrandLogo';
import { useSiteBranding } from '@/contexts/SiteBrandingContext';
import { usePublishedVehicles } from '@/lib/use-published-vehicles';
import { isVendorPortalPath } from '@/lib/vendor-auth';

const quickLinks = [
  ['Home', '/'],
  ['Cars', '/vehicles'],
  ['Compare', '/compare'],
  ['About Us', '/about'],
  ['Contact', '/contact'],
  ['Become a Vendor', '/vendors'],
];

const supportLinks = [
  ['FAQs', '/faq'],
  ['Terms & Conditions', '/terms'],
  ['Privacy Policy', '/privacy'],
  ['How It Works', '/how-it-works'],
  ['Contact Support', '/contact'],
  ['Vendor Login', '/vendor/login'],
];

export function Footer() {
  const branding = useSiteBranding();
  const path = usePathname();
  const { vehicles } = usePublishedVehicles();
  const [email, setEmail] = useState('');

  if (path?.startsWith('/admin') || isVendorPortalPath(path)) return null;

  const brandCounts = new Map<string, number>();
  for (const vehicle of vehicles) {
    brandCounts.set(vehicle.make, (brandCounts.get(vehicle.make) || 0) + 1);
  }
  const popularBrands = [...brandCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5)
    .map(([brand]) => brand);

  return (
    <footer className="bg-forest text-white">
      <div className="container-main pb-8 pt-14">
        <div className="grid gap-10 pb-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_0.9fr_0.9fr_0.9fr_1.5fr] lg:gap-8">
          <div>
            <Link href="/" aria-label={`${branding.siteName} home`} className="inline-flex text-white">
              <BrandLogo tone="light" />
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-6 text-white/65">
              Your trusted platform to find, compare, and buy the perfect car.
            </p>
            <Link
              href="/contact"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-lime hover:text-lime-300"
            >
              chakraassociates.pdy@gmail.com
              <span aria-hidden="true">↗</span>
            </Link>
          </div>

          <nav aria-label="Quick links">
            <h3 className="text-sm font-bold text-white">Quick Links</h3>
            <ul className="mt-4 space-y-2.5">
              {quickLinks.map(([label, href]) => (
                <li key={href}>
                  <Link className="text-sm text-white/65 transition-colors hover:text-lime" href={href}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Popular brands">
            <h3 className="text-sm font-bold text-white">Popular Brands</h3>
            <ul className="mt-4 space-y-2.5">
              {popularBrands.map((brand) => (
                <li key={brand}>
                  <Link
                    className="text-sm text-white/65 transition-colors hover:text-lime"
                    href={`/vehicles?make=${encodeURIComponent(brand)}`}
                  >
                    {brand}
                  </Link>
                </li>
              ))}
              <li>
                <Link className="text-sm text-white/65 transition-colors hover:text-lime" href="/vehicles">
                  View All Brands
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label="Support">
            <h3 className="text-sm font-bold text-white">Support</h3>
            <ul className="mt-4 space-y-2.5">
              {supportLinks.map(([label, href]) => (
                <li key={href}>
                  <Link className="text-sm text-white/65 transition-colors hover:text-lime" href={href}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h3 className="text-sm font-bold text-white">Stay Updated</h3>
            <p className="mt-4 max-w-xs text-sm leading-6 text-white/65">
              Get the latest car updates, offers and new arrivals straight to your inbox.
            </p>
            <form
              className="mt-4 flex overflow-hidden rounded-xl border border-white/20 bg-white/5 focus-within:border-lime/60"
              onSubmit={(event) => {
                event.preventDefault();
                if (!email) return;
                const subject = encodeURIComponent('Newsletter signup');
                const body = encodeURIComponent(`Please add ${email} to the ${branding.siteName} updates list.`);
                window.location.href = `mailto:chakraassociates.pdy@gmail.com?subject=${subject}&body=${body}`;
              }}
            >
              <label htmlFor="footer-email" className="sr-only">
                Email address
              </label>
              <input
                id="footer-email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your email"
                className="h-12 w-full min-w-0 bg-transparent px-4 text-sm text-white placeholder:text-white/45 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send newsletter signup by email"
                className="flex w-14 shrink-0 items-center justify-center bg-lime text-primary-dark transition-colors hover:bg-lime-300"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            </form>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {branding.siteName}. All rights reserved.</p>
          <div className="flex flex-wrap gap-6">
            <Link className="hover:text-white" href="/privacy">Privacy policy</Link>
            <Link className="hover:text-white" href="/terms">Terms of use</Link>
            <Link className="hover:text-white" href="/contact">Get in touch</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
