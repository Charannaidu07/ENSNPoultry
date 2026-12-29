import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { RADIUS, SHADOW } from '../constants/theme';
import { useApp } from '../storage/AppContext';
import { StatusBadge } from '../components/StatusBadge';

export default function CompaniesScreen() {
  const { companies, liveRates, colors } = useApp();

  const companyRates = liveRates.filter((r) => r.product_slug === 'doc-company' || r.company);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 32 }}>
      <Text style={[styles.section, { color: colors.text }]}>
        Live Company-Wise Chick Quotes ({companyRates.length})
      </Text>
      {companyRates.length > 0 ? (
        companyRates.map((r, i) => (
          <View key={`${r.id}-${i}`} style={[styles.card, SHADOW, { backgroundColor: colors.surface }]}>
            <View style={styles.rowTop}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: colors.text }]}>{r.market}</Text>
                <Text style={[styles.meta, { color: colors.textMuted }]}>
                  {r.state} · {r.effective_date} · {r.source}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.price, { color: colors.primary }]}>₹{r.rate_value}</Text>
                <StatusBadge status={r.confidence_status} />
              </View>
            </View>
          </View>
        ))
      ) : (
        <View style={[styles.card, SHADOW, { backgroundColor: colors.surface }]}>
          <Text style={[styles.meta, { color: colors.textMuted }]}>
            No live company-wise quotes loaded yet. Pull down on Home to refresh.
          </Text>
        </View>
      )}

      <Text style={[styles.section, { color: colors.text, marginTop: 14 }]}>
        Indian Poultry Company Directory
      </Text>
      {companies.map((c) => (
        <View key={c.slug} style={[styles.card, SHADOW, { backgroundColor: colors.surface }]}>
          <Text style={[styles.name, { color: colors.text }]}>{c.name}</Text>
          <Text style={[styles.meta, { color: colors.textMuted }]}>
            {c.company_type} · {c.headquarters || 'India'}
          </Text>
          <Text style={[styles.cats, { color: colors.primary }]}>
            Categories: {(c.covered_categories || []).join(', ')}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  section: { fontSize: 15, fontWeight: '800', marginBottom: 8 },
  card: { borderRadius: RADIUS.md, padding: 14, marginBottom: 9 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 14.5, fontWeight: '800' },
  meta: { fontSize: 11.5, marginTop: 2 },
  cats: { fontSize: 11.5, fontWeight: '600', marginTop: 5 },
  price: { fontSize: 18, fontWeight: '900', marginBottom: 2 },
});
