'use client';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useSiteBranding, SiteBranding } from '@/contexts/SiteBrandingContext';
import { api, API_URL } from '@/lib/api-client';

export function SiteBrandingSettings() {
  const { token, user } = useAuth();
  const branding = useSiteBranding();
  const allowed = !!user && ['ADMIN', 'SUPER_ADMIN'].includes(user.role);
  const [form, setForm] = useState<SiteBranding | null>(null);
  const [iconDataUrl, setIconDataUrl] = useState<string | undefined>();
  const [busy, setBusy] = useState(false),
    [photoBusy, setPhotoBusy] = useState(false);
  const [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  const reader = useRef<FileReader | null>(null);
  const loadId = useRef(0);
  const reload = async () => {
    if (!token || !allowed) return;
    const id = ++loadId.current;
    setBusy(true);
    setError('');
    setNotice('');
    reader.current?.abort();
    setPhotoBusy(false);
    try {
      const saved = await api.get<SiteBranding>('/site-branding');
      if (id === loadId.current) {
        setForm(saved);
        setIconDataUrl(undefined);
      }
    } catch (cause) {
      if (id === loadId.current)
        setError(
          cause instanceof Error ? cause.message : 'Could not load branding.',
        );
    } finally {
      if (id === loadId.current) setBusy(false);
    }
  };
  useEffect(() => {
    void reload();
    return () => {
      loadId.current++;
      reader.current?.abort();
    };
  }, [token, allowed]);
  if (!allowed)
    return (
      <p className="text-sm text-primary-muted">
        Only administrators can change site branding.
      </p>
    );
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!token || !form || busy || photoBusy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const saved = await api.post<SiteBranding>(
        '/site-branding',
        {
          siteName: form.siteName,
          websiteTitle: form.websiteTitle,
          adminTitle: form.adminTitle,
          expectedVersion: form.version,
          ...(iconDataUrl !== undefined ? { iconDataUrl } : {}),
        },
        token,
      );
      setForm(saved);
      setIconDataUrl(undefined);
      branding.updateBranding(saved);
      setNotice(
        'Branding saved. Website and admin titles and icons are updated.',
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not save branding.',
      );
    } finally {
      setBusy(false);
    }
  }
  const preview =
    iconDataUrl === undefined
      ? form?.hasIcon
        ? `${API_URL}/site-branding/icon?v=${form.version}`
        : '/branding/primedrive-icon.svg'
      : iconDataUrl || '/branding/primedrive-icon.svg';
  return (
    <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
      <div className="flex justify-between items-center gap-3">
        <div>
          <h2 className="text-lg font-semibold">
            Website &amp; admin branding
          </h2>
          <p className="text-sm text-primary-muted mt-2">
            Save the site name, browser tab titles and icon for the website and
            admin panel.
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary"
          disabled={busy || photoBusy}
          onClick={() => void reload()}
        >
          Reload branding
        </button>
      </div>
      {form && (
        <form onSubmit={save} className="space-y-5">
          <div className="grid md:grid-cols-2 gap-5">
            {(
              [
                ['siteName', 'Site name', 60],
                ['websiteTitle', 'Website tab title', 120],
                ['adminTitle', 'Admin tab title', 120],
              ] as const
            ).map(([key, label, max]) => (
              <label key={key} className="block text-sm font-medium">
                {label}
                <input
                  aria-label={label}
                  required
                  maxLength={max}
                  disabled={busy}
                  value={form[key]}
                  onChange={(event) =>
                    setForm({ ...form, [key]: event.target.value })
                  }
                  className="block w-full border border-primary-border rounded-lg p-3 mt-2"
                />
              </label>
            ))}
          </div>
          <div className="flex items-center gap-4">
            <img
              src={preview}
              alt="Brand icon preview"
              width={64}
              height={64}
              className="w-16 h-16 rounded-xl object-contain border border-primary-border"
            />
            <div>
              <label className="block text-sm font-medium">
                Website and admin icon
                <input
                  aria-label="Website and admin icon"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={busy || photoBusy}
                  className="block mt-2 text-sm max-w-full"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    if (
                      !['image/png', 'image/jpeg', 'image/webp'].includes(
                        file.type,
                      ) ||
                      file.size > 512 * 1024
                    ) {
                      setError('Choose a PNG, JPEG or WebP icon up to 512 KB.');
                      event.target.value = '';
                      return;
                    }
                    reader.current?.abort();
                    const next = new FileReader();
                    reader.current = next;
                    setPhotoBusy(true);
                    setError('');
                    next.onload = () => {
                      setIconDataUrl(String(next.result));
                      setPhotoBusy(false);
                    };
                    next.onerror = () => {
                      setError('Could not read the icon.');
                      setPhotoBusy(false);
                    };
                    next.onabort = () => setPhotoBusy(false);
                    next.readAsDataURL(file);
                  }}
                />
              </label>
              <p className="text-xs text-primary-muted mt-2">
                A square image works best. Maximum 512 KB; converted to a safe
                PNG.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy || photoBusy}
            className="btn-secondary"
            onClick={() => setIconDataUrl('')}
          >
            Use default icon
          </button>
          <p className="text-xs text-primary-muted">
          Browser tab changes are immediate. Search and social previews continue
          to use the published site metadata.
          </p>
          <button
            type="submit"
            disabled={busy || photoBusy}
            className="btn-primary disabled:opacity-50"
          >
            {busy ? 'Saving…' : photoBusy ? 'Reading icon…' : 'Save branding'}
          </button>
        </form>
      )}
      {busy && !form && <p>Loading branding…</p>}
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
    </section>
  );
}
