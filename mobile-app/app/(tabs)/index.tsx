import React, { useEffect, useMemo, useState } from 'react';
import { Image, Linking, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
    lastCheckedAt,
    refreshLiveData,
    fetchHistory,
    shareRateText,
    colors,
    t,
  } = useApp();

  const [sparkData, setSparkData] = useState<number[]>([]);

  const marketMeta = useMemo(() => liveMarkets.find((m) => m.slug === selectedMarket), [liveMarkets, selectedMarket]);
  const marketRates = useMemo(() => liveRates.filter((r) => r.market_slug === selectedMarket), [liveRates, selectedMarket]);

  const pickBest = (pslug: string): LiveRate | undefined => {
    const matches = marketRates.filter((r) => r.product_slug === pslug);
    if (!matches.length) return undefined;
    matches.sort((a, b) => {
      if (a.effective_date !== b.effective_date) return a.effective_date < b.effective_date ? 1 : -1;
      return a.confidence_status === 'official' ? -1 : 1;
    });
    return matches[0];
  };

  const broilerLive = pickBest('broiler-live') || pickBest('broiler-billing');
  const paperRate = pickBest('broiler-paper');
  const billingRate = pickBest('broiler-billing');
  const eggRate = pickBest('egg-necc');
  const cullRate = pickBest('spent-hens');

  useEffect(() => {
    let active = true;
    fetchHistory(selectedMarket, 'egg-necc', 14).then((res) => {
      if (active) setSparkData(res.series.map((p) => p.value));
    });
    return () => { active = false; };
  }, [selectedMarket, fetchHistory]);

  const handleShare = () => {
    const name = marketMeta?.name || selectedMarket.toUpperCase();
    const msg = [
      `ENSN Poultry Market — ${name}`,
      broilerLive ? `Live Broiler: ₹${broilerLive.rate_value}/kg (${broilerLive.effective_date})` : 'Live Broiler: Rate unavailable',
      eggRate ? `NECC Egg: ₹${eggRate.rate_value.toFixed(2)}/egg (${eggRate.effective_date})` : 'NECC Egg: Rate unavailable',
      cullRate ? `Cull Bird: ₹${cullRate.rate_value}/kg (${cullRate.effective_date})` : '',
    ].filter(Boolean).join('\n');
    shareRateText(`${name} Poultry Rates`, msg);
  };

  const favCards = useMemo(() => {
    return favourites.map((slug) => {
      const m = liveMarkets.find((x) => x.slug === slug);
      return {
        slug,
        name: m?.name || slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        state: m?.state || '',
        broiler: liveRates.find((r) => r.market_slug === slug && r.product_slug === 'broiler-live'),
        egg: liveRates.find((r) => r.market_slug === slug && r.product_slug === 'egg-necc'),
      };
    });
  }, [favourites, liveMarkets, liveRates]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingBottom: 28 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refreshLiveData} colors={[colors.primary]} />}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.hero, { backgroundColor: colors.primaryDark, paddingTop: Math.max(insets.top + 12, 24) }]}>
        <View style={styles.heroTopRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
            <Image
              source={require('../../assets/logo.png')}
              style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: '#fff' }}
              resizeMode="contain"
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.brand}>{t('appName')}</Text>
              <Text style={styles.greeting} numberOfLines={1}>{t('greeting')}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity style={styles.iconBtn} onPress={handleShare}>
              <Ionicons name="share-social-outline" size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/alerts')}>
              <Ionicons name="notifications-outline" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity style={styles.locationPill} onPress={() => router.push('/markets')}>
          <Ionicons name="location" size={14} color="#14532d" />
          <Text style={styles.locationText}>{marketMeta ? `${marketMeta.name}, ${marketMeta.state}` : 'Chittoor, Andhra Pradesh'}</Text>
          <Ionicons name="chevron-down" size={14} color="#14532d" />
        </TouchableOpacity>

        <View style={styles.noticeRow}>
          <StatusBadge status={syncStatus === 'live' ? 'official' : syncStatus === 'cached_offline' ? 'outdated' : 'pending'} />
          <Text style={styles.noticeText} numberOfLines={2}>
            {syncStatus === 'live' ? `Auto-updated · Checked ${lastCheckedAt || ''}` : syncStatus === 'cached_offline' ? t('offlineCacheNotice') : t('noDataNotice')}
          </Text>
        </View>
      </View>

      <View style={[styles.mainCard, SHADOW, { backgroundColor: colors.surface }]}>
        <View style={styles.cardHeaderRow}>
          <Text style={[styles.cardLabel, { color: colors.textSecondary }]}>{t('todayBroiler')}</Text>
          <StatusBadge status={broilerLive ? broilerLive.confidence_status : 'outdated'} />
        </View>
        {broilerLive ? (
          <>
            <Text style={[styles.bigRate, { color: colors.text }]}>₹{broilerLive.rate_value}<Text style={[styles.unitSuffix, { color: colors.textMuted }]}>/kg</Text></Text>
            <Text style={[styles.metaLine, { color: colors.textMuted }]}>
              {broilerLive.effective_date}{!broilerLive.is_today ? ' (Outdated)' : ''}
              {broilerLive.change !== null && broilerLive.change !== undefined ? ` · ${broilerLive.change >= 0 ? '▲' : '▼'} ₹${Math.abs(broilerLive.change)}` : ''}
            </Text>
            <TouchableOpacity onPress={() => broilerLive.source_url && Linking.openURL(broilerLive.source_url)}>
              <Text style={[styles.sourceLink, { color: colors.primary }]}>Source: {broilerLive.source}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <View style={{ paddingVertical: 12 }}>
            <Text style={[styles.unavailTitle, { color: colors.textSecondary }]}>{t('rateUnavailable')}</Text>
          </View>
        )}
        <View style={[styles.pbStrip, { backgroundColor: colors.primarySoft }]}>
          <View style={styles.pbCell}>
            <Text style={[styles.miniLabel, { color: colors.textMuted }]}>{t('paperRate')}</Text>
            <Text style={[styles.miniVal, { color: colors.text }]}>{paperRate ? `₹${paperRate.rate_value}/kg` : '—'}</Text>
          </View>
          <View style={styles.dividerV} />
          <View style={styles.pbCell}>
            <Text style={[styles.miniLabel, { color: colors.textMuted }]}>{t('billingRate')}</Text>
            <Text style={[styles.miniVal, { color: colors.text }]}>{billingRate ? `₹${billingRate.rate_value}/kg` : '—'}</Text>
          </View>
        </View>
      </View>

      <View style={[styles.eggCard, SHADOW, { backgroundColor: colors.surface }]}>
        <View style={styles.cardHeaderRow}>
          <View>
            <Text style={[styles.cardLabel, { color: colors.textSecondary }]}>{t('eggRate')} (NECC)</Text>
            {eggRate ? (
              <Text style={[styles.eggVal, { color: colors.text }]}>₹{eggRate.rate_value.toFixed(2)}<Text style={[styles.eggSub, { color: colors.textMuted }]}> / egg (₹{Math.round(eggRate.rate_value * 100)} / 100)</Text></Text>
            ) : (
              <Text style={[styles.unavailTitle, { color: colors.textMuted }]}>{t('rateUnavailable')}</Text>
            )}
          </View>
          {eggRate ? <StatusBadge status={eggRate.confidence_status} /> : null}
        </View>
        {sparkData.length >= 2 ? <View style={{ marginTop: 8 }}><SparklineChart data={sparkData} height={60} color={colors.up} /></View> : null}
        {eggRate ? <Text style={[styles.metaLine, { color: colors.textMuted, marginTop: 4 }]}>{eggRate.effective_date} · {eggRate.source}</Text> : null}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Live Stats & Priority States</Text>
      </View>
      <View style={styles.quickGrid}>
        {[
          { label: 'AP Rates', code: 'AP', route: '/(tabs)/rates' },
          { label: 'TN Rates', code: 'TN', route: '/(tabs)/rates' },
          { label: 'KA Rates', code: 'KA', route: '/(tabs)/rates' },
          { label: 'TG Rates', code: 'TG', route: '/(tabs)/rates' },
        ].map((st) => (
          <TouchableOpacity
            key={st.code}
            style={[styles.quickBtn, SHADOW, { backgroundColor: colors.primarySoft, width: '22.8%' }]}
            onPress={() => router.push(st.route as any)}
          >
            <Text style={{ fontSize: 16, fontWeight: '900', color: colors.primaryDark }}>{st.code}</Text>
            <Text style={[styles.quickText, { color: colors.textSecondary, fontSize: 10 }]}>{st.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Categories</Text>
      </View>
      <View style={styles.quickGrid}>
        {[
          { label: 'Broilers', icon: 'pricetag', route: '/broilers', col: colors.primary },
          { label: 'Eggs', icon: 'ellipse', route: '/eggs', col: colors.info },
          { label: 'Chicks', icon: 'nutrition', route: '/chicks', col: colors.accent },
          { label: 'Layers/Cull', icon: 'albums', route: '/layers', col: '#0f766e' },
          { label: 'Feed & Soya', icon: 'cube', route: '/feed', col: '#b45309' },
          { label: 'Sources', icon: 'shield-checkmark', route: '/sources', col: colors.up },
        ].map((q) => (
          <TouchableOpacity key={q.route} style={[styles.quickBtn, SHADOW, { backgroundColor: colors.surface }]} onPress={() => router.push(q.route as any)}>
            <Ionicons name={q.icon as any} size={18} color={q.col} />
            <Text style={[styles.quickText, { color: colors.text }]}>{q.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('favouriteMarkets')}</Text>
        <TouchableOpacity onPress={() => router.push('/markets')}>
          <Text style={[styles.linkText, { color: colors.primary }]}>Switch / Manage →</Text>
        </TouchableOpacity>
      </View>
      {favCards.map((fc) => (
        <TouchableOpacity
          key={fc.slug}
          style={[styles.favRow, SHADOW, { backgroundColor: fc.slug === selectedMarket ? colors.primarySoft : colors.surface, borderColor: fc.slug === selectedMarket ? colors.primary : 'transparent' }]}
          onPress={() => setSelectedMarket(fc.slug)}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.favName, { color: colors.text }]}>{fc.name}</Text>
            <Text style={[styles.favSub, { color: colors.textMuted }]}>{fc.state} · Egg: {fc.egg ? `₹${fc.egg.rate_value.toFixed(2)}` : '—'}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.favPrice, { color: colors.text }]}>{fc.broiler ? `₹${fc.broiler.rate_value}/kg` : '—'}</Text>
            <Text style={[styles.favDate, { color: colors.textMuted }]}>{fc.broiler ? fc.broiler.effective_date : fc.egg ? fc.egg.effective_date : 'No data'}</Text>
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 18, paddingBottom: 46, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { color: '#bbf7d0', fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  greeting: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 2 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  locationPill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#dcfce7', paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.pill, marginTop: 12, gap: 5 },
  locationText: { color: '#14532d', fontWeight: '700', fontSize: 13 },
  noticeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 8 },
  noticeText: { color: '#d1fae5', fontSize: 11, flex: 1 },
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
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 18, marginTop: 18, marginBottom: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  linkText: { fontSize: 13, fontWeight: '700' },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginHorizontal: 16 },
  quickBtn: { width: '31%', borderRadius: RADIUS.md, paddingVertical: 12, alignItems: 'center', gap: 5 },
  quickText: { fontSize: 11.5, fontWeight: '700' },
  favRow: { marginHorizontal: 16, marginBottom: 8, borderRadius: RADIUS.md, padding: 14, flexDirection: 'row', alignItems: 'center', borderWidth: 1.5 },
  favName: { fontSize: 15, fontWeight: '800' },
  favSub: { fontSize: 12, marginTop: 2 },
  favPrice: { fontSize: 16, fontWeight: '800' },
  favDate: { fontSize: 10, marginTop: 2 },
});
