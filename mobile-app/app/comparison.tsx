import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { RADIUS, SHADOW } from '../constants/theme';
import { useApp } from '../storage/AppContext';
import { StatusBadge } from '../components/StatusBadge';

export default function ComparisonScreen() {
  const { liveRates, colors } = useApp();
  const [prod, setProd] = useState<'broiler-live' | 'egg-necc' | 'spent-hens'>('broiler-live');

  const ranked = useMemo(() => {
    const seen = new Set<string>();
    return liveRates
      .filter((r) => r.product_slug === prod)
      .filter((r) => {
        if (seen.has(r.market_slug)) return false;
        seen.add(r.market_slug);
        return true;
      })
      .sort((a, b) => b.rate_value - a.rate_value);
  }, [liveRates, prod]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.tabs, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        {[
          { k: 'broiler-live', l: 'Broilers' },
          { k: 'egg-necc', l: 'NECC Eggs' },
          { k: 'spent-hens', l: 'Cull Birds' },
        ].map((x) => (
          <TouchableOpacity
            key={x.k}
            style={[styles.tab, prod === x.k && { borderBottomColor: colors.primary }]}
            onPress={() => setProd(x.k as any)}
          >
            <Text style={[styles.tabText, { color: prod === x.k ? colors.primary : colors.textMuted }]}>
              {x.l}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 32 }}>
        {ranked.map((r, idx) => (
          <View key={`${r.id}-${r.market_slug}`} style={[styles.mRow, SHADOW, { backgroundColor: colors.surface }]}>
            <Text style={[styles.rank, { color: colors.primary }]}>#{idx + 1}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: colors.text }]}>{r.market} ({r.state})</Text>
              <Text style={[styles.meta, { color: colors.textMuted }]}>{r.effective_date} · {r.source}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.billing, { color: colors.text }]}>
                ₹{r.unit === 'INR/egg' ? r.rate_value.toFixed(2) : r.rate_value}
              </Text>
              <StatusBadge status={r.confidence_status} />
            </View>
          </View>
        ))}
        {ranked.length === 0 ? (
          <View style={[styles.card, SHADOW, { backgroundColor: colors.surface }]}>
            <Text style={[styles.name, { color: colors.text }]}>Rate unavailable</Text>
            <Text style={[styles.meta, { color: colors.textMuted }]}>No live comparison quotes loaded yet.</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2.5, borderBottomColor: 'transparent' },
  tabText: { fontSize: 12.5, fontWeight: '700' },
  card: { borderRadius: RADIUS.lg, padding: 16 },
  name: { fontSize: 14.5, fontWeight: '800' },
  meta: { fontSize: 11.5, marginTop: 2 },
  mRow: { borderRadius: RADIUS.md, padding: 14, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
  rank: { fontSize: 14, fontWeight: '900', width: 28 },
  billing: { fontSize: 18, fontWeight: '900', marginBottom: 2 },
});
