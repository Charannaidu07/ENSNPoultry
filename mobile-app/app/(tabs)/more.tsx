import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { COLORS, RADIUS, SHADOW } from '../../constants/theme';
import { useApp } from '../../storage/AppContext';

export default function MoreScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { role, t } = useApp();

  const items = [
    { title: t('allMarkets'), sub: 'Priority 1 AP/TN, South India & 28 States / 8 UTs', icon: 'location', color: COLORS.primary, route: '/markets' },
    { title: t('companyRates'), sub: 'Suguna, Venky’s, Srinivasa, Sneha, IB Group, Godrej & local', icon: 'business', color: COLORS.info, route: '/comparison' },
    { title: t('aiForecasts'), sub: 'Tomorrow, 3-day & 7-day estimates with uncertainty bands', icon: 'sparkles', color: COLORS.sample, route: '/predictions' },
    { title: t('priceAlerts'), sub: 'Target prices, daily summary schedule & notification history', icon: 'notifications', color: COLORS.accent, route: '/alerts' },
    { title: t('farmManagement'), sub: 'Optional batches, mortality, feed stock, vaccinations, P&L', icon: 'home', color: '#0f766e', route: '/farm' },
    { title: t('submitRate'), sub: 'Trader rate submission & WhatsApp rate sheet parser', icon: 'logo-whatsapp', color: COLORS.up, route: '/submit-rate' },
    { title: 'All Calculators', sub: 'Selling assistant, FCR, EPEF, break-even & egg %', icon: 'calculator', color: '#4338ca', route: '/calculators' },
    { title: t('settings'), sub: `Role: ${role.toUpperCase()} · Language (EN/TE/TA) · Backend API Sync`, icon: 'settings', color: COLORS.textSecondary, route: '/profile' },
  ];

  return (
    <ScrollView style={[styles.container, { paddingTop: insets.top }]} contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('appName')}</Text>
        <Text style={styles.sub}>{t('tagline')}</Text>
      </View>

      <View style={{ padding: 14 }}>
        {items.map((item) => (
          <TouchableOpacity
            key={item.route}
            style={[styles.row, SHADOW]}
            onPress={() => router.push(item.route as any)}
          >
            <View style={[styles.iconBox, { backgroundColor: `${item.color}18` }]}>
              <Ionicons name={item.icon as any} size={22} color={item.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{item.title}</Text>
              <Text style={styles.rowSub}>{item.sub}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        ))}

        <View style={styles.footerCard}>
          <Text style={styles.footerTitle}>No compulsory login required</Text>
          <Text style={styles.footerText}>
            Guest farmers can check daily rates, historical analytics, comparisons, and calculators immediately offline or online.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { backgroundColor: COLORS.primaryDark, padding: 16 },
  title: { color: '#fff', fontSize: 20, fontWeight: '800' },
  sub: { color: '#bbf7d0', fontSize: 12, marginTop: 2 },
  row: {
    backgroundColor: '#fff',
    borderRadius: RADIUS.lg,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  rowSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  footerCard: { backgroundColor: COLORS.primarySoft, borderRadius: RADIUS.lg, padding: 14, marginTop: 6, borderWidth: 1, borderColor: '#bbf7d0' },
  footerTitle: { fontSize: 13, fontWeight: '800', color: COLORS.primaryDark },
  footerText: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
});
