import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { COLORS, RADIUS, SHADOW } from '../../constants/theme';
import { useApp } from '../../storage/AppContext';
import { buildSampleRates, CATEGORIES, MARKETS } from '../../storage/seedData';
import { StatusBadge } from '../../components/StatusBadge';

export default function RatesScreen() {
  const insets = useSafeAreaInsets();
  const { selectedMarket } = useApp();
  const [activeCat, setActiveCat] = useState<string>('all');
  const [query, setQuery] = useState('');

  const market = useMemo(
    () => MARKETS.find((m) => m.slug === selectedMarket) || MARKETS[0],
    [selectedMarket]
  );

  const allRates = useMemo(() => buildSampleRates(market.slug), [market.slug]);

  const filtered = useMemo(() => {
    return allRates.filter((r) => {
      if (activeCat !== 'all' && r.categorySlug !== activeCat) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          r.product.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q) ||
          (r.company || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allRates, activeCat, query]);

  const paper = market.paperRate;
  const billing = market.billingRate;
  const diff = paper - billing;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Daily Market Rates</Text>
        <Text style={styles.headerSub}>
          {market.name}, {market.state} · All 12 poultry categories
        </Text>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color={COLORS.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search broiler, egg, DOC, maize, Suguna..."
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
          />
        </View>
      </View>

      {/* Horizontal Category Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={{ paddingHorizontal: 14, gap: 8, paddingVertical: 10 }}
      >
        <TouchableOpacity
          style={[styles.chip, activeCat === 'all' && styles.chipActive]}
          onPress={() => setActiveCat('all')}
        >
          <Text style={[styles.chipText, activeCat === 'all' && styles.chipTextActive]}>
            All ({allRates.length})
          </Text>
        </TouchableOpacity>
        {CATEGORIES.map((c) => (
          <TouchableOpacity
            key={c.slug}
            style={[styles.chip, activeCat === c.slug && styles.chipActive]}
            onPress={() => setActiveCat(c.slug)}
          >
            <Text style={[styles.chipText, activeCat === c.slug && styles.chipTextActive]}>
              {c.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 28 }}>
        {/* Dedicated Paper vs Billing Module */}
        {(activeCat === 'all' || activeCat === 'broilers') && !query.trim() ? (
          <View style={[styles.pbCard, SHADOW]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={styles.pbTitle}>{market.name} Broiler Paper vs Billing</Text>
              <StatusBadge status="sample" />
            </View>
            <Text style={styles.pbSub}>
              Billing rates may differ by company, trader, bird weight & conditions.
            </Text>
            <View style={styles.pbGrid}>
              <View style={styles.pbCell}>
                <Text style={styles.pbLabel}>Paper Rate</Text>
                <Text style={styles.pbVal}>₹{paper}</Text>
                <Text style={styles.pbMeta}>↑ ₹{paper - market.prevPaperRate}/kg</Text>
              </View>
              <View style={[styles.pbCell, styles.pbHighlight]}>
                <Text style={styles.pbLabel}>Billing Rate</Text>
                <Text style={[styles.pbVal, { color: COLORS.primary }]}>₹{billing}</Text>
                <Text style={styles.pbMeta}>
                  Range ₹{billing - 2}–₹{billing + 2}
                </Text>
              </View>
              <View style={styles.pbCell}>
                <Text style={styles.pbLabel}>Difference</Text>
                <Text style={[styles.pbVal, { color: COLORS.accent }]}>₹{diff}</Text>
                <Text style={styles.pbMeta}>per kg</Text>
              </View>
            </View>
          </View>
        ) : null}

        {filtered.map((r) => {
          const ch = Number((r.rateValue - r.previousRate).toFixed(2));
          return (
            <View key={r.id} style={[styles.rateCard, SHADOW]}>
              <View style={styles.rateTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.catLabel}>
                    {r.category} · {r.rateType}
                  </Text>
                  <Text style={styles.prodName}>{r.product}</Text>
                  {r.company ? <Text style={styles.companyTag}>{r.company}</Text> : null}
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.price}>
                    ₹{r.unit === 'INR/egg' ? r.rateValue.toFixed(2) : r.rateValue}
                  </Text>
                  <Text style={styles.unit}>{r.unit}</Text>
                </View>
              </View>

              <View style={styles.metaRow}>
                <Text
                  style={[
                    styles.change,
                    { color: ch > 0 ? COLORS.up : ch < 0 ? COLORS.down : COLORS.textMuted },
                  ]}
                >
                  {ch > 0 ? `↑ ₹${ch}` : ch < 0 ? `↓ ₹${Math.abs(ch)}` : '— 0'} vs ₹
                  {r.unit === 'INR/egg' ? r.previousRate.toFixed(2) : r.previousRate}
                </Text>
                <StatusBadge status={r.verificationStatus} />
              </View>

              <Text style={styles.auditText}>
                Date: {r.effectiveDate} · Updated: {r.updatedTime} · Source: {r.source}
              </Text>
              {r.minOrderQty ? (
                <Text style={styles.auditText}>
                  MOQ: {r.minOrderQty} · Delivery: ₹{r.deliveryCharge}/unit
                </Text>
              ) : null}
            </View>
          );
        })}

        {filtered.length === 0 ? (
          <Text style={styles.empty}>No rates match your filter.</Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { backgroundColor: COLORS.primaryDark, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
  headerSub: { color: '#bbf7d0', fontSize: 12, marginTop: 2 },
  searchBox: {
    marginTop: 10,
    backgroundColor: '#fff',
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.text, padding: 0 },
  chipsScroll: { maxHeight: 54, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: COLORS.border },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  chipTextActive: { color: '#fff' },
  pbCard: { backgroundColor: '#fff', borderRadius: RADIUS.lg, padding: 14, marginBottom: 12 },
  pbTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  pbSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 3 },
  pbGrid: { flexDirection: 'row', gap: 8, marginTop: 12 },
  pbCell: { flex: 1, backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.md, padding: 10, alignItems: 'center' },
  pbHighlight: { backgroundColor: COLORS.primarySoft, borderWidth: 1, borderColor: '#bbf7d0' },
  pbLabel: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600' },
  pbVal: { fontSize: 22, fontWeight: '900', color: COLORS.text, marginTop: 2 },
  pbMeta: { fontSize: 10, color: COLORS.up, fontWeight: '700', marginTop: 2 },
  rateCard: { backgroundColor: '#fff', borderRadius: RADIUS.md, padding: 14, marginBottom: 10 },
  rateTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  catLabel: { fontSize: 11, color: COLORS.primary, fontWeight: '700', textTransform: 'uppercase' },
  prodName: { fontSize: 15, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  companyTag: { fontSize: 12, color: COLORS.accent, fontWeight: '700', marginTop: 2 },
  price: { fontSize: 20, fontWeight: '900', color: COLORS.text },
  unit: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  change: { fontSize: 12, fontWeight: '700' },
  auditText: { fontSize: 11, color: COLORS.textMuted, marginTop: 5 },
  empty: { textAlign: 'center', color: COLORS.textMuted, marginTop: 40, fontSize: 14 },
});
