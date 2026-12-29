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
import { LiveRate, useApp } from '../../storage/AppContext';
import { CATEGORIES } from '../../storage/seedData';
import { StatusBadge } from '../../components/StatusBadge';

// Strict user-requested state priority order: AP -> TN -> KA -> TG on top, then remaining!
const STATE_PRIORITY: Record<string, number> = {
  'Andhra Pradesh': 1,
  'Tamil Nadu': 2,
  'Karnataka': 3,
  'Telangana': 4,
};

const STATE_BADGE: Record<string, string> = {
  'Andhra Pradesh': 'AP',
  'Tamil Nadu': 'TN',
  'Karnataka': 'KA',
  'Telangana': 'TG',
};

export default function RatesScreen() {
  const insets = useSafeAreaInsets();
  const { selectedMarket, liveRates, liveMarkets, loading, refreshLiveData, shareRateText, colors, t } = useApp();
  const [viewMode, setViewMode] = useState<'by_state' | 'all' | 'selected'>('by_state');
  const [activeCat, setActiveCat] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [expandedStates, setExpandedStates] = useState<Record<string, boolean>>({
    'Andhra Pradesh': true,
    'Tamil Nadu': true,
    'Karnataka': false,
    'Telangana': false,
  });

  const marketMeta = liveMarkets.find((m) => m.slug === selectedMarket);

  const filtered = useMemo(() => {
    return liveRates.filter((r) => {
      if (viewMode === 'selected' && r.market_slug !== selectedMarket) return false;
      if (activeCat !== 'all' && r.category_slug !== activeCat) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          r.market.toLowerCase().includes(q) ||
          r.state.toLowerCase().includes(q) ||
          r.product.toLowerCase().includes(q) ||
          r.source.toLowerCase().includes(q) ||
          (r.rate_type || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [liveRates, viewMode, selectedMarket, activeCat, query]);

  const pulse = useMemo(() => {
    const up = filtered.filter((r) => r.change !== null && r.change !== undefined && r.change > 0).length;
    const down = filtered.filter((r) => r.change !== null && r.change !== undefined && r.change < 0).length;
    const fresh = filtered.filter((r) => r.is_today).length;
    const markets = new Set(filtered.map((r) => r.market_slug)).size;
    return { up, down, fresh, markets, total: filtered.length };
  }, [filtered]);

  const stateGroups = useMemo(() => {
    const map: Record<string, LiveRate[]> = {};
    for (const r of filtered) {
      const st = r.state || 'All India';
      if (!map[st]) map[st] = [];
      map[st].push(r);
    }
    return Object.entries(map)
      .sort(([a, ra], [b, rb]) => {
        const pa = STATE_PRIORITY[a] ?? 99;
        const pb = STATE_PRIORITY[b] ?? 99;
        if (pa !== pb) return pa - pb;
        return rb.length - ra.length;
      })
      .map(([state, rates]) => {
        const broilers = rates.filter((r) => r.category_slug === 'broilers').map((r) => r.rate_value);
        const eggs = rates.filter((r) => r.product_slug === 'egg-necc').map((r) => r.rate_value);
        const culls = rates.filter((r) => r.product_slug === 'spent-hens').map((r) => r.rate_value);
        const billings = rates.filter((r) => r.product_slug === 'broiler-billing').map((r) => r.rate_value);
        const upCount = rates.filter((r) => r.change !== null && r.change !== undefined && r.change > 0).length;
        const downCount = rates.filter((r) => r.change !== null && r.change !== undefined && r.change < 0).length;
        const avg = (arr: number[]) => (arr.length ? arr.reduce((x, y) => x + y, 0) / arr.length : null);
        return {
          state,
          rates: [...rates].sort((a, b) => a.category_slug.localeCompare(b.category_slug) || a.market.localeCompare(b.market)),
          marketCount: new Set(rates.map((r) => r.market_slug)).size,
          broilerAvg: avg(broilers),
          broilerMin: broilers.length ? Math.min(...broilers) : null,
          broilerMax: broilers.length ? Math.max(...broilers) : null,
          billingAvg: avg(billings),
          eggAvg: avg(eggs),
          cullAvg: avg(culls),
          upCount,
          downCount,
        };
      });
  }, [filtered]);

  const toggleState = (st: string) =>
    setExpandedStates((prev) => ({ ...prev, [st]: !prev[st] }));

  const renderRateCard = (r: LiveRate, idx: number) => (
    <View key={`${r.id}-${r.market_slug}-${r.product_slug}-${idx}`} style={[styles.rateCard, SHADOW, { backgroundColor: colors.surface }]}>
      <View style={styles.rateTop}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.catLabel, { color: colors.primary }]}>
            {r.market} · {(r.rate_type || r.category).toUpperCase()}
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

      {r.product_slug === 'egg-necc' ? (
        <View style={[styles.eggConv, { backgroundColor: colors.primarySoft }]}>
          <Text style={[styles.convText, { color: colors.primaryDark }]}>
            100 eggs: ₹{Math.round(r.rate_value * 100)} · Tray (30): ₹{(r.rate_value * 30).toFixed(1)} · Peti (210): ₹{Math.round(r.rate_value * 210)}
          </Text>
        </View>
      ) : null}

      <View style={styles.metaRow}>
        <Text
          style={[
            styles.change,
            { color: r.change && r.change > 0 ? colors.up : r.change && r.change < 0 ? colors.down : colors.textMuted },
          ]}
        >
          {r.change === null || r.change === undefined
            ? r.effective_date
            : r.change > 0
            ? `▲ ₹${r.change}${r.change_pct ? ` (+${r.change_pct}%)` : ''} · ${r.effective_date}`
            : r.change < 0
            ? `▼ ₹${Math.abs(r.change)}${r.change_pct ? ` (${r.change_pct}%)` : ''} · ${r.effective_date}`
            : `— 0 · ${r.effective_date}`}
          {!r.is_today ? ' (Outdated)' : ''}
        </Text>
        <StatusBadge status={r.confidence_status} />
      </View>

      <View style={styles.auditRow}>
        <TouchableOpacity onPress={() => r.source_url && Linking.openURL(r.source_url)} style={{ flex: 1 }}>
          <Text style={[styles.auditText, { color: colors.textMuted }]} numberOfLines={1}>
            {r.source} · Rev #{r.revision_number}
            {r.confidence_score ? ` · ${Math.round(r.confidence_score * 100)}% conf.` : ''}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() =>
            shareRateText(
              `${r.market} ${r.product}`,
              `${r.market} (${r.state})\n${r.product}: ₹${r.rate_value} ${r.unit}\nDate: ${r.effective_date}\nSource: ${r.source}`
            )
          }
        >
          <Ionicons name="share-social-outline" size={16} color={colors.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <View style={[styles.header, { backgroundColor: colors.primaryDark }]}>
        <Text style={styles.headerTitle}>State-Wise & All Poultry Rates</Text>
        <Text style={styles.headerSub}>Priority: AP · TN · KA · TG pinned on top</Text>
        <View style={styles.scopeRow}>
          {[
            { k: 'by_state', l: 'By State' },
            { k: 'all', l: `All (${liveRates.length})` },
            { k: 'selected', l: marketMeta?.name || 'My Market' },
          ].map((x) => (
            <TouchableOpacity
              key={x.k}
              style={[styles.scopeBtn, viewMode === x.k && styles.scopeActive]}
              onPress={() => setViewMode(x.k as any)}
            >
              <Text style={[styles.scopeText, viewMode === x.k && styles.scopeTextActive]}>{x.l}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color="#64748b" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search AP, TN, Chittoor, billing, paper, egg, soya..."
            placeholderTextColor="#64748b"
            style={styles.searchInput}
          />
        </View>
      </View>

      {/* Complete Live Market Pulse Strip */}
      <View style={[styles.pulseBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.pulseCell}>
          <Text style={[styles.pulseVal, { color: colors.text }]}>{pulse.total}</Text>
          <Text style={[styles.pulseLbl, { color: colors.textMuted }]}>Quotes</Text>
        </View>
        <View style={styles.pulseCell}>
          <Text style={[styles.pulseVal, { color: colors.primary }]}>{pulse.markets}</Text>
          <Text style={[styles.pulseLbl, { color: colors.textMuted }]}>Markets</Text>
        </View>
        <View style={styles.pulseCell}>
          <Text style={[styles.pulseVal, { color: colors.info }]}>{pulse.fresh}</Text>
          <Text style={[styles.pulseLbl, { color: colors.textMuted }]}>Today</Text>
        </View>
        <View style={styles.pulseCell}>
          <Text style={[styles.pulseVal, { color: colors.up }]}>▲{pulse.up}</Text>
          <Text style={[styles.pulseLbl, { color: colors.textMuted }]}>Up</Text>
        </View>
        <View style={styles.pulseCell}>
          <Text style={[styles.pulseVal, { color: colors.down }]}>▼{pulse.down}</Text>
          <Text style={[styles.pulseLbl, { color: colors.textMuted }]}>Down</Text>
        </View>
      </View>

      {/* Category Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.chipsScroll, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}
        contentContainerStyle={{ paddingHorizontal: 14, gap: 8, paddingVertical: 8 }}
      >
        <TouchableOpacity
          style={[styles.chip, { borderColor: colors.border, backgroundColor: activeCat === 'all' ? colors.primary : colors.surfaceAlt }]}
          onPress={() => setActiveCat('all')}
        >
          <Text style={[styles.chipText, { color: activeCat === 'all' ? '#fff' : colors.textSecondary }]}>All</Text>
        </TouchableOpacity>
        {CATEGORIES.map((c) => (
          <TouchableOpacity
            key={c.slug}
            style={[styles.chip, { borderColor: colors.border, backgroundColor: activeCat === c.slug ? colors.primary : colors.surfaceAlt }]}
            onPress={() => setActiveCat(c.slug)}
          >
            <Text style={[styles.chipText, { color: activeCat === c.slug ? '#fff' : colors.textSecondary }]}>{c.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        contentContainerStyle={{ padding: 12, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refreshLiveData} colors={[colors.primary]} />}
      >
        {viewMode === 'by_state' ? (
          stateGroups.map((g) => {
            const isOpen = expandedStates[g.state] ?? false;
            const code = STATE_BADGE[g.state];
            const isPriority = Boolean(code);
            return (
              <View key={g.state} style={{ marginBottom: 10 }}>
                <TouchableOpacity
                  style={[
                    styles.stateCard,
                    SHADOW,
                    {
                      backgroundColor: colors.surface,
                      borderColor: isPriority ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => toggleState(g.state)}
                >
                  <View style={styles.stateTop}>
                    <View style={[styles.stateCode, { backgroundColor: isPriority ? colors.primary : colors.surfaceAlt }]}>
                      <Text style={{ color: isPriority ? '#fff' : colors.textSecondary, fontWeight: '900', fontSize: 12 }}>
                        {code || g.state.slice(0, 2).toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.stateTitle, { color: colors.text }]}>
                        {g.state} {isPriority ? '★' : ''}
                      </Text>
                      <Text style={[styles.stateSub, { color: colors.textMuted }]}>
                        {g.marketCount} markets · {g.rates.length} quotes · ▲{g.upCount} ▼{g.downCount}
                      </Text>
                    </View>
                    <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
                  </View>

                  <View style={styles.stateStats}>
                    {g.broilerAvg !== null ? (
                      <View style={[styles.sPill, { backgroundColor: colors.primarySoft }]}>
                        <Text style={[styles.sPillLbl, { color: colors.textMuted }]}>Broiler</Text>
                        <Text style={[styles.sPillVal, { color: colors.primaryDark }]}>
                          ₹{Math.round(g.broilerAvg)} ({g.broilerMin}–{g.broilerMax})
                        </Text>
                      </View>
                    ) : null}
                    {g.billingAvg !== null ? (
                      <View style={[styles.sPill, { backgroundColor: colors.accentLight }]}>
                        <Text style={[styles.sPillLbl, { color: colors.textMuted }]}>Billing</Text>
                        <Text style={[styles.sPillVal, { color: colors.accent }]}>₹{Math.round(g.billingAvg)}</Text>
                      </View>
                    ) : null}
                    {g.eggAvg !== null ? (
                      <View style={[styles.sPill, { backgroundColor: colors.infoBg }]}>
                        <Text style={[styles.sPillLbl, { color: colors.textMuted }]}>NECC Egg</Text>
                        <Text style={[styles.sPillVal, { color: colors.info }]}>
                          ₹{g.eggAvg.toFixed(2)} (₹{Math.round(g.eggAvg * 100)}/100)
                        </Text>
                      </View>
                    ) : null}
                    {g.cullAvg !== null ? (
                      <View style={[styles.sPill, { backgroundColor: colors.surfaceAlt }]}>
                        <Text style={[styles.sPillLbl, { color: colors.textMuted }]}>Cull</Text>
                        <Text style={[styles.sPillVal, { color: colors.text }]}>₹{Math.round(g.cullAvg)}</Text>
                      </View>
                    ) : null}
                  </View>
                </TouchableOpacity>
                {isOpen ? (
                  <View style={{ paddingLeft: 6, marginTop: 6 }}>
                    {g.rates.map((r, idx) => renderRateCard(r, idx))}
                  </View>
                ) : null}
              </View>
            );
          })
        ) : (
          filtered.map((r, idx) => renderRateCard(r, idx))
        )}

        {filtered.length === 0 ? (
          <View style={[styles.emptyCard, SHADOW, { backgroundColor: colors.surface }]}>
            <Ionicons name="information-circle-outline" size={28} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>{t('rateUnavailable')}</Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              No live rate collected for this filter yet.
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 12 },
  headerTitle: { color: '#fff', fontSize: 19, fontWeight: '800' },
  headerSub: { color: '#bbf7d0', fontSize: 11.5, marginTop: 1 },
  scopeRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  scopeBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: RADIUS.pill, backgroundColor: 'rgba(255,255,255,0.16)' },
  scopeActive: { backgroundColor: '#dcfce7' },
  scopeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  scopeTextActive: { color: '#14532d' },
  searchBox: { marginTop: 8, backgroundColor: '#fff', borderRadius: RADIUS.md, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 7, gap: 6 },
  searchInput: { flex: 1, fontSize: 12.5, color: '#0f172a', padding: 0 },
  pulseBar: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1 },
  pulseCell: { flex: 1, alignItems: 'center' },
  pulseVal: { fontSize: 14, fontWeight: '900' },
  pulseLbl: { fontSize: 9.5, fontWeight: '600' },
  chipsScroll: { maxHeight: 48, borderBottomWidth: 1 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.pill, borderWidth: 1 },
  chipText: { fontSize: 11.5, fontWeight: '700' },
  stateCard: { borderRadius: RADIUS.lg, padding: 13, borderWidth: 1.5 },
  stateTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stateCode: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  stateTitle: { fontSize: 15.5, fontWeight: '900' },
  stateSub: { fontSize: 11, marginTop: 1 },
  stateStats: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  sPill: { borderRadius: RADIUS.sm, paddingHorizontal: 9, paddingVertical: 5 },
  sPillLbl: { fontSize: 9, fontWeight: '700', textTransform: 'uppercase' },
  sPillVal: { fontSize: 12, fontWeight: '800', marginTop: 1 },
  rateCard: { borderRadius: RADIUS.md, padding: 12, marginBottom: 7 },
  rateTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  catLabel: { fontSize: 10.5, fontWeight: '700' },
  prodName: { fontSize: 14, fontWeight: '800', marginTop: 1 },
  price: { fontSize: 19, fontWeight: '900' },
  unit: { fontSize: 10.5, fontWeight: '600' },
  eggConv: { borderRadius: RADIUS.sm, paddingHorizontal: 8, paddingVertical: 5, marginTop: 6 },
  convText: { fontSize: 10.5, fontWeight: '700' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 7 },
  change: { fontSize: 11, fontWeight: '700', flex: 1, marginRight: 6 },
  auditRow: { flexDirection: 'row', alignItems: 'center', marginTop: 5, gap: 8 },
  auditText: { fontSize: 10 },
  emptyCard: { borderRadius: RADIUS.lg, padding: 24, alignItems: 'center', marginTop: 16 },
  emptyTitle: { fontSize: 16, fontWeight: '800', marginTop: 8 },
  emptySub: { fontSize: 12, textAlign: 'center', marginTop: 6 },
});
