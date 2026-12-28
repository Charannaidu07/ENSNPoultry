import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { COLORS, RADIUS, SHADOW } from '../constants/theme';
import { useApp } from '../storage/AppContext';
import { buildHistoricalSeries, MARKETS } from '../storage/seedData';
import { StatusBadge } from '../components/StatusBadge';

export default function PredictionsScreen() {
  const { selectedMarket } = useApp();
  const market = useMemo(
    () => MARKETS.find((m) => m.slug === selectedMarket) || MARKETS[0],
    [selectedMarket]
  );

  const forecast = useMemo(() => {
    const hist = buildHistoricalSeries(market.slug, 30);
    const vals = hist.map((p) => p.billing);
    const current = vals[vals.length - 1];
    const ma7 = vals.slice(-7).reduce((a, b) => a + b, 0) / 7;
    const momentum = (current - vals[vals.length - 8]) / 7;

    const horizons = [
      { label: "Tomorrow's estimate", days: 1, band: 3 },
      { label: '3-day forecast', days: 3, band: 5 },
      { label: '7-day outlook', days: 7, band: 8 },
    ].map((h) => {
      const est = Math.round(current + momentum * Math.min(h.days, 4) * 0.55);
      return {
        ...h,
        est,
        low: est - h.band,
        high: est + h.band,
        delta: est - current,
      };
    });

    const demand =
      current > ma7
        ? 'Firm buying momentum — current spot is above 7-day moving average.'
        : 'Balanced-to-soft demand — spot trading near or below 7-day average.';
    return { current, ma7: ma7.toFixed(1), horizons, demand };
  }, [market.slug]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 14, paddingBottom: 32 }}>
      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerTitle}>Estimates Only — Not Guaranteed Prices</Text>
        <Text style={styles.disclaimerText}>
          Production backend runs RandomForest/XGBoost/LightGBM/Prophet models evaluated against persistence baselines and displays uncertainty ranges. Offline view uses momentum heuristic on illustrative data.
        </Text>
      </View>

      <View style={[styles.summaryCard, SHADOW]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={styles.marketName}>{market.name} Broiler Billing</Text>
          <StatusBadge status="sample" />
        </View>
        <Text style={styles.currentVal}>₹{forecast.current}/kg</Text>
        <Text style={styles.meta}>7-Day MA: ₹{forecast.ma7}/kg</Text>
      </View>

      {forecast.horizons.map((h) => (
        <View key={h.days} style={[styles.fCard, SHADOW]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.fLabel}>{h.label}</Text>
            <Text style={styles.fRange}>
              Uncertainty range: ₹{h.low} – ₹{h.high}/kg
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.fVal}>₹{h.est}/kg</Text>
            <Text style={[styles.fDelta, { color: h.delta >= 0 ? COLORS.up : COLORS.down }]}>
              {h.delta >= 0 ? `↑ +₹${h.delta}` : `↓ -₹${Math.abs(h.delta)}`}
            </Text>
          </View>
        </View>
      ))}

      <View style={[styles.insightCard, SHADOW]}>
        <Text style={styles.iTitle}>Demand & Momentum Analysis</Text>
        <Text style={styles.iBody}>{forecast.demand}</Text>
      </View>
      <View style={[styles.insightCard, SHADOW]}>
        <Text style={styles.iTitle}>Seasonal & Input Cost Factors</Text>
        <Text style={styles.iBody}>
          Winter festival demand supports firmer broiler & egg rates. Watch maize (₹2,380/qtl sample) and soya DOC (₹38,500/t sample) as key feed cost drivers.
        </Text>
      </View>
      <View style={[styles.insightCard, SHADOW]}>
        <Text style={styles.iTitle}>Anomaly Detection Status</Text>
        <Text style={styles.iBody}>No unusual price spike flagged in the latest Chittoor/AP-TN illustrative series.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  disclaimer: { backgroundColor: COLORS.sampleBg, borderRadius: RADIUS.lg, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#ddd6fe' },
  disclaimerTitle: { fontSize: 13, fontWeight: '800', color: COLORS.sample },
  disclaimerText: { fontSize: 11, color: COLORS.textSecondary, marginTop: 4, lineHeight: 16 },
  summaryCard: { backgroundColor: '#fff', borderRadius: RADIUS.lg, padding: 16, marginBottom: 12 },
  marketName: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  currentVal: { fontSize: 32, fontWeight: '900', color: COLORS.text, marginTop: 4 },
  meta: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  fCard: { backgroundColor: '#fff', borderRadius: RADIUS.md, padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'center' },
  fLabel: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  fRange: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  fVal: { fontSize: 20, fontWeight: '900', color: COLORS.primary },
  fDelta: { fontSize: 12, fontWeight: '700', marginTop: 2 },
  insightCard: { backgroundColor: '#fff', borderRadius: RADIUS.md, padding: 14, marginBottom: 10 },
  iTitle: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  iBody: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4, lineHeight: 18 },
});
