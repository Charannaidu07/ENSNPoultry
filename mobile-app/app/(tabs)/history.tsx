import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { RADIUS, SHADOW } from '../../constants/theme';
import { LiveHistoryPoint, useApp } from '../../storage/AppContext';
import { HistoryChart } from '../../components/HistoryChart';

const RANGES = [
  { label: '7D', days: 7 },
  { label: '15D', days: 15 },
  { label: '30D', days: 30 },
  { label: '50D', days: 50 },
  { label: '90D', days: 90 },
  { label: '180D', days: 180 },
  { label: '1Y', days: 365 },
];

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { selectedMarket, liveMarkets, fetchHistory, colors, t } = useApp();
  const [days, setDays] = useState(50);
  const [product, setProduct] = useState<'egg-necc' | 'broiler' | 'spent-hens'>('egg-necc');
  const [loading, setLoading] = useState(true);
  const [series, setSeries] = useState<LiveHistoryPoint[]>([]);
  const [stats, setStats] = useState<Record<string, any>>({});

  const marketName = liveMarkets.find((m) => m.slug === selectedMarket)?.name || selectedMarket.toUpperCase();

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchHistory(selectedMarket, product, days).then((res) => {
      if (!active) return;
      setSeries(res.series);
      setStats(res.analytics);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [selectedMarket, product, days, fetchHistory]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}
      contentContainerStyle={{ paddingBottom: 28 }}
    >
      <View style={[styles.header, { backgroundColor: colors.primaryDark }]}>
        <Text style={styles.title}>Real Historical Price Analytics</Text>
        <Text style={styles.sub}>
          {marketName} · Permanent database archive (zero fabricated dates)
        </Text>
      </View>

      <View style={styles.metricRow}>
        {[
          { key: 'egg-necc', label: 'NECC Egg' },
          { key: 'broiler', label: 'Broiler' },
          { key: 'spent-hens', label: 'Cull Bird' },
        ].map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[
              styles.metricBtn,
              { backgroundColor: product === item.key ? colors.primary : colors.surface, borderColor: colors.border },
            ]}
            onPress={() => setProduct(item.key as any)}
          >
            <Text style={[styles.metricText, { color: product === item.key ? '#fff' : colors.textSecondary }]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 14, gap: 8, paddingVertical: 10 }}
      >
        {RANGES.map((r) => (
          <TouchableOpacity
            key={r.days}
            style={[
              styles.rangeChip,
              { backgroundColor: days === r.days ? colors.primaryDark : colors.surface, borderColor: colors.border },
            ]}
            onPress={() => setDays(r.days)}
          >
            <Text style={[styles.rangeText, { color: days === r.days ? '#fff' : colors.textSecondary }]}>
              {r.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={[styles.chartCard, SHADOW, { backgroundColor: colors.surface }]}>
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginVertical: 40 }} />
        ) : series.length >= 2 ? (
          <>
            <Text style={[styles.chartTitle, { color: colors.text }]}>
              {marketName} · {series.length} real day(s) ({series[0].date} → {series[series.length - 1].date})
            </Text>
            <HistoryChart
              labels={series.map((p) => p.date)}
              primary={series.map((p) => p.value)}
              primaryLabel={product === 'egg-necc' ? 'NECC ₹/egg' : '₹/kg'}
            />
          </>
        ) : (
          <View style={{ paddingVertical: 28, alignItems: 'center' }}>
            <Text style={[styles.chartTitle, { color: colors.text }]}>
              Historical data unavailable
            </Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              {series.length === 1
                ? `Only 1 real observation collected so far (${series[0].date}: ₹${series[0].value}). History accumulates automatically every day.`
                : 'No real historical records have been collected for this market/product yet.'}
            </Text>
          </View>
        )}
      </View>

      {series.length > 0 ? (
        <View style={styles.kpiGrid}>
          <View style={[styles.kpiCard, SHADOW, { backgroundColor: colors.surface }]}>
            <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>{t('highest')}</Text>
            <Text style={[styles.kpiVal, { color: colors.up }]}>₹{stats.highest ?? '—'}</Text>
          </View>
          <View style={[styles.kpiCard, SHADOW, { backgroundColor: colors.surface }]}>
            <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>{t('lowest')}</Text>
            <Text style={[styles.kpiVal, { color: colors.down }]}>₹{stats.lowest ?? '—'}</Text>
          </View>
          <View style={[styles.kpiCard, SHADOW, { backgroundColor: colors.surface }]}>
            <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>{t('average')}</Text>
            <Text style={[styles.kpiVal, { color: colors.text }]}>₹{stats.average ?? '—'}</Text>
          </View>
          <View style={[styles.kpiCard, SHADOW, { backgroundColor: colors.surface }]}>
            <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>Volatility</Text>
            <Text style={[styles.kpiVal, { color: colors.text }]}>{stats.volatility_pct ?? 0}%</Text>
          </View>
          <View style={[styles.kpiCard, SHADOW, { backgroundColor: colors.surface }]}>
            <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>Data Points</Text>
            <Text style={[styles.kpiVal, { color: colors.text }]}>{stats.count ?? series.length}</Text>
          </View>
          <View style={[styles.kpiCard, SHADOW, { backgroundColor: colors.surface }]}>
            <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>Move</Text>
            <Text style={[styles.kpiVal, { color: (stats.period_change ?? 0) >= 0 ? colors.up : colors.down }]}>
              {stats.period_change >= 0 ? `+₹${stats.period_change}` : `-₹${Math.abs(stats.period_change)}`}
            </Text>
          </View>
        </View>
      ) : null}

      <TouchableOpacity
        style={[styles.aiBanner, SHADOW, { backgroundColor: colors.sampleBg }]}
        onPress={() => router.push('/predictions')}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.aiTitle, { color: colors.sample }]}>AI Price Forecasts (Live ML Model)</Text>
          <Text style={[styles.aiSub, { color: colors.textSecondary }]}>
            RandomForest trained on real stored historical prices
          </Text>
        </View>
        <Text style={[styles.aiCta, { color: colors.sample }]}>Open →</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { padding: 16 },
  title: { color: '#fff', fontSize: 20, fontWeight: '800' },
  sub: { color: '#bbf7d0', fontSize: 12, marginTop: 2 },
  metricRow: { flexDirection: 'row', gap: 8, marginHorizontal: 14, marginTop: 12 },
  metricBtn: { flex: 1, paddingVertical: 10, borderRadius: RADIUS.md, alignItems: 'center', borderWidth: 1 },
  metricText: { fontSize: 13, fontWeight: '700' },
  rangeChip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: RADIUS.pill, borderWidth: 1 },
  rangeText: { fontSize: 12, fontWeight: '700' },
  chartCard: { marginHorizontal: 14, borderRadius: RADIUS.lg, padding: 14 },
  chartTitle: { fontSize: 13.5, fontWeight: '800', marginBottom: 8 },
  emptySub: { fontSize: 12, textAlign: 'center', lineHeight: 18, paddingHorizontal: 12 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginHorizontal: 14, marginTop: 14 },
  kpiCard: { width: '31%', borderRadius: RADIUS.md, padding: 12, alignItems: 'center' },
  kpiLabel: { fontSize: 10, fontWeight: '700', textAlign: 'center' },
  kpiVal: { fontSize: 16, fontWeight: '900', marginTop: 4 },
  aiBanner: { marginHorizontal: 14, marginTop: 16, borderRadius: RADIUS.lg, padding: 16, flexDirection: 'row', alignItems: 'center' },
  aiTitle: { fontSize: 14, fontWeight: '800' },
  aiSub: { fontSize: 12, marginTop: 2 },
  aiCta: { fontSize: 14, fontWeight: '800', marginLeft: 8 },
});
