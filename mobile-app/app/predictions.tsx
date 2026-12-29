import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { RADIUS, SHADOW } from '../constants/theme';
import { useApp } from '../storage/AppContext';

export default function PredictionsScreen() {
  const { selectedMarket, liveMarkets, fetchPredictions, colors } = useApp();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  const marketName = liveMarkets.find((m) => m.slug === selectedMarket)?.name || selectedMarket.toUpperCase();

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPredictions(selectedMarket, 'egg-necc').then((res) => {
      if (!active) return;
      setData(res);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [selectedMarket, fetchPredictions]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 32 }}>
      <View style={[styles.disclaimer, { backgroundColor: colors.sampleBg }]}>
        <Text style={[styles.disclaimerTitle, { color: colors.sample }]}>
          Estimates Only — Never Guaranteed Future Prices
        </Text>
        <Text style={[styles.disclaimerText, { color: colors.textSecondary }]}>
          Models train strictly on REAL stored historical rates and benchmark against a naive persistence baseline. When fewer than 17 real days exist, forecasts are honestly marked unavailable.
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : data && data.available ? (
        <>
          <View style={[styles.summaryCard, SHADOW, { backgroundColor: colors.surface }]}>
            <Text style={[styles.marketName, { color: colors.text }]}>
              {marketName} · {data.product}
            </Text>
            <Text style={[styles.currentVal, { color: colors.text }]}>
              ₹{data.current_rate} {data.unit}
            </Text>
            <Text style={[styles.meta, { color: colors.textMuted }]}>
              Trained on {data.data_points} real days · {data.model_name}
            </Text>
            <Text style={[styles.meta, { color: colors.textMuted }]}>
              Baseline MAE: ₹{data.baseline_mae} · Model MAE: ₹{data.model_mae}
            </Text>
          </View>

          {(data.forecasts || []).map((f: any) => (
            <View key={f.horizon_days} style={[styles.fCard, SHADOW, { backgroundColor: colors.surface }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.fLabel, { color: colors.text }]}>
                  {f.label} ({f.target_date})
                </Text>
                <Text style={[styles.fRange, { color: colors.textMuted }]}>
                  Range: ₹{f.lower_bound} – ₹{f.upper_bound}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.fVal, { color: colors.primary }]}>₹{f.predicted_rate}</Text>
                <Text style={[styles.fDelta, { color: f.delta >= 0 ? colors.up : colors.down }]}>
                  {f.delta >= 0 ? `↑ +₹${f.delta}` : `↓ -₹${Math.abs(f.delta)}`}
                </Text>
              </View>
            </View>
          ))}

          <View style={[styles.insightCard, SHADOW, { backgroundColor: colors.surface }]}>
            <Text style={[styles.iTitle, { color: colors.text }]}>Demand Analysis</Text>
            <Text style={[styles.iBody, { color: colors.textSecondary }]}>{data.demand_analysis}</Text>
          </View>
          <View style={[styles.insightCard, SHADOW, { backgroundColor: colors.surface }]}>
            <Text style={[styles.iTitle, { color: colors.text }]}>Seasonal Note</Text>
            <Text style={[styles.iBody, { color: colors.textSecondary }]}>{data.seasonal_note}</Text>
          </View>
        </>
      ) : (
        <View style={[styles.summaryCard, SHADOW, { backgroundColor: colors.surface }]}>
          <Text style={[styles.marketName, { color: colors.text }]}>Forecast Unavailable</Text>
          <Text style={[styles.iBody, { color: colors.textMuted, marginTop: 6 }]}>
            {data?.message || 'Insufficient real historical data collected yet.'}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  disclaimer: { borderRadius: RADIUS.lg, padding: 14, marginBottom: 12 },
  disclaimerTitle: { fontSize: 13, fontWeight: '800' },
  disclaimerText: { fontSize: 11, marginTop: 4, lineHeight: 16 },
  summaryCard: { borderRadius: RADIUS.lg, padding: 16, marginBottom: 12 },
  marketName: { fontSize: 15, fontWeight: '800' },
  currentVal: { fontSize: 30, fontWeight: '900', marginTop: 4 },
  meta: { fontSize: 11.5, marginTop: 3 },
  fCard: { borderRadius: RADIUS.md, padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'center' },
  fLabel: { fontSize: 14, fontWeight: '800' },
  fRange: { fontSize: 11, marginTop: 2 },
  fVal: { fontSize: 20, fontWeight: '900' },
  fDelta: { fontSize: 12, fontWeight: '700', marginTop: 2 },
  insightCard: { borderRadius: RADIUS.md, padding: 14, marginBottom: 10 },
  iTitle: { fontSize: 13, fontWeight: '800' },
  iBody: { fontSize: 12, marginTop: 4, lineHeight: 18 },
});
