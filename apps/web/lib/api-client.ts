const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:4000/api`
    : 'http://localhost:4000/api');

/**
 * Runtime override: the deployed site can point its API at a new address
 * without a rebuild by serving /api-config.json ({"api": "https://host/api"}).
 * Loaded once per page load with a cache-buster query so CDN caches don't
 * hold the old value; any failure falls back to the build-time API_URL.
 */
let runtimeBase: string | undefined;
let runtimeBasePromise: Promise<string> | null = null;

function resolveApiBase(): Promise<string> {
  if (runtimeBasePromise) return runtimeBasePromise;
  runtimeBasePromise = (typeof window === 'undefined'
    ? Promise.resolve(null)
    : fetch(`/api-config.json?t=${Date.now()}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json().catch(() => null) : null))
        .catch(() => null)
  ).then((cfg) => {
    const override =
      cfg && typeof cfg.api === 'string' ? cfg.api.trim() : '';
    const base = override || API_URL;
    runtimeBase = base;
    return base;
  });
  return runtimeBasePromise;
}

/**
 * Uploaded images are served by the API under /uploads. Resolve them against
 * the API origin unless an explicit asset/CDN base is configured.
 */
function assetBase(): string {
  if (process.env.NEXT_PUBLIC_ASSET_BASE_URL)
    return process.env.NEXT_PUBLIC_ASSET_BASE_URL.replace(/\/$/, '');
  const base = runtimeBase ?? API_URL;
  if (/^https?:\/\//i.test(base)) return new URL(base).origin;
  return '';
}

export function assetUrl(path?: string | null): string | null {
  if (!path) return null;
  if (/^(https?:|blob:|data:)/i.test(path)) return path;
  const base = assetBase();
  return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
}

interface ApiOptions extends RequestInit {
  token?: string;
}

class ApiError extends Error {
  constructor(
    public status: number,
    public data: any
  ) {
    const msg = data?.message;
    super(Array.isArray(msg) ? msg.join('; ') : msg || 'API request failed');
    this.name = 'ApiError';
  }
}

async function apiCall<T = any>(
  endpoint: string,
  options: ApiOptions = {}
): Promise<T> {
  const { token, ...fetchOptions } = options;

  const headers = new Headers(options.headers as Record<string, string>);
  // Let the browser set the multipart boundary for FormData bodies.
  if (!(fetchOptions.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const base = await resolveApiBase();
  const response = await fetch(`${base}${endpoint}`, {
    ...fetchOptions,
    headers,
  });  const text = await response.text();
  let data: any = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text.slice(0, 300) };
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, data || { message: response.statusText });
  }

  return data as T;
}

export const api = {
  get: <T = any>(endpoint: string, token?: string) =>
    apiCall<T>(endpoint, { method: 'GET', token }),

  post: <T = any>(endpoint: string, body?: any, token?: string) =>
    apiCall<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
      token,
    }),

  put: <T = any>(endpoint: string, body?: any, token?: string) =>
    apiCall<T>(endpoint, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
      token,
    }),

  delete: <T = any>(endpoint: string, token?: string) =>
    apiCall<T>(endpoint, { method: 'DELETE', token }),

  /** Multipart upload (files + string fields). */
  upload: <T = any>(endpoint: string, form: FormData, token?: string) =>
    apiCall<T>(endpoint, { method: 'POST', body: form, token }),
};

export { ApiError, API_URL };

/** Resolved API base, honouring the runtime /api-config.json override. */
export function getApiBase(): Promise<string> {
  return resolveApiBase();
}
