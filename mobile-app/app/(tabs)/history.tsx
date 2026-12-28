import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { COLORS, RADIUS, SHADOW } from '../../constants/theme';
import { useApp } from '../../storage/AppContext';
import { buildHistoricalSeries, MARKETS } from '../../storage/seedData';
import { HistoryChart } from '../../components/HistoryChart';
import { StatusBadge } from '../../components/StatusBadge';

const RANGES = [
  { label: '7D', days: 7 },
  { label: '15D', days: 15 },
  { label: '30D', days: 30 },
  { label: '50D', days: 50 },
  { label: '90D', days: 90 },
  { label: '6M', days: 180 },
  { label: '1Y', days: 365 },
];

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { selectedMarket, t } = useApp();
  const [days, setDays] = useState(50);
  const [metric, setMetric] = useState<'broiler' | 'egg' | 'doc'>('broiler');

  const market = useMemo(
    () => MARKETS.find((m) => m.slug === selectedMarket) || MARKETS[0],
    [selectedMarket]
  );

  const fullSeries = useMemo(() => buildHistoricalSeries(market.slug, 365), [market.slug]);
  const sliced = useMemo(() => fullSeries.slice(-days), [fullSeries, days]);

  const stats = useMemo(() => {
    const vals = sliced.map((p) =>
      metric === 'broiler' ? p.billing : metric === 'egg' ? p.egg : p.doc
    );
    const high = Math.max(...vals);
    const low = Math.min(...vals);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const variance = vals.reduce((a, v) => a + Math.pow(v - avg, 2), 0) / vals.length;
    const volPct = avg > 0 ? ((Math.sqrt(variance) / avg) * 100).toFixed(2) : '0.00';
    const ma7 =
      vals.slice(-7).reduce((a, b) => a + b, 0) / Math.min(7, vals.length);
    const delta = vals[vals.length - 1] - vals[0];
    return {
      vals,
      high,
      low,
      avg: metric === 'egg' ? avg.toFixed(2) : avg.toFixed(1),
      ma7: metric === 'egg' ? ma7.toFixed(2) : ma7.toFixed(1),
      volPct,
      delta: metric === 'egg' ? delta.toFixed(2) : delta.toFixed(0),
    };
  }, [sliced, metric]);

  const unitLabel = metric === 'broiler' ? '₹/kg' : metric === 'egg' ? '₹/egg' : '₹/bird';

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={{ paddingBottom: 28 }}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Historical Price Analytics</Text>
        <Text style={styles.sub}>
          {market.name} · Permanent archive (never purged after 50 days)
        </Text>
      </View>

      <View style={styles.metricRow}>
        {[
          { key: 'broiler', label: 'Broiler' },
          { key: 'egg', label: 'NECC Egg' },
          { key: 'doc', label: 'DOC Chicks' },
        ].map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[styles.metricBtn, metric === item.key && styles.metricBtnActive]}
            onPress={() => setMetric(item.key as any)}
          >
            <Text style={[styles.metricText, metric === item.key && styles.metricTextActive]}>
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
            style={[styles.rangeChip, days === r.days && styles.rangeChipActive]}
            onPress={() => setDays(r.days)}
          >
            <Text style={[styles.rangeText, days === r.days && styles.rangeTextActive]}>
              {r.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={[styles.chartCard, SHADOW]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <Text style={styles.chartTitle}>
            {market.name} · Last {days} days ({unitLabel})
          </Text>
          <StatusBadge status="sample" />
        </View>
        <HistoryChart
          labels={sliced.map((p) => p.date)}
          primary={stats.vals}
          secondary={metric === 'broiler' ? sliced.map((p) => p.paper) : undefined}
          primaryLabel={metric === 'broiler' ? 'Billing' : metric === 'egg' ? 'NECC Egg' : 'DOC'}
          secondaryLabel="Paper"
        />
      </View>

      {/* KPI Tiles */}
      <View style={styles.kpiGrid}>
        <View style={[styles.kpiCard, SHADOW]}>
          <Text style={styles.kpiLabel}>{metric === 'broiler' ? t('highestBilling') : 'Highest'}</Text>
          <Text style={[styles.kpiVal, { color: COLORS.up }]}>₹{stats.high}</Text>
        </View>
        <View style={[styles.kpiCard, SHADOW]}>
          <Text style={styles.kpiLabel}>{metric === 'broiler' ? t('lowestBilling') : 'Lowest'}</Text>
          <Text style={[styles.kpiVal, { color: COLORS.down }]}>₹{stats.low}</Text>
        </View>
        <View style={[styles.kpiCard, SHADOW]}>
          <Text style={styles.kpiLabel}>{t('average')}</Text>
          <Text style={styles.kpiVal}>₹{stats.avg}</Text>
        </View>
        <View style={[styles.kpiCard, SHADOW]}>
          <Text style={styles.kpiLabel}>7-Day MA</Text>
          <Text style={styles.kpiVal}>₹{stats.ma7}</Text>
        </View>
        <View style={[styles.kpiCard, SHADOW]}>
          <Text style={styles.kpiLabel}>Volatility</Text>
          <Text style={styles.kpiVal}>{stats.volPct}%</Text>
        </View>
        <View style={[styles.kpiCard, SHADOW]}>
          <Text style={styles.kpiLabel}>Period Move</Text>
          <Text style={[styles.kpiVal, { color: Number(stats.delta) >= 0 ? COLORS.up : COLORS.down }]}>
            {Number(stats.delta) >= 0 ? `+₹${stats.delta}` : `-₹${Math.abs(Number(stats.delta))}`}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.aiBanner, SHADOW]}
        onPress={() => router.push('/predictions')}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.aiTitle}>AI Price Forecasts (Tomorrow, 3D, 7D)</Text>
          <Text style={styles.aiSub}>
            Estimated trends with uncertainty bands & anomaly detection
          </Text>
        </View>
        <Text style={styles.aiCta}>Open →</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { backgroundColor: COLORS.primaryDark, padding: 16 },
  title: { color: '#fff', fontSize: 20, fontWeight: '800' },
  sub: { color: '#bbf7d0', fontSize: 12, marginTop: 2 },
  metricRow: { flexDirection: 'row', gap: 8, marginHorizontal: 14, marginTop: 12 },
  metricBtn: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderRadius: RADIUS.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metricBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  metricText: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },
  metricTextActive: { color: '#fff' },
  rangeChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rangeChipActive: { backgroundColor: COLORS.primaryDark, borderColor: COLORS.primaryDark },
  rangeText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  rangeTextActive: { color: '#fff' },
  chartCard: { backgroundColor: '#fff', marginHorizontal: 14, borderRadius: RADIUS.lg, padding: 14 },
  chartTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginHorizontal: 14,
    marginTop: 14,
  },
  kpiCard: {
    width: '31%',
    backgroundColor: '#fff',
    borderRadius: RADIUS.md,
    padding: 12,
    alignItems: 'center',
  },
  kpiLabel: { fontSize: 10, color: COLORS.textMuted, fontWeight: '700', textAlign: 'center' },
  kpiVal: { fontSize: 17, fontWeight: '900', color: COLORS.text, marginTop: 4 },
  aiBanner: {
    marginHorizontal: 14,
    marginTop: 16,
    backgroundColor: COLORS.sampleBg,
    borderRadius: RADIUS.lg,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd6fe',
  },
  aiTitle: { fontSize: 14, fontWeight: '800', color: COLORS.sample },
  aiSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  aiCta: { fontSize: 14, fontWeight: '800', color: COLORS.sample, marginLeft: 8 },
});
