'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function VendorPortalIndexPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/vendor/vehicles');
  }, [router]);

  return <p className="py-10 text-center text-sm text-white/50">Opening your stock list…</p>;
}
