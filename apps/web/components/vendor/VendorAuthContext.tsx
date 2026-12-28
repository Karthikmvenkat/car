'use client';

import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { clearVendorToken, getVendorToken } from '@/lib/vendor-auth';

export interface VendorSession {
  user: { id: string; email: string; name: string | null; phone: string | null; role: string };
  vendor: {
    id: string;
    registrationId: string;
    businessName: string;
    contactPerson: string;
    brands: { id: string; name: string }[];
  };
}

interface VendorAuthValue {
  session: VendorSession | null;
  token: string | null;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => void;
}

const VendorAuthContext = createContext<VendorAuthValue | undefined>(undefined);

export function VendorAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<VendorSession | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const current = getVendorToken();
    if (!current) {
      setSession(null);
      setToken(null);
      setLoading(false);
      return;
    }
    try {
      const me = await api.get<VendorSession>('/vendor-auth/me', current);
      setSession(me);
      setToken(current);
    } catch (error) {
      if (error instanceof ApiError && [401, 403].includes(error.status)) {
        clearVendorToken();
        setSession(null);
        setToken(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = useCallback(() => {
    clearVendorToken();
    setSession(null);
    setToken(null);
  }, []);

  return (
    <VendorAuthContext.Provider value={{ session, token, loading, refresh, logout }}>
      {children}
    </VendorAuthContext.Provider>
  );
}

export function useVendorAuth() {
  const value = useContext(VendorAuthContext);
  if (!value) throw new Error('useVendorAuth must be used inside VendorAuthProvider');
  return value;
}
