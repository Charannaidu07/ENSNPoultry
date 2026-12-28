import React, { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { COLORS, RADIUS, SHADOW } from '../../constants/theme';
import { useApp } from '../../storage/AppContext';
import { buildHistoricalSeries, MARKETS } from '../../storage/seedData';
import { SparklineChart } from '../../components/SparklineChart';
import { StatusBadge } from '../../components/StatusBadge';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { selectedMarket, setSelectedMarket, favourites, t, syncStatus } = useApp();

  const current = useMemo(
    () => MARKETS.find((m) => m.slug === selectedMarket) || MARKETS[0],
    [selectedMarket]
  );

  const sparkData = useMemo(() => {
    const pts = buildHistoricalSeries(current.slug, 14);
    return pts.map((p) => p.billing);
  }, [current.slug]);

  const billChange = current.billingRate - current.prevBillingRate;
  const billPct = current.prevBillingRate > 0 ? ((billChange / current.prevBillingRate) * 100).toFixed(2) : '0.00';
  const paperChange = current.paperRate - current.prevPaperRate;
  const diff = current.paperRate - current.billingRate;

  const favMarkets = MARKETS.filter((m) => favourites.includes(m.slug));

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 28 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero Header */}
      <View style={[styles.hero, { paddingTop: Math.max(insets.top + 12, 24) }]}>
        <View style={styles.heroTopRow}>
          <View>
            <Text style={styles.brand}>{t('appName')}</Text>
            <Text style={styles.greeting}>{t('greeting')}</Text>
          </View>
          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => router.push('/alerts')}
          >
            <Ionicons name="notifications-outline" size={22} color="#ffffff" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.locationPill}
          onPress={() => router.push('/markets')}
        >
          <Ionicons name="location" size={14} color={COLORS.primaryDark} />
          <Text style={styles.locationText}>
            {current.name}, {current.state}
          </Text>
          <Ionicons name="chevron-down" size={14} color={COLORS.primaryDark} />
        </TouchableOpacity>

        <View style={styles.noticeRow}>
          <StatusBadge status={syncStatus === 'synced' ? 'verified' : 'sample'} />
          <Text style={styles.noticeText}>
            {syncStatus === 'synced' ? 'Synced with live backend' : t('sampleNotice')}
          </Text>
        </View>
      </View>

      {/* Main Billing Rate Card */}
      <View style={[styles.mainCard, SHADOW]}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardLabel}>{t('todayBroiler')}</Text>
          <View style={[styles.changeBadge, { backgroundColor: billChange >= 0 ? COLORS.upBg : COLORS.downBg }]}>
            <Text style={[styles.changeText, { color: billChange >= 0 ? COLORS.up : COLORS.down }]}>
              {billChange >= 0 ? '↑' : '↓'} {Math.abs(Number(billPct))}%
            </Text>
          </View>
        </View>

        <Text style={styles.bigRate}>
          ₹{current.billingRate}
          <Text style={styles.unitSuffix}>/kg</Text>
        </Text>

        <View style={{ marginVertical: 8 }}>
          <SparklineChart
            data={sparkData}
            height={70}
            color={billChange >= 0 ? COLORS.up : COLORS.down}
          />
        </View>

        <View style={styles.paperRow}>
          <View style={styles.paperBox}>
            <Text style={styles.miniLabel}>{t('paperRate')}</Text>
            <Text style={styles.miniValue}>
              ₹{current.paperRate}{' '}
              <Text style={{ color: paperChange >= 0 ? COLORS.up : COLORS.down, fontSize: 12 }}>
                {paperChange >= 0 ? `↑ ₹${paperChange}` : `↓ ₹${Math.abs(paperChange)}`}
              </Text>
            </Text>
          </View>
          <View style={styles.dividerV} />
          <View style={styles.paperBox}>
            <Text style={styles.miniLabel}>{t('difference')}</Text>
            <Text style={[styles.miniValue, { color: COLORS.accent }]}>₹{diff}/kg</Text>
          </View>
        </View>
      </View>

      {/* Key Commodity Snapshots */}
      <View style={styles.snapshotRow}>
        <TouchableOpacity style={[styles.snapCard, SHADOW]} onPress={() => router.push('/(tabs)/rates')}>
          <Ionicons name="nutrition" size={18} color={COLORS.accent} />
          <Text style={styles.snapLabel}>Broiler DOC</Text>
          <Text style={styles.snapVal}>₹{current.docRate}</Text>
          <Text style={styles.snapUnit}>per bird</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.snapCard, SHADOW]} onPress={() => router.push('/(tabs)/rates')}>
          <Ionicons name="ellipse" size={18} color={COLORS.info} />
          <Text style={styles.snapLabel}>NECC Egg</Text>
          <Text style={styles.snapVal}>₹{current.eggRate.toFixed(2)}</Text>
          <Text style={styles.snapUnit}>per egg</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.snapCard, SHADOW]} onPress={() => router.push('/comparison')}>
          <Ionicons name="business" size={18} color={COLORS.primary} />
          <Text style={styles.snapLabel}>Companies</Text>
          <Text style={styles.snapVal}>9+</Text>
          <Text style={styles.snapUnit}>compare</Text>
        </TouchableOpacity>
      </View>

      {/* Quick Actions */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Quick actions</Text>
      </View>
      <View style={styles.quickGrid}>
        <TouchableOpacity style={[styles.quickBtn, SHADOW]} onPress={() => router.push('/predictions')}>
          <Ionicons name="sparkles" size={20} color={COLORS.sample} />
          <Text style={styles.quickText}>AI Forecasts</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.quickBtn, SHADOW]} onPress={() => router.push('/(tabs)/tools')}>
          <Ionicons name="navigate" size={20} color={COLORS.primary} />
          <Text style={styles.quickText}>Sell Assistant</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.quickBtn, SHADOW]} onPress={() => router.push('/farm')}>
          <Ionicons name="home-outline" size={20} color={COLORS.accent} />
          <Text style={styles.quickText}>My Farm</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.quickBtn, SHADOW]} onPress={() => router.push('/submit-rate')}>
          <Ionicons name="logo-whatsapp" size={20} color={COLORS.up} />
          <Text style={styles.quickText}>Submit Rate</Text>
        </TouchableOpacity>
      </View>

      {/* Favourite Markets */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{t('favouriteMarkets')}</Text>
        <TouchableOpacity onPress={() => router.push('/markets')}>
          <Text style={styles.linkText}>Manage →</Text>
        </TouchableOpacity>
      </View>

      {favMarkets.map((m) => {
        const ch = m.billingRate - m.prevBillingRate;
        const active = m.slug === current.slug;
        return (
          <TouchableOpacity
            key={m.slug}
            style={[styles.favRow, SHADOW, active && styles.favRowActive]}
            onPress={() => setSelectedMarket(m.slug)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.favName}>{m.name}</Text>
              <Text style={styles.favSub}>
                {m.state} · Paper ₹{m.paperRate} · Diff ₹{m.paperRate - m.billingRate}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.favPrice}>₹{m.billingRate}/kg</Text>
              <Text style={[styles.favChange, { color: ch >= 0 ? COLORS.up : COLORS.down }]}>
                {ch >= 0 ? `↑ ₹${ch}` : `↓ ₹${Math.abs(ch)}`}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  hero: {
    backgroundColor: COLORS.primaryDark,
    paddingHorizontal: 18,
    paddingBottom: 46,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { color: '#bbf7d0', fontSize: 12, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  greeting: { color: '#ffffff', fontSize: 22, fontWeight: '800', marginTop: 2 },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#dcfce7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    marginTop: 12,
    gap: 5,
  },
  locationText: { color: COLORS.primaryDark, fontWeight: '700', fontSize: 13 },
  noticeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 8 },
  noticeText: { color: '#d1fae5', fontSize: 11, fontWeight: '500', flex: 1 },
  mainCard: {
    backgroundColor: COLORS.surface,
    marginHorizontal: 16,
    marginTop: -30,
    borderRadius: RADIUS.xl,
    padding: 18,
  },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardLabel: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' },
  changeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  changeText: { fontSize: 12, fontWeight: '800' },
  bigRate: { fontSize: 40, fontWeight: '900', color: COLORS.text, marginTop: 4 },
  unitSuffix: { fontSize: 18, fontWeight: '600', color: COLORS.textMuted },
  paperRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    padding: 12,
    marginTop: 4,
    alignItems: 'center',
  },
  paperBox: { flex: 1, alignItems: 'center' },
  dividerV: { width: 1, height: 30, backgroundColor: '#bbf7d0' },
  miniLabel: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600' },
  miniValue: { fontSize: 16, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  snapshotRow: { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginTop: 14 },
  snapCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 12,
    alignItems: 'center',
  },
  snapLabel: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600', marginTop: 5 },
  snapVal: { fontSize: 18, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  snapUnit: { fontSize: 10, color: COLORS.textMuted },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 18,
    marginTop: 18,
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  linkText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginHorizontal: 16 },
  quickBtn: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  quickText: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  favRow: {
    backgroundColor: COLORS.surface,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: RADIUS.md,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  favRowActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primarySoft },
  favName: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  favSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  favPrice: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  favChange: { fontSize: 12, fontWeight: '700', marginTop: 2 },
});
