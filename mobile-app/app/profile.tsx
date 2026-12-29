import React from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { RADIUS, SHADOW } from '../constants/theme';
import { useApp } from '../storage/AppContext';
import { LanguageCode } from '../translations';

export default function ProfileScreen() {
  const {
    language,
    setLanguage,
    darkMode,
    setDarkMode,
    colors,
    apiUrl,
    syncStatus,
    lastSyncedAt,
    lastError,
    refreshLiveData,
  } = useApp();

  const handleSync = async () => {
    await refreshLiveData();
    Alert.alert('Refresh complete', `Status: ${syncStatus.toUpperCase()}`);
  };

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
              style={[
                styles.chip,
                { borderColor: colors.border, backgroundColor: language === x.k ? colors.primary : colors.surfaceAlt },
              ]}
              onPress={() => setLanguage(x.k as LanguageCode)}
            >
              <Text style={[styles.chipText, { color: language === x.k ? '#fff' : colors.textSecondary }]}>
                {x.l}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={[styles.card, SHADOW, { backgroundColor: colors.surface, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Dark Theme</Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>Switch between light and dark mode</Text>
        </View>
        <Switch value={darkMode} onValueChange={setDarkMode} trackColor={{ true: colors.primary }} />
      </View>

      <View style={[styles.card, SHADOW, { backgroundColor: colors.surface }]}>
        <Text style={[styles.title, { color: colors.text }]}>Live Market Data Connection</Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          Endpoint configured at build time (zero manual setup required):{'\n'}
          {apiUrl}
        </Text>
        <Text style={[styles.sub, { color: syncStatus === 'live' ? colors.up : colors.warn, fontWeight: '700', marginTop: 6 }]}>
          Status: {syncStatus.toUpperCase()}
          {lastSyncedAt ? ` · Last sync: ${lastSyncedAt}` : ''}
        </Text>
        {lastError ? (
          <Text style={[styles.sub, { color: colors.down, marginTop: 4 }]}>{lastError}</Text>
        ) : null}
        <TouchableOpacity style={[styles.syncBtn, { backgroundColor: colors.primaryDark }]} onPress={handleSync}>
          <Text style={styles.syncText}>Refresh Live Data Now</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, SHADOW, { backgroundColor: colors.surface }]}>
        <Text style={[styles.title, { color: colors.text }]}>Data Integrity Guarantee</Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          ENSN Poultry Market v2.0 never fabricates or substitutes missing market rates. Uncollected categories show "Rate unavailable", and older rates show their original published date.
        </Text>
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
  syncBtn: { borderRadius: RADIUS.md, paddingVertical: 11, alignItems: 'center', marginTop: 12 },
  syncText: { color: '#fff', fontWeight: '800', fontSize: 13 },
});
