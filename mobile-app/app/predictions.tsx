import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { RADIUS, SHADOW } from '../constants/theme';
import { useApp } from '../storage/AppContext';

export default function PredictionsScreen() {
  const { historyDaysCount, colors } = useApp();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 32 }}>
      <View style={[styles.card, SHADOW, { backgroundColor: colors.surface }]}>
        <Text style={[styles.title, { color: colors.text }]}>AI Forecasts (Gated for Integrity)</Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          Collected real history days: {historyDaysCount}.{'\n\n'}
          Per ENSN production integrity rules, forecasts remain disabled in-app until multi-source historical datasets are validated against persistence baselines via the backend ML pipeline. We never display synthetic or guessed price forecasts.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: RADIUS.lg, padding: 18 },
  title: { fontSize: 16, fontWeight: '800' },
  body: { fontSize: 13, marginTop: 8, lineHeight: 20 },
});
