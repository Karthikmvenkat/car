'use client';
import { useSiteBranding } from '@/contexts/SiteBrandingContext';

const defaultLogos = {
  dark: '/branding/primedrive-logo-dark.png',
  light: '/branding/primedrive-logo-light.png',
};

export function BrandLogo({
  className = '',
  imgClassName = 'h-6 w-auto max-w-full object-contain sm:h-7 lg:h-8',
  compact = false,
  tone = 'dark',
}: {
  className?: string;
  imgClassName?: string;
  compact?: boolean;
  tone?: 'dark' | 'light';
}) {
  const branding = useSiteBranding();
  const name = branding.siteName || 'PrimeDrive4U';
  const usesDefaultBrand = !branding.hasIcon && name === 'PrimeDrive4U';

  if (usesDefaultBrand) {
    return (
      <span className={`inline-flex min-w-0 items-center ${className}`}>
        <img
          src={tone === 'light' ? defaultLogos.light : defaultLogos.dark}
          alt={compact ? '' : name}
          width={1400}
          height={142}
          className={imgClassName}
        />
      </span>
    );
  }

  const [first, ...rest] = name.split(' ');

  return (
    <span className={`inline-flex min-w-0 items-center gap-2.5 ${className}`}>
      <img
        src={branding.iconUrl}
        alt=""
        width={36}
        height={36}
        className="h-9 w-9 shrink-0 object-contain"
      />
      {!compact && (
        <span className="font-heading text-xl font-extrabold leading-none tracking-tight sm:text-[1.35rem]">
          {first}
          {rest.length > 0 && (
            <span className={tone === 'light' ? 'text-lime' : 'text-primary-accent'}>
              {' '}
              {rest.join(' ')}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
