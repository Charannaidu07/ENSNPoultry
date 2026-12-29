import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { RADIUS, SHADOW } from '../../constants/theme';
import { useApp } from '../../storage/AppContext';

export default function MoreScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, t } = useApp();

  const items = [
    { title: 'Broiler Paper & Billing', sub: 'Live, paper, billing & loading rates (independent)', icon: 'pricetag', color: colors.primary, route: '/broilers' },
    { title: 'Chick Prices (DOC)', sub: 'Day-old broiler chicks & company-wise quotes', icon: 'nutrition', color: colors.accent, route: '/chicks' },
    { title: 'Egg Prices (NECC)', sub: 'Official NECC egg rates & cross-source check', icon: 'ellipse', color: colors.info, route: '/eggs' },
    { title: 'Layers & Spent Hens', sub: 'Commercial layers & cull bird market rates', icon: 'albums', color: '#0f766e', route: '/layers' },
    { title: 'Parent Stock & HE', sub: 'Parent chicks, breeder birds & hatching eggs', icon: 'ribbon', color: '#7c3aed', route: '/parents' },
    { title: 'Feed & Raw Materials', sub: 'Soya DOC (46%), maize, rice bran & feed', icon: 'cube', color: '#b45309', route: '/feed' },
    { title: 'Market Comparisons', sub: 'Live ranking across Indian poultry hubs', icon: 'podium', color: colors.up, route: '/comparison' },
    { title: 'Company-Wise Rates', sub: 'Hatchery quotes & poultry company directory', icon: 'business', color: '#0284c7', route: '/companies' },
    { title: t('allMarkets'), sub: 'Switch markets & manage favourites', icon: 'location', color: colors.primary, route: '/markets' },
    { title: t('priceAlerts'), sub: 'Target prices & custom notification rules', icon: 'notifications', color: colors.accent, route: '/alerts' },
    { title: 'Poultry Calculators', sub: 'FCR, mortality, break-even, selling & egg %', icon: 'calculator', color: '#4338ca', route: '/calculators' },
    { title: t('farmManagement'), sub: 'Optional multi-shed batches, feed & P&L', icon: 'home', color: '#0f766e', route: '/farm' },
    { title: 'Source Information', sub: 'Live source URLs, schedule & limitations', icon: 'shield-checkmark', color: colors.up, route: '/sources' },
    { title: t('settings'), sub: 'Language (EN/TE/TA/HI), dark theme & alerts', icon: 'settings', color: colors.textSecondary, route: '/profile' },
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }} contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={[styles.header, { backgroundColor: colors.primaryDark }]}>
        <Text style={styles.title}>{t('appName')}</Text>
        <Text style={styles.sub}>{t('tagline')}</Text>
      </View>
      <View style={{ padding: 14 }}>
        {items.map((item) => (
          <TouchableOpacity key={item.route} style={[styles.row, SHADOW, { backgroundColor: colors.surface }]} onPress={() => router.push(item.route as any)}>
            <View style={[styles.iconBox, { backgroundColor: `${item.color}18` }]}>
              <Ionicons name={item.icon as any} size={20} color={item.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>{item.title}</Text>
              <Text style={[styles.rowSub, { color: colors.textMuted }]}>{item.sub}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { padding: 16 },
  title: { color: '#fff', fontSize: 20, fontWeight: '800' },
  sub: { color: '#bbf7d0', fontSize: 12, marginTop: 2 },
  row: { borderRadius: RADIUS.lg, padding: 13, marginBottom: 9, flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 14.5, fontWeight: '800' },
  rowSub: { fontSize: 11.5, marginTop: 2 },
});
