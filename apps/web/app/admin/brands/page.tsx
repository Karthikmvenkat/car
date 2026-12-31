'use client';
import { FormEvent, useState } from 'react';
import { AdminRecords } from '@/components/configurator/AdminRecords';
import { VehicleBrandSelection } from '@/components/admin/VehicleBrandSelection';
import { BrandVisibility } from '@/components/admin/BrandVisibility';
import { useAuth } from '@/contexts/AuthContext';
import { canManageConfigurator } from '@/lib/admin-auth';
import { api } from '@/lib/api-client';
export default function Page() {
  const { token, user } = useAuth();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  async function addBrand(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || busy) return;
    const trimmed = name.trim().replace(/\s+/g, ' ');
    const slug = trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (!slug) {
      setError('Enter a brand name containing letters or numbers.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await api.post('/brands', { name: trimmed, slug }, token);
      setName('');
      setRevision((value) => value + 1);
      setNotice(
        `${trimmed} added. Choose it in “Choose brands for Add Car” and save to enable it in Add Car.`,
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not add brand.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6">
      {canManageConfigurator(user?.role) && (
        <form onSubmit={addBrand} className="surface p-5 space-y-3">
          <h2 className="text-xl font-semibold">Add brand</h2>
          <div className="flex flex-wrap items-end gap-3">
            <label className="block text-sm">
              Brand name
              <input
                className="block p-3 border rounded-xl mt-2"
                required
                maxLength={60}
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={busy}
              />
            </label>
            <button
              type="submit"
              className="btn-primary"
              disabled={busy || !name.trim()}
            >
              {busy ? 'Adding…' : 'Add brand'}
            </button>
          </div>
          {error && (
            <p role="alert" className="text-red-700">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="text-green-700">
              {notice}
            </p>
          )}
        </form>
      )}
      <BrandVisibility key={`visibility-${revision}`} />
      <VehicleBrandSelection key={`selection-${revision}`} />
      <AdminRecords exportList="brands"
        key={`records-${revision}`}
        title="Brands & models"
        endpoint="/brands"
      />
    </div>
  );
}
