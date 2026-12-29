import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../constants/theme';
import { ConfidenceStatus } from '../storage/seedData';

const STATUS_META: Record<ConfidenceStatus, { label: string; color: string; bg: string }> = {
  official: { label: 'Official', color: COLORS.up, bg: COLORS.upBg },
  corroborated: { label: 'Corroborated', color: COLORS.up, bg: COLORS.upBg },
  reported: { label: 'Reported', color: COLORS.info, bg: COLORS.infoBg },
  outdated: { label: 'Outdated', color: COLORS.warn, bg: COLORS.warnBg },
  conflicting: { label: 'Conflicting', color: COLORS.conflict, bg: COLORS.conflictBg },
  flagged: { label: 'Flagged', color: COLORS.conflict, bg: COLORS.conflictBg },
  pending: { label: 'Pending', color: COLORS.textSecondary, bg: '#e2e8f0' },
};

export function StatusBadge({ status }: { status: ConfidenceStatus | string }) {
  const meta = STATUS_META[status as ConfidenceStatus] || STATUS_META.reported;
  return (
    <View style={[styles.badge, { backgroundColor: meta.bg }]}>
      <View style={[styles.dot, { backgroundColor: meta.color }]} />
      <Text style={[styles.text, { color: meta.color }]}>{meta.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.pill, gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { fontSize: 11, fontWeight: '700' },
});
