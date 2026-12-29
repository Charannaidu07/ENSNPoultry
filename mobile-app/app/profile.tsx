import React from 'react';
import { Image, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';

import { RADIUS, SHADOW } from '../constants/theme';
import { useApp } from '../storage/AppContext';
import { LanguageCode } from '../translations';

export default function ProfileScreen() {
  const {
    language,
    setLanguage,
    darkMode,
    setDarkMode,
    notifPrefs,
    setNotifPrefs,
    colors,
    syncStatus,
    lastCheckedAt,
    feedGeneratedAt,
    refreshLiveData,
  } = useApp();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 32 }}>
      <View style={[styles.card, SHADOW, { backgroundColor: colors.surface }]}>
        <Text style={[styles.title, { color: colors.text }]}>Language / భాష / மொழி / भाषा</Text>
        <View style={styles.chipRow}>
          {[
            { k: 'en', l: 'English' },
            { k: 'te', l: 'తెలుగు' },
            { k: 'ta', l: 'தமிழ்' },
            { k: 'hi', l: 'हिन्दी' },
          ].map((x) => (
            <TouchableOpacity
              key={x.k}
              style={[styles.chip, { borderColor: colors.border, backgroundColor: language === x.k ? colors.primary : colors.surfaceAlt }]}
              onPress={() => setLanguage(x.k as LanguageCode)}
            >
              <Text style={[styles.chipText, { color: language === x.k ? '#fff' : colors.textSecondary }]}>{x.l}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={[styles.card, SHADOW, { backgroundColor: colors.surface, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Dark Mode</Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>Switch light / dark appearance</Text>
        </View>
        <Switch value={darkMode} onValueChange={setDarkMode} trackColor={{ true: colors.primary }} />
      </View>

      <View style={[styles.card, SHADOW, { backgroundColor: colors.surface }]}>
        <Text style={[styles.title, { color: colors.text, marginBottom: 6 }]}>Notification Preferences</Text>
        {[
          { k: 'broilerUpdates', l: 'Broiler rate updates & changes' },
          { k: 'eggUpdates', l: 'NECC egg rate updates' },
          { k: 'chickUpdates', l: 'Chick rate changes' },
          { k: 'suddenMoves', l: 'Sudden increases / drops' },
          { k: 'dailySummary', l: 'Daily favourite-market summary' },
        ].map((item) => (
          <View key={item.k} style={styles.prefRow}>
            <Text style={[styles.prefLabel, { color: colors.textSecondary }]}>{item.l}</Text>
            <Switch
              value={(notifPrefs as any)[item.k]}
              onValueChange={(v) => setNotifPrefs({ ...notifPrefs, [item.k]: v })}
              trackColor={{ true: colors.primary }}
            />
          </View>
        ))}
      </View>

      <View style={[styles.card, SHADOW, { backgroundColor: colors.surface }]}>
        <Text style={[styles.title, { color: colors.text }]}>Autonomous Feed Status</Text>
        <Text style={[styles.sub, { color: syncStatus === 'live' ? colors.up : colors.warn, fontWeight: '700' }]}>
          {syncStatus === 'live' ? 'LIVE CONNECTED' : syncStatus === 'cached_offline' ? 'OFFLINE CACHE' : 'WAITING FOR SYNC'}
        </Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          Last checked: {lastCheckedAt || '—'}{'\n'}
          Feed generated: {feedGeneratedAt ? feedGeneratedAt.slice(0, 19).replace('T', ' ') : '—'}
        </Text>
        <TouchableOpacity style={[styles.syncBtn, { backgroundColor: colors.primaryDark }]} onPress={refreshLiveData}>
          <Text style={styles.syncText}>Refresh Now</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, SHADOW, { backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
        <Image source={require('../assets/logo.png')} style={{ width: 64, height: 64, borderRadius: 12 }} resizeMode="contain" />
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]}>ENSN Poultry Market v4.0</Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>
            Fully autonomous live poultry market rates, state-wise analytics & farm tools. Zero fabricated data.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: RADIUS.lg, padding: 14, marginBottom: 12 },
  title: { fontSize: 15, fontWeight: '800' },
  sub: { fontSize: 12, marginTop: 4, lineHeight: 18 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.pill, borderWidth: 1 },
  chipText: { fontSize: 12, fontWeight: '700' },
  prefRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  prefLabel: { fontSize: 13, fontWeight: '600', flex: 1 },
  syncBtn: { borderRadius: RADIUS.md, paddingVertical: 11, alignItems: 'center', marginTop: 12 },
  syncText: { color: '#fff', fontWeight: '800', fontSize: 13 },
});
