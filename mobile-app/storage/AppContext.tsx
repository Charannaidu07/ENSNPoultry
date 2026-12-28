import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  FarmBatch,
  INITIAL_ALERTS,
  INITIAL_BATCHES,
  MARKETS,
  PriceAlertItem,
  SubmittedRateItem,
  UserRole,
} from './seedData';
import { LanguageCode, TRANSLATIONS } from '../translations';

interface AppState {
  selectedMarket: string;
  setSelectedMarket: (slug: string) => void;
  favourites: string[];
  toggleFavourite: (slug: string) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string) => string;
  role: UserRole;
  setRole: (role: UserRole) => void;
  apiUrl: string;
  setApiUrl: (url: string) => void;
  alerts: PriceAlertItem[];
  addAlert: (alert: Omit<PriceAlertItem, 'id'>) => void;
  removeAlert: (id: string) => void;
  toggleAlert: (id: string) => void;
  batches: FarmBatch[];
  addBatch: (batch: Omit<FarmBatch, 'id'>) => void;
  updateBatch: (id: string, patch: Partial<FarmBatch>) => void;
  submissions: SubmittedRateItem[];
  addSubmission: (sub: Omit<SubmittedRateItem, 'id' | 'createdAt'>) => void;
  lastSyncedAt: string | null;
  syncStatus: 'offline_sample' | 'synced' | 'error';
  syncWithBackend: () => Promise<{ ok: boolean; message: string }>;
}

const STORAGE_KEY = 'ensn_poultry_state_v1';
const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [selectedMarket, setSelectedMarket] = useState('chittoor');
  const [favourites, setFavourites] = useState<string[]>(['chittoor', 'vellore', 'tirupati', 'palamaner']);
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [role, setRole] = useState<UserRole>('guest');
  const [apiUrl, setApiUrl] = useState('http://10.0.2.2:8000');
  const [alerts, setAlerts] = useState<PriceAlertItem[]>(INITIAL_ALERTS);
  const [batches, setBatches] = useState<FarmBatch[]>(INITIAL_BATCHES);
  const [submissions, setSubmissions] = useState<SubmittedRateItem[]>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'offline_sample' | 'synced' | 'error'>('offline_sample');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.selectedMarket) setSelectedMarket(parsed.selectedMarket);
          if (Array.isArray(parsed.favourites)) setFavourites(parsed.favourites);
          if (parsed.language) setLanguage(parsed.language);
          if (parsed.role) setRole(parsed.role);
          if (parsed.apiUrl) setApiUrl(parsed.apiUrl);
          if (Array.isArray(parsed.alerts)) setAlerts(parsed.alerts);
          if (Array.isArray(parsed.batches)) setBatches(parsed.batches);
          if (Array.isArray(parsed.submissions)) setSubmissions(parsed.submissions);
        }
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ selectedMarket, favourites, language, role, apiUrl, alerts, batches, submissions })
    ).catch(() => {});
  }, [hydrated, selectedMarket, favourites, language, role, apiUrl, alerts, batches, submissions]);

  const toggleFavourite = (slug: string) => {
    setFavourites((prev) =>
      prev.includes(slug) ? prev.filter((x) => x !== slug) : [...prev, slug]
    );
  };

  const t = (key: string) => TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key;

  const addAlert = (alert: Omit<PriceAlertItem, 'id'>) => {
    setAlerts((prev) => [{ ...alert, id: `al-${Date.now()}` }, ...prev]);
  };

  const removeAlert = (id: string) => {
    setAlerts((prev) => prev.filter((x) => x.id !== id));
  };

  const toggleAlert = (id: string) => {
    setAlerts((prev) => prev.map((x) => (x.id === id ? { ...x, active: !x.active } : x)));
  };

  const addBatch = (batch: Omit<FarmBatch, 'id'>) => {
    setBatches((prev) => [{ ...batch, id: `batch-${Date.now()}` }, ...prev]);
  };

  const updateBatch = (id: string, patch: Partial<FarmBatch>) => {
    setBatches((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const addSubmission = (sub: Omit<SubmittedRateItem, 'id' | 'createdAt'>) => {
    setSubmissions((prev) => [
      { ...sub, id: `sub-${Date.now()}`, createdAt: new Date().toLocaleString() },
      ...prev,
    ]);
  };

  const syncWithBackend = async (): Promise<{ ok: boolean; message: string }> => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const resp = await fetch(`${apiUrl.replace(/\/$/, '')}/health`, { signal: controller.signal });
      clearTimeout(timeout);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      setSyncStatus('synced');
      setLastSyncedAt(new Date().toLocaleTimeString());
      return { ok: true, message: 'Connected to ENSN backend API successfully.' };
    } catch {
      setSyncStatus('offline_sample');
      return {
        ok: false,
        message: 'Backend unreachable. Continuing seamlessly in offline illustrative mode.',
      };
    }
  };

  // Validate selectedMarket exists
  const safeMarket = MARKETS.some((m) => m.slug === selectedMarket) ? selectedMarket : 'chittoor';

  return (
    <AppContext.Provider
      value={{
        selectedMarket: safeMarket,
        setSelectedMarket,
        favourites,
        toggleFavourite,
        language,
        setLanguage,
        t,
        role,
        setRole,
        apiUrl,
        setApiUrl,
        alerts,
        addAlert,
        removeAlert,
        toggleAlert,
        batches,
        addBatch,
        updateBatch,
        submissions,
        addSubmission,
        lastSyncedAt,
        syncStatus,
        syncWithBackend,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
