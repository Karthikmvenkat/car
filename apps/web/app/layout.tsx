import type { Metadata } from 'next';
import { Inter, Manrope } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { AuthProvider } from '@/contexts/AuthContext';
import { FavoritesProvider } from '@/contexts/FavoritesContext';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { LocationProvider } from '@/contexts/LocationContext';
import { SiteBrandingProvider } from '@/contexts/SiteBrandingContext';

const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const SITE_URL = 'https://primedrive4u.com';
const SITE_DESCRIPTION =
  'Discover the right car with transparent pricing, thoughtful guidance and a better buying experience.';

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'PrimeDrive4U',
  url: SITE_URL,
  logo: `${SITE_URL}/branding/seo/icon-512.png`,
  image: `${SITE_URL}/branding/seo/og-image.jpg`,
  description: SITE_DESCRIPTION,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  icons: {
    icon: [
      { url: '/branding/primedrive-icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: '32x32', type: 'image/x-icon' },
      { url: '/branding/seo/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/branding/seo/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  manifest: '/manifest.webmanifest',
  title: {
    default: 'PrimeDrive4U — Your Automotive Partner',
    template: '%s | PrimeDrive4U',
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: 'PrimeDrive4U',
    title: 'PrimeDrive4U — Your Automotive Partner',
    description: SITE_DESCRIPTION,
    images: [
      {
        url: '/branding/seo/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'PrimeDrive4U logo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PrimeDrive4U — Your Automotive Partner',
    description: SITE_DESCRIPTION,
    images: ['/branding/seo/og-image.jpg'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${manrope.variable}`}>
      <body className="min-h-screen bg-primary-bg text-primary-text font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <GoogleOAuthProvider clientId={googleClientId}>
          <AuthProvider>
            <SiteBrandingProvider><LocationProvider>
            <FavoritesProvider>
              <Navbar />
              <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] bg-white p-3 rounded-lg">Skip to content</a>
              <main tabIndex={-1} id="main-content" className="min-h-screen">{children}</main>
              <Footer />
            </FavoritesProvider>
            </LocationProvider></SiteBrandingProvider>
          </AuthProvider>
        </GoogleOAuthProvider>
      </body>
    </html>
  );
}
