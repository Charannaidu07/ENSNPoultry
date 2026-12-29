import React, { useMemo, useState } from 'react';
import {
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SHADOW } from '../../constants/theme';
import { useApp } from '../../storage/AppContext';
import { CATEGORIES } from '../../storage/seedData';
import { StatusBadge } from '../../components/StatusBadge';

export default function RatesScreen() {
  const insets = useSafeAreaInsets();
  const { selectedMarket, liveRates, liveMarkets, loading, refreshLiveData, colors, t } = useApp();
  const [activeCat, setActiveCat] = useState<string>('all');
  const [scope, setScope] = useState<'selected' | 'all_markets'>('selected');
  const [query, setQuery] = useState('');

  const marketMeta = liveMarkets.find((m) => m.slug === selectedMarket);

  const filtered = useMemo(() => {
    return liveRates.filter((r) => {
      if (scope === 'selected' && r.market_slug !== selectedMarket) return false;
      if (activeCat !== 'all' && r.category_slug !== activeCat) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          r.market.toLowerCase().includes(q) ||
          r.state.toLowerCase().includes(q) ||
          r.product.toLowerCase().includes(q) ||
          r.source.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [liveRates, scope, selectedMarket, activeCat, query]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <View style={[styles.header, { backgroundColor: colors.primaryDark }]}>
        <Text style={styles.headerTitle}>Live Market Rates</Text>
        <Text style={styles.headerSub}>
          {scope === 'selected' ? marketMeta?.name || selectedMarket.toUpperCase() : 'All India'} · Real collected feeds
        </Text>
        <View style={styles.scopeRow}>
          <TouchableOpacity
            style={[styles.scopeBtn, scope === 'selected' && styles.scopeActive]}
            onPress={() => setScope('selected')}
          >
            <Text style={[styles.scopeText, scope === 'selected' && styles.scopeTextActive]}>
              {marketMeta?.name || 'Selected'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.scopeBtn, scope === 'all_markets' && styles.scopeActive]}
            onPress={() => setScope('all_markets')}
          >
            <Text style={[styles.scopeText, scope === 'all_markets' && styles.scopeTextActive]}>
              All Markets ({liveRates.length})
            </Text>
          </TouchableOpacity>
        </View>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color="#64748b" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search market, broiler, egg, cull..."
            placeholderTextColor="#64748b"
            style={styles.searchInput}
          />
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.chipsScroll, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}
        contentContainerStyle={{ paddingHorizontal: 14, gap: 8, paddingVertical: 10 }}
      >
        <TouchableOpacity
          style={[styles.chip, { borderColor: colors.border, backgroundColor: activeCat === 'all' ? colors.primary : colors.surfaceAlt }]}
          onPress={() => setActiveCat('all')}
        >
          <Text style={[styles.chipText, { color: activeCat === 'all' ? '#fff' : colors.textSecondary }]}>
            All
          </Text>
        </TouchableOpacity>
        {CATEGORIES.map((c) => (
          <TouchableOpacity
            key={c.slug}
            style={[styles.chip, { borderColor: colors.border, backgroundColor: activeCat === c.slug ? colors.primary : colors.surfaceAlt }]}
            onPress={() => setActiveCat(c.slug)}
          >
            <Text style={[styles.chipText, { color: activeCat === c.slug ? '#fff' : colors.textSecondary }]}>
              {c.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        contentContainerStyle={{ padding: 14, paddingBottom: 28 }}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refreshLiveData} colors={[colors.primary]} />
        }
      >
        {filtered.map((r) => (
          <View key={`${r.id}-${r.source}`} style={[styles.rateCard, SHADOW, { backgroundColor: colors.surface }]}>
            <View style={styles.rateTop}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.catLabel, { color: colors.primary }]}>
                  {r.market}, {r.state} · {r.category}
                </Text>
                <Text style={[styles.prodName, { color: colors.text }]}>{r.product}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.price, { color: colors.text }]}>
                  ₹{r.unit === 'INR/egg' ? r.rate_value.toFixed(2) : r.rate_value}
                </Text>
                <Text style={[styles.unit, { color: colors.textMuted }]}>{r.unit}</Text>
              </View>
            </View>

            <View style={styles.metaRow}>
              <Text
                style={[
                  styles.change,
                  {
                    color:
                      r.change && r.change > 0
                        ? colors.up
                        : r.change && r.change < 0
                        ? colors.down
                        : colors.textMuted,
                  },
                ]}
              >
                {r.change === null || r.change === undefined
                  ? 'No prior day comparison'
                  : r.change > 0
                  ? `▲ ₹${r.change}`
                  : r.change < 0
                  ? `▼ ₹${Math.abs(r.change)}`
                  : 'No change'}
                {!r.is_today ? ` · ${t('outdated')} (${r.effective_date})` : ` · ${r.effective_date}`}
              </Text>
              <StatusBadge status={r.verification_status} />
            </View>

            <TouchableOpacity onPress={() => r.source_url && Linking.openURL(r.source_url)}>
              <Text style={[styles.auditText, { color: colors.textMuted }]}>
                Source: {r.source} · Rev #{r.revision_number}
                {r.collected_at ? ` · Collected ${r.collected_at.slice(0, 16).replace('T', ' ')}` : ''}
              </Text>
            </TouchableOpacity>
          </View>
        ))}

        {filtered.length === 0 ? (
          <View style={[styles.emptyCard, SHADOW, { backgroundColor: colors.surface }]}>
            <Ionicons name="information-circle-outline" size={28} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>{t('rateUnavailable')}</Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              No real rate has been published by an authorised open source for this filter yet. We never generate fake or placeholder rates.
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
  headerSub: { color: '#bbf7d0', fontSize: 12, marginTop: 2 },
  scopeRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  scopeBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: RADIUS.pill, backgroundColor: 'rgba(255,255,255,0.16)' },
  scopeActive: { backgroundColor: '#dcfce7' },
  scopeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  scopeTextActive: { color: '#14532d' },
  searchBox: { marginTop: 10, backgroundColor: '#fff', borderRadius: RADIUS.md, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  searchInput: { flex: 1, fontSize: 13, color: '#0f172a', padding: 0 },
  chipsScroll: { maxHeight: 54, borderBottomWidth: 1 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: RADIUS.pill, borderWidth: 1 },
  chipText: { fontSize: 12, fontWeight: '700' },
  rateCard: { borderRadius: RADIUS.md, padding: 14, marginBottom: 10 },
  rateTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  catLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  prodName: { fontSize: 15, fontWeight: '800', marginTop: 2 },
  price: { fontSize: 20, fontWeight: '900' },
  unit: { fontSize: 11, fontWeight: '600' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  change: { fontSize: 11.5, fontWeight: '700', flex: 1, marginRight: 8 },
  auditText: { fontSize: 10.5, marginTop: 6 },
  emptyCard: { borderRadius: RADIUS.lg, padding: 24, alignItems: 'center', marginTop: 20 },
  emptyTitle: { fontSize: 16, fontWeight: '800', marginTop: 8 },
  emptySub: { fontSize: 12, textAlign: 'center', marginTop: 6, lineHeight: 18 },
});
