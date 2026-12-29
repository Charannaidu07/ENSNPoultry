import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

import { DARK_COLORS, LIGHT_COLORS } from '../constants/theme';
import {
  FarmBatch,
  INITIAL_BATCHES,
  PriceAlertItem,
  SubmittedRateItem,
  UserRole,
  VerificationStatus,
} from './seedData';
import { LanguageCode, TRANSLATIONS } from '../translations';

export interface LiveRate {
  id: number;
  market: string;
  market_slug: string;
  state: string;
  district?: string | null;
  category: string;
  category_slug: string;
  product: string;
  product_slug: string;
  rate_type?: string | null;
  company?: string | null;
  effective_date: string;
  is_today: boolean;
  rate_value: number;
  opening_rate?: number | null;
  previous_rate?: number | null;
  change?: number | null;
  change_pct?: number | null;
  currency: string;
  unit: string;
  verification_status: VerificationStatus;
  flag_reason?: string | null;
  source: string;
  source_url?: string | null;
  revision_number: number;
  published_at?: string | null;
  collected_at?: string | null;
  updated_at?: string | null;
}

export interface LiveMarket {
  id: number;
  slug: string;
  name: string;
  state: string;
  state_code: string;
  district?: string | null;
  priority: number;
  has_live_rates: boolean;
  rate_count: number;
  last_rate_date?: string | null;
}

export interface LiveHistoryPoint {
  date: string;
  value: number;
  opening_rate?: number | null;
  paper_rate?: number | null;
  billing_rate?: number | null;
  live_rate?: number | null;
  unit: string;
  verification_status: string;
  source: string;
  source_url?: string | null;
}

interface AppStateType {
  selectedMarket: string;
  setSelectedMarket: (slug: string) => void;
  favourites: string[];
  toggleFavourite: (slug: string) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string) => string;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  colors: typeof LIGHT_COLORS;
  role: UserRole;
  setRole: (role: UserRole) => void;
  apiUrl: string;
  liveRates: LiveRate[];
  liveMarkets: LiveMarket[];
  loading: boolean;
  syncStatus: 'live' | 'cached_offline' | 'unavailable';
  lastSyncedAt: string | null;
  lastError: string | null;
  refreshLiveData: () => Promise<void>;
  fetchHistory: (marketSlug: string, productSlug: string, days: number) => Promise<{
    available: boolean;
    series: LiveHistoryPoint[];
    analytics: Record<string, any>;
  }>;
  fetchPredictions: (marketSlug: string, productSlug: string) => Promise<any>;
  alerts: PriceAlertItem[];
  addAlert: (alert: Omit<PriceAlertItem, 'id'>) => void;
  removeAlert: (id: string) => void;
  toggleAlert: (id: string) => void;
  batches: FarmBatch[];
  addBatch: (batch: Omit<FarmBatch, 'id'>) => void;
  updateBatch: (id: string, patch: Partial<FarmBatch>) => void;
  submissions: SubmittedRateItem[];
  addSubmission: (sub: Omit<SubmittedRateItem, 'id' | 'createdAt'>) => void;
}

const DEFAULT_API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Constants.expoConfig?.extra?.apiUrl as string) ||
  'https://ensn-poultry-api.up.railway.app';

const PREFS_KEY = 'ensn_poultry_prefs_v2';
const CACHE_RATES_KEY = 'ensn_poultry_real_rates_cache_v2';
const CACHE_MARKETS_KEY = 'ensn_poultry_real_markets_cache_v2';
const CACHE_TIME_KEY = 'ensn_poultry_real_sync_time_v2';

const AppContext = createContext<AppStateType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [selectedMarket, setSelectedMarket] = useState('chittoor');
  const [favourites, setFavourites] = useState<string[]>([
    'chittoor',
    'anantapur',
    'nellore',
    'vijayawada',
    'guntur',
    'chennai',
    'namakkal',
    'hyderabad',
  ]);
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [darkMode, setDarkMode] = useState(false);
  const [role, setRole] = useState<UserRole>('guest');
  const [apiUrl] = useState(DEFAULT_API_URL.replace(/\/$/, ''));

  const [liveRates, setLiveRates] = useState<LiveRate[]>([]);
  const [liveMarkets, setLiveMarkets] = useState<LiveMarket[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'live' | 'cached_offline' | 'unavailable'>('unavailable');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  const [alerts, setAlerts] = useState<PriceAlertItem[]>([]);
  const [batches, setBatches] = useState<FarmBatch[]>(INITIAL_BATCHES);
  const [submissions, setSubmissions] = useState<SubmittedRateItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate saved user prefs + REAL cached rates (never fake fallback prices!)
  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(PREFS_KEY),
      AsyncStorage.getItem(CACHE_RATES_KEY),
      AsyncStorage.getItem(CACHE_MARKETS_KEY),
      AsyncStorage.getItem(CACHE_TIME_KEY),
    ])
      .then(([prefsRaw, ratesRaw, marketsRaw, syncRaw]) => {
        if (prefsRaw) {
          const p = JSON.parse(prefsRaw);
          if (p.selectedMarket) setSelectedMarket(p.selectedMarket);
          if (Array.isArray(p.favourites)) setFavourites(p.favourites);
          if (p.language) setLanguage(p.language);
          if (typeof p.darkMode === 'boolean') setDarkMode(p.darkMode);
          if (p.role) setRole(p.role);
          if (Array.isArray(p.alerts)) setAlerts(p.alerts);
          if (Array.isArray(p.batches)) setBatches(p.batches);
          if (Array.isArray(p.submissions)) setSubmissions(p.submissions);
        }
        if (ratesRaw) {
          const cached = JSON.parse(ratesRaw) as LiveRate[];
          if (Array.isArray(cached) && cached.length > 0) {
            setLiveRates(cached);
            setSyncStatus('cached_offline');
          }
        }
        if (marketsRaw) {
          const cm = JSON.parse(marketsRaw) as LiveMarket[];
          if (Array.isArray(cm) && cm.length > 0) setLiveMarkets(cm);
        }
        if (syncRaw) setLastSyncedAt(syncRaw);
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(
      PREFS_KEY,
      JSON.stringify({ selectedMarket, favourites, language, darkMode, role, alerts, batches, submissions })
    ).catch(() => {});
  }, [hydrated, selectedMarket, favourites, language, darkMode, role, alerts, batches, submissions]);

  const refreshLiveData = useCallback(async () => {
    setLoading(true);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      const [ratesRes, marketsRes] = await Promise.all([
        fetch(`${apiUrl}/api/rates/latest`, { signal: controller.signal }),
        fetch(`${apiUrl}/api/markets`, { signal: controller.signal }),
      ]);
      clearTimeout(timer);
      if (!ratesRes.ok || !marketsRes.ok) {
        throw new Error(`API HTTP ${ratesRes.status}/${marketsRes.status}`);
      }
      const rData = await ratesRes.json();
      const mData = await marketsRes.json();
      const newRates: LiveRate[] = Array.isArray(rData.rates) ? rData.rates : [];
      const newMarkets: LiveMarket[] = Array.isArray(mData.markets) ? mData.markets : [];
      const ts = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

      setLiveRates(newRates);
      setLiveMarkets(newMarkets);
      setLastSyncedAt(ts);
      setLastError(null);
      setSyncStatus(newRates.length > 0 ? 'live' : 'unavailable');

      await Promise.all([
        AsyncStorage.setItem(CACHE_RATES_KEY, JSON.stringify(newRates)),
        AsyncStorage.setItem(CACHE_MARKETS_KEY, JSON.stringify(newMarkets)),
        AsyncStorage.setItem(CACHE_TIME_KEY, ts),
      ]);
    } catch (err: any) {
      setLastError(err?.message || 'Unable to reach live backend');
      setSyncStatus((prev) => (liveRates.length > 0 || prev === 'live' ? 'cached_offline' : 'unavailable'));
    } finally {
      setLoading(false);
    }
  }, [apiUrl, liveRates.length]);

  // Auto-fetch on startup
  useEffect(() => {
    if (hydrated) refreshLiveData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  // Refresh whenever app returns to foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshLiveData();
    });
    return () => sub.remove();
  }, [refreshLiveData]);

  // Periodic refresh every 5 minutes while open
  useEffect(() => {
    const id = setInterval(() => {
      refreshLiveData();
    }, 5 * 60 * 1000);
    return () => clearInterval(id);
  }, [refreshLiveData]);

  const fetchHistory = useCallback(
    async (marketSlug: string, productSlug: string, days: number) => {
      try {
        const res = await fetch(
          `${apiUrl}/api/rates/history?market=${encodeURIComponent(marketSlug)}&product=${encodeURIComponent(productSlug)}&days=${days}`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const d = await res.json();
        return {
          available: Boolean(d.available),
          series: Array.isArray(d.series) ? d.series : [],
          analytics: d.analytics || {},
        };
      } catch {
        return { available: false, series: [], analytics: {} };
      }
    },
    [apiUrl]
  );

  const fetchPredictions = useCallback(
    async (marketSlug: string, productSlug: string) => {
      try {
        const res = await fetch(
          `${apiUrl}/api/predictions?market=${encodeURIComponent(marketSlug)}&product=${encodeURIComponent(productSlug)}`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } catch {
        return {
          available: false,
          message: 'Live prediction service unreachable right now. Pull to refresh once online.',
          forecasts: [],
        };
      }
    },
    [apiUrl]
  );

  const toggleFavourite = (slug: string) => {
    setFavourites((prev) =>
      prev.includes(slug) ? prev.filter((x) => x !== slug) : [...prev, slug]
    );
  };

  const t = (key: string) => TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key;

  const addAlert = (alert: Omit<PriceAlertItem, 'id'>) => {
    setAlerts((prev) => [{ ...alert, id: `al-${Date.now()}` }, ...prev]);
    // Best-effort register with backend alert engine
    fetch(`${apiUrl}/api/alerts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        market_slug: alert.marketSlug,
        product_slug: alert.productSlug,
        condition: alert.condition,
        threshold_value: alert.threshold,
        daily_summary_time: alert.dailySummaryTime,
      }),
    }).catch(() => {});
  };

  const removeAlert = (id: string) => setAlerts((prev) => prev.filter((x) => x.id !== id));
  const toggleAlert = (id: string) =>
    setAlerts((prev) => prev.map((x) => (x.id === id ? { ...x, active: !x.active } : x)));
  const addBatch = (batch: Omit<FarmBatch, 'id'>) =>
    setBatches((prev) => [{ ...batch, id: `batch-${Date.now()}` }, ...prev]);
  const updateBatch = (id: string, patch: Partial<FarmBatch>) =>
    setBatches((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const addSubmission = (sub: Omit<SubmittedRateItem, 'id' | 'createdAt'>) =>
    setSubmissions((prev) => [
      { ...sub, id: `sub-${Date.now()}`, createdAt: new Date().toLocaleString() },
      ...prev,
    ]);

  return (
    <AppContext.Provider
      value={{
        selectedMarket,
        setSelectedMarket,
        favourites,
        toggleFavourite,
        language,
        setLanguage,
        t,
        darkMode,
        setDarkMode,
        colors: darkMode ? DARK_COLORS : LIGHT_COLORS,
        role,
        setRole,
        apiUrl,
        liveRates,
        liveMarkets,
        loading,
        syncStatus,
        lastSyncedAt,
        lastError,
        refreshLiveData,
        fetchHistory,
        fetchPredictions,
        alerts,
        addAlert,
        removeAlert,
        toggleAlert,
        batches,
        addBatch,
        updateBatch,
        submissions,
        addSubmission,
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
