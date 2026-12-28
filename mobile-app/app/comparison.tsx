import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { COLORS, RADIUS, SHADOW } from '../constants/theme';
import { COMPANIES, MARKETS } from '../storage/seedData';
import { StatusBadge } from '../components/StatusBadge';

export default function ComparisonScreen() {
  const [mode, setMode] = useState<'companies' | 'markets'>('companies');

  const topMarkets = [...MARKETS]
    .filter((m) => m.priority <= 2)
    .sort((a, b) => b.billingRate - a.billingRate)
    .slice(0, 14);

  return (
    <View style={styles.container}>
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, mode === 'companies' && styles.tabActive]}
          onPress={() => setMode('companies')}
        >
          <Text style={[styles.tabText, mode === 'companies' && styles.tabTextActive]}>
            Company & Hatcheries
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, mode === 'markets' && styles.tabActive]}
          onPress={() => setMode('markets')}
        >
          <Text style={[styles.tabText, mode === 'markets' && styles.tabTextActive]}>
            Market Billing Compare
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 32 }}>
        {mode === 'companies' ? (
          <>
            <View style={styles.disclaimer}>
              <Text style={styles.disclaimerText}>
                These are proposed companies to cover, not confirmed data providers or partnerships. Sample rates shown for comparison layout.
              </Text>
            </View>
            {COMPANIES.map((c) => (
              <View key={c.slug} style={[styles.card, SHADOW]}>
                <View style={styles.rowTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{c.name}</Text>
                    <Text style={styles.meta}>
                      {c.type} · HQ: {c.headquarters}
                    </Text>
                  </View>
                  <StatusBadge status="sample" />
                </View>
                <Text style={styles.cats}>Categories: {c.categories.join(', ')}</Text>
                <View style={styles.priceRow}>
                  {c.chickRate ? (
                    <View style={styles.pBox}>
                      <Text style={styles.pLabel}>DOC Rate</Text>
                      <Text style={styles.pVal}>₹{c.chickRate}/bird</Text>
                    </View>
                  ) : null}
                  {c.feedRate ? (
                    <View style={styles.pBox}>
                      <Text style={styles.pLabel}>Feed (50kg)</Text>
                      <Text style={styles.pVal}>₹{c.feedRate}/bag</Text>
                    </View>
                  ) : null}
                  {c.moq ? (
                    <View style={styles.pBox}>
                      <Text style={styles.pLabel}>MOQ</Text>
                      <Text style={styles.pVal}>{c.moq}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.note}>
                  Delivery estimate: ₹{c.deliveryCharge ?? 0}/unit · {c.note}
                </Text>
              </View>
            ))}
          </>
        ) : (
          <>
            {topMarkets.map((m, idx) => (
              <View key={m.slug} style={[styles.mRow, SHADOW]}>
                <Text style={styles.rank}>#{idx + 1}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>
                    {m.name} ({m.stateCode})
                  </Text>
                  <Text style={styles.meta}>
                    Paper ₹{m.paperRate} · Diff ₹{m.paperRate - m.billingRate} · Egg ₹{m.eggRate.toFixed(2)}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.billing}>₹{m.billingRate}</Text>
                  <Text style={styles.unit}>INR/kg</Text>
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  tabs: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: COLORS.border },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2.5, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: COLORS.primary },
  tabText: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted },
  tabTextActive: { color: COLORS.primary },
  disclaimer: { backgroundColor: COLORS.warnBg, borderRadius: RADIUS.md, padding: 12, marginBottom: 12 },
  disclaimerText: { fontSize: 11, color: COLORS.warn, fontWeight: '600' },
  card: { backgroundColor: '#fff', borderRadius: RADIUS.lg, padding: 14, marginBottom: 10 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  name: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  meta: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  cats: { fontSize: 12, color: COLORS.primaryDark, fontWeight: '600', marginTop: 6 },
  priceRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  pBox: { flex: 1, backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.sm, padding: 8, alignItems: 'center' },
  pLabel: { fontSize: 10, color: COLORS.textMuted, fontWeight: '600' },
  pVal: { fontSize: 13, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  note: { fontSize: 11, color: COLORS.textMuted, marginTop: 8 },
  mRow: { backgroundColor: '#fff', borderRadius: RADIUS.md, padding: 14, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
  rank: { fontSize: 14, fontWeight: '900', color: COLORS.primary, width: 28 },
  billing: { fontSize: 18, fontWeight: '900', color: COLORS.text },
  unit: { fontSize: 10, color: COLORS.textMuted },
});
