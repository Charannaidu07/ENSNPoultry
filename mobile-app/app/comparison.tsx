import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { RADIUS, SHADOW } from '../constants/theme';
import { useApp } from '../storage/AppContext';
import { COMPANIES } from '../storage/seedData';
import { StatusBadge } from '../components/StatusBadge';

export default function ComparisonScreen() {
  const { liveRates, colors } = useApp();
  const [mode, setMode] = useState<'markets' | 'companies'>('markets');

  const broilerCompare = useMemo(() => {
    return liveRates
      .filter((r) => r.product_slug === 'broiler-live' || r.product_slug === 'broiler-billing')
      .sort((a, b) => b.rate_value - a.rate_value);
  }, [liveRates]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.tabs, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.tab, mode === 'markets' && { borderBottomColor: colors.primary }]}
          onPress={() => setMode('markets')}
        >
          <Text style={[styles.tabText, { color: mode === 'markets' ? colors.primary : colors.textMuted }]}>
            Live Market Broilers ({broilerCompare.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, mode === 'companies' && { borderBottomColor: colors.primary }]}
          onPress={() => setMode('companies')}
        >
          <Text style={[styles.tabText, { color: mode === 'companies' ? colors.primary : colors.textMuted }]}>
            Company Directory
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 32 }}>
        {mode === 'markets' ? (
          broilerCompare.length > 0 ? (
            broilerCompare.map((r, idx) => (
              <View key={`${r.id}-${r.market_slug}`} style={[styles.mRow, SHADOW, { backgroundColor: colors.surface }]}>
                <Text style={[styles.rank, { color: colors.primary }]}>#{idx + 1}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.name, { color: colors.text }]}>
                    {r.market} ({r.state})
                  </Text>
                  <Text style={[styles.meta, { color: colors.textMuted }]}>
                    {r.effective_date} · {r.source}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.billing, { color: colors.text }]}>₹{r.rate_value}</Text>
                  <StatusBadge status={r.verification_status} />
                </View>
              </View>
            ))
          ) : (
            <View style={[styles.card, SHADOW, { backgroundColor: colors.surface }]}>
              <Text style={[styles.name, { color: colors.text }]}>Rate unavailable</Text>
              <Text style={[styles.meta, { color: colors.textMuted }]}>
                No live broiler comparison quotes loaded yet. Pull to refresh on Home.
              </Text>
            </View>
          )
        ) : (
          <>
            <View style={[styles.disclaimer, { backgroundColor: colors.warnBg }]}>
              <Text style={[styles.disclaimerText, { color: colors.warn }]}>
                Company-wise chick & feed feeds require authorised hatchery/integrator APIs or opt-in WhatsApp sheets. Zero fabricated prices are shown.
              </Text>
            </View>
            {COMPANIES.map((c) => (
              <View key={c.slug} style={[styles.card, SHADOW, { backgroundColor: colors.surface }]}>
                <Text style={[styles.name, { color: colors.text }]}>{c.name}</Text>
                <Text style={[styles.meta, { color: colors.textMuted }]}>
                  {c.type} · HQ: {c.headquarters}
                </Text>
                <Text style={[styles.cats, { color: colors.primary }]}>
                  Categories: {c.categories.join(', ')}
                </Text>
                <Text style={[styles.note, { color: colors.textMuted }]}>
                  Live price feed: Rate unavailable (pending verified partner integration)
                </Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2.5, borderBottomColor: 'transparent' },
  tabText: { fontSize: 12.5, fontWeight: '700' },
  disclaimer: { borderRadius: RADIUS.md, padding: 12, marginBottom: 12 },
  disclaimerText: { fontSize: 11, fontWeight: '600', lineHeight: 16 },
  card: { borderRadius: RADIUS.lg, padding: 14, marginBottom: 10 },
  name: { fontSize: 14.5, fontWeight: '800' },
  meta: { fontSize: 11.5, marginTop: 2 },
  cats: { fontSize: 12, fontWeight: '600', marginTop: 6 },
  note: { fontSize: 11, marginTop: 6 },
  mRow: { borderRadius: RADIUS.md, padding: 14, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
  rank: { fontSize: 14, fontWeight: '900', width: 28 },
  billing: { fontSize: 18, fontWeight: '900', marginBottom: 2 },
});
