'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { VNotice, VPageHeader, vBtnGhost } from '@/components/vendor/vendor-ui';
import { VendorVehicleForm } from '@/components/vendor/VendorVehicleForm';

export default function VendorEditVehiclePage() {
  return (
    <Suspense fallback={<p className="text-sm text-white/45">Loading vehicle…</p>}>
      <EditVehicleContent />
    </Suspense>
  );
}

function EditVehicleContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id') ?? '';

  return (
    <div>
      <VPageHeader
        title="Edit Vehicle"
        description="Update the details or photos and save. Saving resubmits the vehicle to the Master Admin team for approval."
        actions={<Link href="/vendor/vehicles" className={vBtnGhost}>← My Vehicles</Link>}
      />
      {id ? <VendorVehicleForm vehicleId={id} /> : <VNotice tone="error">No vehicle selected. Open a vehicle from My Vehicles.</VNotice>}
    </div>
  );
}
