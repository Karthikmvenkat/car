'use client';
import { useLocations } from '@/contexts/LocationContext';
import { useRouter } from 'next/navigation';
export function LocationPicker() {
  const router = useRouter();
  const { locations, selectedId, loading, error, select } = useLocations();
  return (
    <div
      className="flex shrink-0 items-center gap-1 rounded-lg bg-primary-bg px-2 py-2 w-32 sm:w-40"
      title={error || 'Choose where to find your car'}
    >
      <svg
        aria-hidden="true"
        width="18"
        height="22"
        viewBox="0 0 24 24"
        fill="currentColor"
        className="shrink-0 text-primary-accent"
      >
        <path d="M12 2a8 8 0 0 0-8 8c0 6 8 13 8 13s8-7 8-13a8 8 0 0 0-8-8Zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z" />
      </svg>
      <select
        aria-label="Your location"
        className="w-full min-w-0 bg-transparent font-semibold text-xs sm:text-sm text-primary-text cursor-pointer"
        value={selectedId}
        disabled={loading || !!error}
        onChange={(event) => {
          select(event.target.value);
          if (window.location.pathname === '/vehicles') {
            const params = new URLSearchParams(window.location.search);
            if (params.has('page')) {
              params.delete('page');
              router.replace('/vehicles' + (params.size ? '?' + params.toString() : ''));
            }
          }
        }}
      >
        <option value="">
          {loading ? 'Loading…' : error ? 'Unavailable' : 'All locations'}
        </option>
        {locations.map((location) => (
          <option key={location.id} value={location.id}>
            {location.name}
          </option>
        ))}
      </select>
    </div>
  );
}
