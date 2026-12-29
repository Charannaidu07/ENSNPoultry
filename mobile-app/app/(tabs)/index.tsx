import React, { useEffect, useMemo, useState } from 'react';
import {
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SHADOW } from '../../constants/theme';
import { LiveRate, useApp } from '../../storage/AppContext';
import { SparklineChart } from '../../components/SparklineChart';
import { StatusBadge } from '../../components/StatusBadge';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    selectedMarket,
    setSelectedMarket,
    favourites,
    liveRates,
    liveMarkets,
    loading,
    syncStatus,
    lastSyncedAt,
    refreshLiveData,
    fetchHistory,
    colors,
    t,
  } = useApp();

  const [sparkData, setSparkData] = useState<number[]>([]);

  const marketMeta = useMemo(
    () => liveMarkets.find((m) => m.slug === selectedMarket),
    [liveMarkets, selectedMarket]
  );

  const marketRates = useMemo(
    () => liveRates.filter((r) => r.market_slug === selectedMarket),
    [liveRates, selectedMarket]
  );

  const pickBest = (productSlug: string): LiveRate | undefined => {
    const matches = marketRates.filter((r) => r.product_slug === productSlug);
    if (!matches.length) return undefined;
    matches.sort((a, b) => {
      if (a.effective_date !== b.effective_date) return a.effective_date < b.effective_date ? 1 : -1;
      if (a.verification_status === 'verified' && b.verification_status !== 'verified') return -1;
      return 1;
    });
    return matches[0];
  };

  const broilerLive = pickBest('broiler-live') || pickBest('broiler-billing');
  const paperRate = pickBest('broiler-paper');
  const billingRate = pickBest('broiler-billing');
  const eggRate = pickBest('egg-necc');
  const cullRate = pickBest('spent-hens');
  const docRate = pickBest('doc-broiler');

  useEffect(() => {
    let active = true;
    fetchHistory(selectedMarket, 'egg-necc', 14).then((res) => {
      if (active) setSparkData(res.series.map((p) => p.value));
    });
    return () => {
      active = false;
    };
  }, [selectedMarket, fetchHistory]);

  const favCards = useMemo(() => {
    return favourites.map((slug) => {
      const m = liveMarkets.find((x) => x.slug === slug);
      const b = liveRates.find((r) => r.market_slug === slug && r.product_slug === 'broiler-live');
      const e = liveRates.find((r) => r.market_slug === slug && r.product_slug === 'egg-necc');
      return {
        slug,
        name: m?.name || slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        state: m?.state || '',
        broiler: b,
        egg: e,
      };
    });
  }, [favourites, liveMarkets, liveRates]);

  const statusBadgeValue =
    syncStatus === 'live' ? 'verified' : syncStatus === 'cached_offline' ? 'outdated' : 'pending';
  const statusBannerText =
    syncStatus === 'live'
      ? `${t('liveNotice')} · ${lastSyncedAt || ''}`
      : syncStatus === 'cached_offline'
      ? t('offlineCacheNotice')
      : t('noDataNotice');

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingBottom: 28 }}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={refreshLiveData} colors={[colors.primary]} />
      }
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.hero, { backgroundColor: colors.primaryDark, paddingTop: Math.max(insets.top + 12, 24) }]}>
        <View style={styles.heroTopRow}>
          <View>
            <Text style={styles.brand}>{t('appName')}</Text>
            <Text style={styles.greeting}>{t('greeting')}</Text>
          </View>
          <TouchableOpacity style={styles.bellBtn} onPress={() => router.push('/alerts')}>
            <Ionicons name="notifications-outline" size={22} color="#ffffff" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.locationPill} onPress={() => router.push('/markets')}>
          <Ionicons name="location" size={14} color="#14532d" />
          <Text style={styles.locationText}>
            {marketMeta ? `${marketMeta.name}, ${marketMeta.state}` : selectedMarket.toUpperCase()}
          </Text>
          <Ionicons name="chevron-down" size={14} color="#14532d" />
        </TouchableOpacity>

        <View style={styles.noticeRow}>
          <StatusBadge status={statusBadgeValue} />
          <Text style={styles.noticeText} numberOfLines={2}>
            {statusBannerText}
          </Text>
        </View>
      </View>

      {/* Main Live Broiler Card */}
      <View style={[styles.mainCard, SHADOW, { backgroundColor: colors.surface }]}>
        <View style={styles.cardHeaderRow}>
          <Text style={[styles.cardLabel, { color: colors.textSecondary }]}>{t('todayBroiler')}</Text>
          {broilerLive ? (
            <StatusBadge status={broilerLive.verification_status} />
          ) : (
            <StatusBadge status="outdated" />
          )}
        </View>

        {broilerLive ? (
          <>
            <Text style={[styles.bigRate, { color: colors.text }]}>
              ₹{broilerLive.rate_value}
              <Text style={[styles.unitSuffix, { color: colors.textMuted }]}>/kg</Text>
            </Text>
            <Text style={[styles.metaLine, { color: colors.textMuted }]}>
              Published: {broilerLive.effective_date}
              {!broilerLive.is_today ? ` (${t('outdated')})` : ''}
              {broilerLive.change !== null && broilerLive.change !== undefined
                ? ` · ${broilerLive.change >= 0 ? '▲' : '▼'} ₹${Math.abs(broilerLive.change)}`
                : ''}
            </Text>
            <TouchableOpacity
              onPress={() => broilerLive.source_url && Linking.openURL(broilerLive.source_url)}
            >
              <Text style={[styles.sourceLink, { color: colors.primary }]}>
                Source: {broilerLive.source}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <View style={{ paddingVertical: 14 }}>
            <Text style={[styles.unavailTitle, { color: colors.textSecondary }]}>
              {t('rateUnavailable')}
            </Text>
            <Text style={[styles.metaLine, { color: colors.textMuted }]}>
              No live broiler quote collected for this market yet. Pull down to refresh.
            </Text>
          </View>
        )}

        <View style={[styles.pbStrip, { backgroundColor: colors.primarySoft }]}>
          <View style={styles.pbCell}>
            <Text style={[styles.miniLabel, { color: colors.textMuted }]}>{t('paperRate')}</Text>
            <Text style={[styles.miniVal, { color: colors.text }]}>
              {paperRate ? `₹${paperRate.rate_value}/kg` : '—'}
            </Text>
          </View>
          <View style={styles.dividerV} />
          <View style={styles.pbCell}>
            <Text style={[styles.miniLabel, { color: colors.textMuted }]}>{t('billingRate')}</Text>
            <Text style={[styles.miniVal, { color: colors.text }]}>
              {billingRate ? `₹${billingRate.rate_value}/kg` : '—'}
            </Text>
          </View>
        </View>
      </View>

      {/* NECC Official Egg Trend Sparkline Card */}
      <View style={[styles.eggCard, SHADOW, { backgroundColor: colors.surface }]}>
        <View style={styles.cardHeaderRow}>
          <View>
            <Text style={[styles.cardLabel, { color: colors.textSecondary }]}>{t('eggRate')} (NECC)</Text>
            {eggRate ? (
              <Text style={[styles.eggVal, { color: colors.text }]}>
                ₹{eggRate.rate_value.toFixed(2)}
                <Text style={[styles.eggSub, { color: colors.textMuted }]}>
                  {' '}
                  / egg (₹{Math.round(eggRate.rate_value * 100)} / 100)
                </Text>
              </Text>
            ) : (
              <Text style={[styles.unavailTitle, { color: colors.textMuted }]}>
                {t('rateUnavailable')}
              </Text>
            )}
          </View>
          {eggRate ? <StatusBadge status={eggRate.verification_status} /> : null}
        </View>
        {sparkData.length >= 2 ? (
          <View style={{ marginTop: 8 }}>
            <SparklineChart data={sparkData} height={60} color={colors.up} />
          </View>
        ) : null}
        {eggRate ? (
          <Text style={[styles.metaLine, { color: colors.textMuted, marginTop: 4 }]}>
            {eggRate.effective_date} · {eggRate.source}
          </Text>
        ) : null}
      </View>

      {/* Commodity Snapshots */}
      <View style={styles.snapshotRow}>
        <TouchableOpacity
          style={[styles.snapCard, SHADOW, { backgroundColor: colors.surface }]}
          onPress={() => router.push('/(tabs)/rates')}
        >
          <Ionicons name="flame-outline" size={18} color={colors.accent} />
          <Text style={[styles.snapLabel, { color: colors.textMuted }]}>{t('cullRate')}</Text>
          <Text style={[styles.snapVal, { color: colors.text }]}>
            {cullRate ? `₹${cullRate.rate_value}` : '—'}
          </Text>
          <Text style={[styles.snapUnit, { color: colors.textMuted }]}>
            {cullRate ? cullRate.effective_date : 'Unavailable'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.snapCard, SHADOW, { backgroundColor: colors.surface }]}
          onPress={() => router.push('/(tabs)/rates')}
        >
          <Ionicons name="nutrition-outline" size={18} color={colors.info} />
          <Text style={[styles.snapLabel, { color: colors.textMuted }]}>Broiler DOC</Text>
          <Text style={[styles.snapVal, { color: colors.text }]}>
            {docRate ? `₹${docRate.rate_value}` : '—'}
          </Text>
          <Text style={[styles.snapUnit, { color: colors.textMuted }]}>
            {docRate ? docRate.effective_date : 'Unavailable'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Quick Actions */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick actions</Text>
      </View>
      <View style={styles.quickGrid}>
        <TouchableOpacity
          style={[styles.quickBtn, SHADOW, { backgroundColor: colors.surface }]}
          onPress={() => router.push('/predictions')}
        >
          <Ionicons name="sparkles" size={20} color={colors.sample} />
          <Text style={[styles.quickText, { color: colors.text }]}>AI Forecasts</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.quickBtn, SHADOW, { backgroundColor: colors.surface }]}
          onPress={() => router.push('/(tabs)/tools')}
        >
          <Ionicons name="navigate" size={20} color={colors.primary} />
          <Text style={[styles.quickText, { color: colors.text }]}>Sell Assistant</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.quickBtn, SHADOW, { backgroundColor: colors.surface }]}
          onPress={() => router.push('/farm')}
        >
          <Ionicons name="home-outline" size={20} color={colors.accent} />
          <Text style={[styles.quickText, { color: colors.text }]}>My Farm</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.quickBtn, SHADOW, { backgroundColor: colors.surface }]}
          onPress={() => router.push('/submit-rate')}
        >
          <Ionicons name="logo-whatsapp" size={20} color={colors.up} />
          <Text style={[styles.quickText, { color: colors.text }]}>Submit Rate</Text>
        </TouchableOpacity>
      </View>

      {/* Favourite Markets */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('favouriteMarkets')}</Text>
        <TouchableOpacity onPress={() => router.push('/markets')}>
          <Text style={[styles.linkText, { color: colors.primary }]}>Manage →</Text>
        </TouchableOpacity>
      </View>

      {favCards.map((fc) => {
        const active = fc.slug === selectedMarket;
        return (
          <TouchableOpacity
            key={fc.slug}
            style={[
              styles.favRow,
              SHADOW,
              {
                backgroundColor: active ? colors.primarySoft : colors.surface,
                borderColor: active ? colors.primary : 'transparent',
              },
            ]}
            onPress={() => setSelectedMarket(fc.slug)}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.favName, { color: colors.text }]}>{fc.name}</Text>
              <Text style={[styles.favSub, { color: colors.textMuted }]}>
                {fc.state} · Egg: {fc.egg ? `₹${fc.egg.rate_value.toFixed(2)}` : '—'}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.favPrice, { color: colors.text }]}>
                {fc.broiler ? `₹${fc.broiler.rate_value}/kg` : '—'}
              </Text>
              <Text style={[styles.favDate, { color: colors.textMuted }]}>
                {fc.broiler ? fc.broiler.effective_date : fc.egg ? fc.egg.effective_date : 'No data'}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 18, paddingBottom: 46, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { color: '#bbf7d0', fontSize: 12, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  greeting: { color: '#ffffff', fontSize: 22, fontWeight: '800', marginTop: 2 },
  bellBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  locationPill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#dcfce7', paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.pill, marginTop: 12, gap: 5 },
  locationText: { color: '#14532d', fontWeight: '700', fontSize: 13 },
  noticeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 8 },
  noticeText: { color: '#d1fae5', fontSize: 11, fontWeight: '500', flex: 1 },
  mainCard: { marginHorizontal: 16, marginTop: -30, borderRadius: RADIUS.xl, padding: 18 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardLabel: { fontSize: 13, fontWeight: '700' },
  bigRate: { fontSize: 40, fontWeight: '900', marginTop: 4 },
  unitSuffix: { fontSize: 18, fontWeight: '600' },
  metaLine: { fontSize: 11, marginTop: 2 },
  sourceLink: { fontSize: 11, fontWeight: '700', marginTop: 3 },
  unavailTitle: { fontSize: 16, fontWeight: '800', marginTop: 4 },
  pbStrip: { flexDirection: 'row', borderRadius: RADIUS.md, padding: 10, marginTop: 12, alignItems: 'center' },
  pbCell: { flex: 1, alignItems: 'center' },
  dividerV: { width: 1, height: 26, backgroundColor: '#86efac' },
  miniLabel: { fontSize: 10, fontWeight: '600' },
  miniVal: { fontSize: 14, fontWeight: '800', marginTop: 2 },
  eggCard: { marginHorizontal: 16, marginTop: 12, borderRadius: RADIUS.lg, padding: 16 },
  eggVal: { fontSize: 24, fontWeight: '900', marginTop: 2 },
  eggSub: { fontSize: 12, fontWeight: '600' },
  snapshotRow: { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginTop: 12 },
  snapCard: { flex: 1, borderRadius: RADIUS.lg, padding: 12, alignItems: 'center' },
  snapLabel: { fontSize: 11, fontWeight: '600', marginTop: 4 },
  snapVal: { fontSize: 18, fontWeight: '900', marginTop: 2 },
  snapUnit: { fontSize: 10, marginTop: 2 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 18, marginTop: 18, marginBottom: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  linkText: { fontSize: 13, fontWeight: '700' },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginHorizontal: 16 },
  quickBtn: { width: '48%', borderRadius: RADIUS.md, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  quickText: { fontSize: 13, fontWeight: '700' },
  favRow: { marginHorizontal: 16, marginBottom: 8, borderRadius: RADIUS.md, padding: 14, flexDirection: 'row', alignItems: 'center', borderWidth: 1.5 },
  favName: { fontSize: 15, fontWeight: '800' },
  favSub: { fontSize: 12, marginTop: 2 },
  favPrice: { fontSize: 16, fontWeight: '800' },
  favDate: { fontSize: 10, marginTop: 2 },
});
