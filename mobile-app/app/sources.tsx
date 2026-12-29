import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { RADIUS, SHADOW } from '../constants/theme';
import { useApp } from '../storage/AppContext';
import { StatusBadge } from '../components/StatusBadge';

export default function SourcesScreen() {
  const { liveSources, feedGeneratedAt, totalStoredObservations, historyDaysCount, colors } = useApp();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 32 }}>
      <View style={[styles.summary, SHADOW, { backgroundColor: colors.primarySoft }]}>
        <Text style={[styles.sumTitle, { color: colors.primaryDark }]}>Autonomous Collection Transparency</Text>
        <Text style={[styles.sumSub, { color: colors.textSecondary }]}>
          Total stored real observations: {totalStoredObservations}{'\n'}
          Real historical days: {historyDaysCount}{'\n'}
          Last feed generation: {feedGeneratedAt ? feedGeneratedAt.slice(0, 19).replace('T', ' ') : 'Pending sync'}
        </Text>
      </View>

      {liveSources.map((s) => (
        <View key={s.slug} style={[styles.card, SHADOW, { backgroundColor: colors.surface }]}>
          <View style={styles.rowTop}>
            <Text style={[styles.name, { color: colors.text, flex: 1 }]}>{s.name}</Text>
            <StatusBadge status={s.is_active ? (s.consecutive_failures > 0 ? 'flagged' : 'official') : 'outdated'} />
          </View>
          {s.base_url ? (
            <TouchableOpacity onPress={() => Linking.openURL(s.base_url!)}>
              <Text style={[styles.url, { color: colors.primary }]}>{s.base_url}</Text>
            </TouchableOpacity>
          ) : null}
          <Text style={[styles.meta, { color: colors.textSecondary }]}>
            {s.is_active
              ? `Active · Every ${s.collection_interval_minutes} min · ${s.total_records_collected} records collected`
              : 'Not automated (restricted / unavailable)'}
          </Text>
          {s.last_success_at ? (
            <Text style={[styles.meta, { color: colors.textMuted }]}>
              Last success: {s.last_success_at.slice(0, 19).replace('T', ' ')}
            </Text>
          ) : null}
          {s.limitations ? (
            <Text style={[styles.limit, { color: colors.textMuted }]}>{s.limitations}</Text>
          ) : null}
        </View>
      ))}

      {liveSources.length === 0 ? (
        <View style={[styles.card, SHADOW, { backgroundColor: colors.surface }]}>
          <Text style={[styles.meta, { color: colors.textMuted }]}>
            Source metadata will appear once the live feed syncs.
          </Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  summary: { borderRadius: RADIUS.lg, padding: 14, marginBottom: 12 },
  sumTitle: { fontSize: 14.5, fontWeight: '800' },
  sumSub: { fontSize: 12, marginTop: 5, lineHeight: 18 },
  card: { borderRadius: RADIUS.md, padding: 14, marginBottom: 10 },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { fontSize: 14.5, fontWeight: '800' },
  url: { fontSize: 11.5, fontWeight: '700', marginTop: 4 },
  meta: { fontSize: 12, marginTop: 4 },
  limit: { fontSize: 11, marginTop: 6, lineHeight: 16 },
});
