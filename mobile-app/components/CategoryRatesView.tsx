import React, { useMemo } from 'react';
import { Linking, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SHADOW } from '../constants/theme';
import { useApp } from '../storage/AppContext';
import { StatusBadge } from './StatusBadge';

export function CategoryRatesView({
  title,
  subtitle,
  categorySlugs,
  productSlugs,
}: {
  title: string;
  subtitle: string;
  categorySlugs?: string[];
  productSlugs?: string[];
}) {
  const { liveRates, loading, refreshLiveData, shareRateText, colors } = useApp();

  const rows = useMemo(() => {
    return liveRates.filter((r) => {
      if (categorySlugs && categorySlugs.includes(r.category_slug)) return true;
      if (productSlugs && productSlugs.includes(r.product_slug)) return true;
      return false;
    });
  }, [liveRates, categorySlugs, productSlugs]);

  const handleShareAll = () => {
    if (!rows.length) return;
    const lines = rows.slice(0, 15).map((r) => `${r.market}: ₹${r.rate_value} ${r.unit} (${r.effective_date})`);
    shareRateText(title, `${title}\n${lines.join('\n')}`);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 14, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refreshLiveData} colors={[colors.primary]} />}
    >
      <View style={[styles.banner, SHADOW, { backgroundColor: colors.surface }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.bTitle, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.bSub, { color: colors.textMuted }]}>{subtitle}</Text>
        </View>
        {rows.length > 0 ? (
          <TouchableOpacity onPress={handleShareAll} style={[styles.shareBtn, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="share-social-outline" size={18} color={colors.primary} />
          </TouchableOpacity>
        ) : null}
      </View>

      {rows.map((r, i) => (
        <View key={`${r.id}-${i}`} style={[styles.card, SHADOW, { backgroundColor: colors.surface }]}>
          <View style={styles.rowTop}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.mName, { color: colors.text }]}>{r.market}</Text>
              <Text style={[styles.meta, { color: colors.textMuted }]}>
                {r.state} · {r.product}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.val, { color: colors.text }]}>
                ₹{r.unit === 'INR/egg' ? r.rate_value.toFixed(2) : r.rate_value}
              </Text>
              <Text style={[styles.unit, { color: colors.textMuted }]}>{r.unit}</Text>
            </View>
          </View>
          <View style={styles.rowBot}>
            <Text style={[styles.dateText, { color: colors.textMuted }]}>
              Date: {r.effective_date}{!r.is_today ? ' (Outdated)' : ''}
              {r.change !== null && r.change !== undefined ? ` · ${r.change >= 0 ? '▲' : '▼'} ₹${Math.abs(r.change)}` : ''}
            </Text>
            <StatusBadge status={r.confidence_status} />
          </View>
          <TouchableOpacity onPress={() => r.source_url && Linking.openURL(r.source_url)}>
            <Text style={[styles.src, { color: colors.primary }]}>Source: {r.source}</Text>
          </TouchableOpacity>
        </View>
      ))}

      {rows.length === 0 ? (
        <View style={[styles.empty, SHADOW, { backgroundColor: colors.surface }]}>
          <Ionicons name="information-circle-outline" size={28} color={colors.textMuted} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Rate unavailable</Text>
          <Text style={[styles.emptySub, { color: colors.textMuted }]}>
            No authorised open source currently publishes this category. ENSN never fabricates or substitutes missing prices.
          </Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  banner: { borderRadius: RADIUS.lg, padding: 14, marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  bTitle: { fontSize: 16, fontWeight: '800' },
  bSub: { fontSize: 12, marginTop: 2 },
  shareBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: RADIUS.md, padding: 14, marginBottom: 9 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  mName: { fontSize: 14.5, fontWeight: '800' },
  meta: { fontSize: 11.5, marginTop: 2 },
  val: { fontSize: 19, fontWeight: '900' },
  unit: { fontSize: 11, fontWeight: '600' },
  rowBot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  dateText: { fontSize: 11, fontWeight: '600', flex: 1, marginRight: 8 },
  src: { fontSize: 10.5, fontWeight: '700', marginTop: 5 },
  empty: { borderRadius: RADIUS.lg, padding: 24, alignItems: 'center', marginTop: 12 },
  emptyTitle: { fontSize: 16, fontWeight: '800', marginTop: 8 },
  emptySub: { fontSize: 12, textAlign: 'center', marginTop: 6, lineHeight: 18 },
});
