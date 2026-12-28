'use client';

import Link from 'next/link';
import { VPageHeader, vBtnGhost } from '@/components/vendor/vendor-ui';
import { VendorVehicleForm } from '@/components/vendor/VendorVehicleForm';

export default function VendorAddVehiclePage() {
  return (
    <div>
      <VPageHeader
        title="Add Vehicle"
        description="Add your vehicle details and photos. The vehicle is submitted to the Master Admin team for verification before it goes live on PrimeDrive4U."
        actions={<Link href="/vendor/vehicles" className={vBtnGhost}>← My Vehicles</Link>}
      />
      <VendorVehicleForm />
    </div>
  );
}
