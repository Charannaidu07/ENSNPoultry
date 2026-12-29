import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SHADOW } from '../constants/theme';
import { useApp } from '../storage/AppContext';

export default function MarketsScreen() {
  const router = useRouter();
  const { selectedMarket, setSelectedMarket, favourites, toggleFavourite, liveMarkets, colors } = useApp();
  const [priorityFilter, setPriorityFilter] = useState<number>(0);
  const [liveOnly, setLiveOnly] = useState(false);
  const [search, setSearch] = useState('');

  const STATE_ORDER: Record<string, number> = {
    'Andhra Pradesh': 1,
    'Tamil Nadu': 2,
    Karnataka: 3,
    Telangana: 4,
  };

  const filtered = useMemo(() => {
    return liveMarkets
      .filter((m) => {
        if (liveOnly && !m.has_live_rates) return false;
        if (priorityFilter > 0 && m.priority !== priorityFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            m.name.toLowerCase().includes(q) ||
            m.state.toLowerCase().includes(q) ||
            (m.district || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const sa = STATE_ORDER[a.state] ?? 99;
        const sb = STATE_ORDER[b.state] ?? 99;
        if (sa !== sb) return sa - sb;
        if (a.has_live_rates !== b.has_live_rates) return a.has_live_rates ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }, [liveMarkets, priorityFilter, liveOnly, search]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.top, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TextInput
          style={[styles.search, { backgroundColor: colors.surfaceAlt, borderColor: colors.border, color: colors.text }]}
          placeholder="Search market, district, or state..."
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 10 }}>
          <TouchableOpacity
            style={[styles.chip, { borderColor: colors.border, backgroundColor: liveOnly ? colors.up : colors.surfaceAlt }]}
            onPress={() => setLiveOnly((v) => !v)}
          >
            <Text style={[styles.chipText, { color: liveOnly ? '#fff' : colors.textSecondary }]}>
              Live Data Only
            </Text>
          </TouchableOpacity>
          {[
            { k: 0, l: `All (${liveMarkets.length})` },
            { k: 1, l: 'P1 (AP/TN)' },
            { k: 2, l: 'P2 (South)' },
            { k: 3, l: 'P3 (India)' },
          ].map((x) => (
            <TouchableOpacity
              key={x.k}
              style={[styles.chip, { borderColor: colors.border, backgroundColor: priorityFilter === x.k ? colors.primary : colors.surfaceAlt }]}
              onPress={() => setPriorityFilter(x.k)}
            >
              <Text style={[styles.chipText, { color: priorityFilter === x.k ? '#fff' : colors.textSecondary }]}>
                {x.l}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 30 }}>
        {filtered.map((m) => {
          const isFav = favourites.includes(m.slug);
          const isActive = selectedMarket === m.slug;
          return (
            <TouchableOpacity
              key={m.slug}
              style={[
                styles.card,
                SHADOW,
                {
                  backgroundColor: isActive ? colors.primarySoft : colors.surface,
                  borderColor: isActive ? colors.primary : 'transparent',
                },
              ]}
              onPress={() => {
                setSelectedMarket(m.slug);
                router.back();
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: colors.text }]}>
                  {m.name} {isActive ? '✓' : ''}
                </Text>
                <Text style={[styles.sub, { color: colors.textMuted }]}>
                  {m.state} · Priority {m.priority}
                </Text>
                <Text style={[styles.rates, { color: m.has_live_rates ? colors.up : colors.textMuted }]}>
                  {m.has_live_rates
                    ? `${m.rate_count} real records · Latest: ${m.last_rate_date}`
                    : 'No live source data collected yet'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => toggleFavourite(m.slug)} style={{ padding: 8 }}>
                <Ionicons name={isFav ? 'star' : 'star-outline'} size={22} color={isFav ? colors.accent : colors.textMuted} />
              </TouchableOpacity>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { padding: 14, borderBottomWidth: 1 },
  search: { borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.pill, borderWidth: 1 },
  chipText: { fontSize: 12, fontWeight: '700' },
  card: { borderRadius: RADIUS.md, padding: 14, marginBottom: 8, flexDirection: 'row', alignItems: 'center', borderWidth: 1.5 },
  name: { fontSize: 15, fontWeight: '800' },
  sub: { fontSize: 12, marginTop: 2 },
  rates: { fontSize: 11, fontWeight: '700', marginTop: 4 },
});
