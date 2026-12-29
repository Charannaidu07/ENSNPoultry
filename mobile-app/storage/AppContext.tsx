import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppState, Share } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { DARK_COLORS, LIGHT_COLORS } from '../constants/theme';
import { ConfidenceStatus, FarmBatch, PriceAlertItem } from './seedData';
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
  confidence_status: ConfidenceStatus;
  confidence_score?: number | null;
  flag_reason?: string | null;
  source: string;
  source_url?: string | null;
  revision_number: number;
  published_at?: string | null;
  collected_at?: string | null;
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

export interface LiveSourceInfo {
  slug: string;
  name: string;
  base_url?: string | null;
  access_method?: string | null;
  is_active: boolean;
  collection_interval_minutes: number;
  total_records_collected: number;
  consecutive_failures: number;
  last_success_at?: string | null;
  limitations?: string | null;
}

export interface CompanyDirectoryItem {
  slug: string;
  name: string;
  company_type: string;
  covered_categories: string[];
  headquarters?: string | null;
  notes?: string | null;
}

export interface LiveHistoryPoint {
  date: string;
  value: number;
  unit: string;
  confidence_status: string;
  source: string;
  source_url?: string | null;
}

interface NotificationPrefs {
  broilerUpdates: boolean;
  eggUpdates: boolean;
  chickUpdates: boolean;
  dailySummary: boolean;
  suddenMoves: boolean;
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
  notifPrefs: NotificationPrefs;
  setNotifPrefs: (p: NotificationPrefs) => void;
  liveRates: LiveRate[];
  liveMarkets: LiveMarket[];
  liveSources: LiveSourceInfo[];
  companies: CompanyDirectoryItem[];
  loading: boolean;
  feedGeneratedAt: string | null;
  totalStoredObservations: number;
  historyDaysCount: number;
  syncStatus: 'live' | 'cached_offline' | 'unavailable';
  lastCheckedAt: string | null;
  lastError: string | null;
  refreshLiveData: () => Promise<void>;
  fetchHistory: (marketSlug: string, productSlug: string, days: number) => Promise<{
    available: boolean;
    series: LiveHistoryPoint[];
    analytics: Record<string, any>;
  }>;
  shareRateText: (title: string, body: string) => Promise<void>;
  alerts: PriceAlertItem[];
  addAlert: (alert: Omit<PriceAlertItem, 'id'>) => void;
  removeAlert: (id: string) => void;
  toggleAlert: (id: string) => void;
  batches: FarmBatch[];
  addBatch: (batch: Omit<FarmBatch, 'id'>) => void;
  updateBatch: (id: string, patch: Partial<FarmBatch>) => void;
}

// Build-time URLs ONLY — zero manual URL configuration in the app!
const PRIMARY_API_URL = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/$/, '');
const LIVE_FEED_URL =
  process.env.EXPO_PUBLIC_LIVE_FEED_URL ||
  'https://raw.githubusercontent.com/Charannaidu07/ENSNPoultry/data/latest.json';
const HISTORY_BASE_URL =
  process.env.EXPO_PUBLIC_HISTORY_BASE_URL ||
  'https://raw.githubusercontent.com/Charannaidu07/ENSNPoultry/data/history';

const PREFS_KEY = 'ensn_v3_prefs';
const CACHE_PAYLOAD_KEY = 'ensn_v3_real_snapshot';
const CACHE_TIME_KEY = 'ensn_v3_last_checked';

const AppContext = createContext<AppStateType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [selectedMarket, setSelectedMarket] = useState('chittoor');
  const [favourites, setFavourites] = useState<string[]>([
    'chittoor', 'anantapur', 'nellore', 'guntur', 'vijayawada', 'chennai', 'namakkal', 'hyderabad',
  ]);
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [darkMode, setDarkMode] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>({
    broilerUpdates: true,
    eggUpdates: true,
    chickUpdates: true,
    dailySummary: true,
    suddenMoves: true,
  });

  const [liveRates, setLiveRates] = useState<LiveRate[]>([]);
  const [liveMarkets, setLiveMarkets] = useState<LiveMarket[]>([]);
  const [liveSources, setLiveSources] = useState<LiveSourceInfo[]>([]);
  const [companies, setCompanies] = useState<CompanyDirectoryItem[]>([]);
  const [feedGeneratedAt, setFeedGeneratedAt] = useState<string | null>(null);
  const [totalStoredObservations, setTotalStoredObservations] = useState(0);
  const [historyDaysCount, setHistoryDaysCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'live' | 'cached_offline' | 'unavailable'>('unavailable');
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  const [alerts, setAlerts] = useState<PriceAlertItem[]>([]);
  const [batches, setBatches] = useState<FarmBatch[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const applySnapshot = (data: any) => {
    if (Array.isArray(data.rates)) setLiveRates(data.rates);
    if (Array.isArray(data.markets)) setLiveMarkets(data.markets);
    if (Array.isArray(data.sources)) setLiveSources(data.sources);
    if (Array.isArray(data.companies)) setCompanies(data.companies);
    if (data.generated_at_ist) setFeedGeneratedAt(data.generated_at_ist);
    if (typeof data.total_stored_observations === 'number') setTotalStoredObservations(data.total_stored_observations);
    if (typeof data.history_distinct_days === 'number') setHistoryDaysCount(data.history_distinct_days);
  };

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(PREFS_KEY),
      AsyncStorage.getItem(CACHE_PAYLOAD_KEY),
      AsyncStorage.getItem(CACHE_TIME_KEY),
    ])
      .then(([prefsRaw, snapRaw, timeRaw]) => {
        if (prefsRaw) {
          const p = JSON.parse(prefsRaw);
          if (p.selectedMarket) setSelectedMarket(p.selectedMarket);
          if (Array.isArray(p.favourites)) setFavourites(p.favourites);
          if (p.language) setLanguage(p.language);
          if (typeof p.darkMode === 'boolean') setDarkMode(p.darkMode);
          if (p.notifPrefs) setNotifPrefs(p.notifPrefs);
          if (Array.isArray(p.alerts)) setAlerts(p.alerts);
          if (Array.isArray(p.batches)) setBatches(p.batches);
        }
        if (snapRaw) {
          const snap = JSON.parse(snapRaw);
          applySnapshot(snap);
          if (Array.isArray(snap.rates) && snap.rates.length > 0) {
            setSyncStatus('cached_offline');
          }
        }
        if (timeRaw) setLastCheckedAt(timeRaw);
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(
      PREFS_KEY,
      JSON.stringify({ selectedMarket, favourites, language, darkMode, notifPrefs, alerts, batches })
    ).catch(() => {});
  }, [hydrated, selectedMarket, favourites, language, darkMode, notifPrefs, alerts, batches]);

  const fetchWithTimeout = async (url: string, ms = 12000) => {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), ms);
    try {
      const res = await fetch(url, { signal: controller.signal, headers: { 'Cache-Control': 'no-cache' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(t);
    }
  };

  const refreshLiveData = useCallback(async () => {
    setLoading(true);
    try {
      let snapshot: any = null;
      // 1. Primary live FastAPI backend (when configured at build time)
      if (PRIMARY_API_URL) {
        try {
          const [rData, mData, sData, cData] = await Promise.all([
            fetchWithTimeout(`${PRIMARY_API_URL}/api/rates/latest`),
            fetchWithTimeout(`${PRIMARY_API_URL}/api/markets`),
            fetchWithTimeout(`${PRIMARY_API_URL}/api/sources`),
            fetchWithTimeout(`${PRIMARY_API_URL}/api/companies`),
          ]);
          snapshot = {
            generated_at_ist: new Date().toISOString(),
            rates: rData.rates || [],
            markets: mData.markets || [],
            sources: sData.sources || [],
            companies: cData.companies || [],
          };
        } catch {
          // Automatic seamless failover to autonomous CDN snapshot below
        }
      }
      // 2. Autonomous 15-min GitHub Actions CDN feed (zero-sleep, 24/7 real data)
      if (!snapshot) {
        snapshot = await fetchWithTimeout(`${LIVE_FEED_URL}?t=${Date.now()}`);
      }

      const checked = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
      applySnapshot(snapshot);
      setLastCheckedAt(checked);
      setLastError(null);
      setSyncStatus(Array.isArray(snapshot.rates) && snapshot.rates.length > 0 ? 'live' : 'unavailable');
      await Promise.all([
        AsyncStorage.setItem(CACHE_PAYLOAD_KEY, JSON.stringify(snapshot)),
        AsyncStorage.setItem(CACHE_TIME_KEY, checked),
      ]);
    } catch (err: any) {
      setLastError(err?.message || 'Network unavailable');
      setSyncStatus((prev) => (liveRates.length > 0 || prev === 'live' ? 'cached_offline' : 'unavailable'));
    } finally {
      setLoading(false);
    }
  }, [liveRates.length]);

  useEffect(() => {
    if (hydrated) refreshLiveData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshLiveData();
    });
    return () => sub.remove();
  }, [refreshLiveData]);

  useEffect(() => {
    const id = setInterval(() => refreshLiveData(), 5 * 60 * 1000);
    return () => clearInterval(id);
  }, [refreshLiveData]);

  const computeStats = (pts: LiveHistoryPoint[]) => {
    if (!pts.length) return {};
    const vals = pts.map((p) => p.value);
    const high = Math.max(...vals);
    const low = Math.min(...vals);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const varSum = vals.reduce((a, v) => a + (v - avg) * (v - avg), 0) / vals.length;
    const delta = vals[vals.length - 1] - vals[0];
    return {
      count: vals.length,
      highest: Number(high.toFixed(2)),
      lowest: Number(low.toFixed(2)),
      average: Number(avg.toFixed(2)),
      volatility_pct: avg > 0 ? Number(((Math.sqrt(varSum) / avg) * 100).toFixed(2)) : 0,
      period_change: Number(delta.toFixed(2)),
    };
  };

  const fetchHistory = useCallback(async (marketSlug: string, productSlug: string, days: number) => {
    if (PRIMARY_API_URL) {
      try {
        const d = await fetchWithTimeout(
          `${PRIMARY_API_URL}/api/rates/history?market=${encodeURIComponent(marketSlug)}&product=${encodeURIComponent(productSlug)}&days=${days}`
        );
        return { available: Boolean(d.available), series: d.series || [], analytics: d.analytics || {} };
      } catch {
        // fallback to autonomous history JSON below
      }
    }
    try {
      const mData = await fetchWithTimeout(`${HISTORY_BASE_URL}/${encodeURIComponent(marketSlug)}.json?t=${Date.now()}`);
      const prods = mData.products || {};
      const pts: LiveHistoryPoint[] =
        productSlug === 'broiler'
          ? prods['broiler-live'] || prods['broiler-billing'] || prods['broiler-paper'] || []
          : prods[productSlug] || [];
      const sliced = pts.slice(-days);
      return { available: sliced.length > 0, series: sliced, analytics: computeStats(sliced) };
    } catch {
      return { available: false, series: [], analytics: {} };
    }
  }, []);

  const shareRateText = async (title: string, body: string) => {
    try {
      await Share.share({ title, message: `${body}\n\n— ENSN Poultry Market` });
    } catch {
      // cancelled
    }
  };

  const toggleFavourite = (slug: string) =>
    setFavourites((prev) => (prev.includes(slug) ? prev.filter((x) => x !== slug) : [...prev, slug]));
  const t = (key: string) => TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key;
  const addAlert = (alert: Omit<PriceAlertItem, 'id'>) =>
    setAlerts((prev) => [{ ...alert, id: `al-${Date.now()}` }, ...prev]);
  const removeAlert = (id: string) => setAlerts((prev) => prev.filter((x) => x.id !== id));
  const toggleAlert = (id: string) =>
    setAlerts((prev) => prev.map((x) => (x.id === id ? { ...x, active: !x.active } : x)));
  const addBatch = (batch: Omit<FarmBatch, 'id'>) =>
    setBatches((prev) => [{ ...batch, id: `batch-${Date.now()}` }, ...prev]);
  const updateBatch = (id: string, patch: Partial<FarmBatch>) =>
    setBatches((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));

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
        notifPrefs,
        setNotifPrefs,
        liveRates,
        liveMarkets,
        liveSources,
        companies,
        loading,
        feedGeneratedAt,
        totalStoredObservations,
        historyDaysCount,
        syncStatus,
        lastCheckedAt,
        lastError,
        refreshLiveData,
        fetchHistory,
        shareRateText,
        alerts,
        addAlert,
        removeAlert,
        toggleAlert,
        batches,
        addBatch,
        updateBatch,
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
