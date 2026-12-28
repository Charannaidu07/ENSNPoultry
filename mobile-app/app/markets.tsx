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

import { COLORS, RADIUS, SHADOW } from '../constants/theme';
import { useApp } from '../storage/AppContext';
import { ALL_INDIA_STATES_UTS, MARKETS } from '../storage/seedData';

export default function MarketsScreen() {
  const router = useRouter();
  const { selectedMarket, setSelectedMarket, favourites, toggleFavourite } = useApp();
  const [priorityFilter, setPriorityFilter] = useState<number>(0);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return MARKETS.filter((m) => {
      if (priorityFilter > 0 && m.priority !== priorityFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          m.name.toLowerCase().includes(q) ||
          m.state.toLowerCase().includes(q) ||
          m.district.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [priorityFilter, search]);

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <TextInput
          style={styles.search}
          placeholder="Search market, district, or state..."
          placeholderTextColor={COLORS.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 10 }}>
          {[
            { k: 0, l: 'All Markets' },
            { k: 1, l: 'Priority 1 (AP/TN)' },
            { k: 2, l: 'Priority 2 (South)' },
            { k: 3, l: 'Priority 3 (India)' },
          ].map((x) => (
            <TouchableOpacity
              key={x.k}
              style={[styles.chip, priorityFilter === x.k && styles.chipActive]}
              onPress={() => setPriorityFilter(x.k)}
            >
              <Text style={[styles.chipText, priorityFilter === x.k && styles.chipTextActive]}>{x.l}</Text>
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
              style={[styles.card, SHADOW, isActive && styles.cardActive]}
              onPress={() => {
                setSelectedMarket(m.slug);
                router.back();
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>
                  {m.name} {isActive ? '✓' : ''}
                </Text>
                <Text style={styles.sub}>
                  {m.district}, {m.state} · P{m.priority}
                </Text>
                <Text style={styles.rates}>
                  Paper ₹{m.paperRate} · Billing ₹{m.billingRate} · DOC ₹{m.docRate} · Egg ₹{m.eggRate.toFixed(2)}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => toggleFavourite(m.slug)}
                style={styles.starBtn}
              >
                <Ionicons
                  name={isFav ? 'star' : 'star-outline'}
                  size={22}
                  color={isFav ? COLORS.accent : COLORS.textMuted}
                />
              </TouchableOpacity>
            </TouchableOpacity>
          );
        })}

        <View style={[styles.allIndiaBox, SHADOW]}>
          <Text style={styles.allIndiaTitle}>All India Coverage Roadmap (28 States & 8 UTs)</Text>
          <Text style={styles.allIndiaSub}>
            States & UTs registered in ENSN backend database:
          </Text>
          <Text style={styles.allIndiaList}>{ALL_INDIA_STATES_UTS.join(' · ')}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  top: { backgroundColor: '#fff', padding: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  search: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: COLORS.text,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  chipTextActive: { color: '#fff' },
  card: {
    backgroundColor: '#fff',
    borderRadius: RADIUS.md,
    padding: 14,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  cardActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primarySoft },
  name: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  sub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  rates: { fontSize: 11, color: COLORS.primaryDark, fontWeight: '700', marginTop: 4 },
  starBtn: { padding: 8 },
  allIndiaBox: { backgroundColor: '#fff', borderRadius: RADIUS.lg, padding: 14, marginTop: 12 },
  allIndiaTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  allIndiaSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 3 },
  allIndiaList: { fontSize: 11, color: COLORS.textSecondary, marginTop: 8, lineHeight: 17 },
});
