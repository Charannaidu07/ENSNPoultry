import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { COLORS, RADIUS, SHADOW } from '../constants/theme';
import { useApp } from '../storage/AppContext';
import { UserRole } from '../storage/seedData';
import { LanguageCode } from '../translations';

export default function ProfileScreen() {
  const { role, setRole, language, setLanguage, apiUrl, setApiUrl, syncStatus, lastSyncedAt, syncWithBackend } = useApp();
  const [urlDraft, setUrlDraft] = useState(apiUrl);
  const [checking, setChecking] = useState(false);

  const handleTestSync = async () => {
    setChecking(true);
    setApiUrl(urlDraft.trim());
    const res = await syncWithBackend();
    setChecking(false);
    Alert.alert(res.ok ? 'Connected' : 'Offline Mode Active', res.message);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 14, paddingBottom: 32 }}>
      <View style={[styles.card, SHADOW]}>
        <Text style={styles.title}>Language / భాష / மொழி</Text>
        <View style={styles.chipRow}>
          {[
            { k: 'en', l: 'English' },
            { k: 'te', l: 'తెలుగు (Telugu)' },
            { k: 'ta', l: 'தமிழ் (Tamil)' },
          ].map((x) => (
            <TouchableOpacity
              key={x.k}
              style={[styles.chip, language === x.k && styles.chipActive]}
              onPress={() => setLanguage(x.k as LanguageCode)}
            >
              <Text style={[styles.chipText, language === x.k && styles.chipTextActive]}>{x.l}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={[styles.card, SHADOW]}>
        <Text style={styles.title}>Active Role (Preview Permissions)</Text>
        <Text style={styles.sub}>Guest farmers do not need login to view daily rates & history.</Text>
        <View style={styles.chipRow}>
          {(['guest', 'farmer', 'trader', 'admin'] as UserRole[]).map((r) => (
            <TouchableOpacity
              key={r}
              style={[styles.chip, role === r && styles.chipActive]}
              onPress={() => setRole(r)}
            >
              <Text style={[styles.chipText, role === r && styles.chipTextActive]}>
                {r.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={[styles.card, SHADOW]}>
        <Text style={styles.title}>Backend API Connection</Text>
        <Text style={styles.sub}>
          Status: {syncStatus === 'synced' ? `Synced (${lastSyncedAt})` : 'Offline illustrative mode'}
        </Text>
        <TextInput
          style={styles.input}
          value={urlDraft}
          onChangeText={setUrlDraft}
          autoCapitalize="none"
          placeholder="http://YOUR-SERVER-IP:8000"
        />
        <TouchableOpacity style={styles.syncBtn} onPress={handleTestSync} disabled={checking}>
          <Text style={styles.syncText}>{checking ? 'Checking...' : 'Test Connection & Sync'}</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, SHADOW]}>
        <Text style={styles.title}>About ENSN Poultry Market</Text>
        <Text style={styles.sub}>
          Version 1.0.0 · India's Poultry Market in Your Pocket.{'\n'}
          Built with React Native (Expo), FastAPI, PostgreSQL/SQLite, Python scrapers & AI forecasting.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  card: { backgroundColor: '#fff', borderRadius: RADIUS.lg, padding: 14, marginBottom: 12 },
  title: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  sub: { fontSize: 12, color: COLORS.textMuted, marginTop: 4, lineHeight: 18 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.pill, backgroundColor: COLORS.surfaceAlt, borderWidth: 1, borderColor: COLORS.border },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  chipTextActive: { color: '#fff' },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.sm, padding: 10, fontSize: 13, color: COLORS.text, backgroundColor: COLORS.surfaceAlt, marginTop: 10 },
  syncBtn: { backgroundColor: COLORS.primaryDark, borderRadius: RADIUS.md, paddingVertical: 11, alignItems: 'center', marginTop: 10 },
  syncText: { color: '#fff', fontWeight: '800', fontSize: 13 },
});
