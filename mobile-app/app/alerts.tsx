import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { COLORS, RADIUS, SHADOW } from '../constants/theme';
import { useApp } from '../storage/AppContext';

export default function AlertsScreen() {
  const { selectedMarket, liveMarkets, alerts, addAlert, removeAlert, toggleAlert } = useApp();
  const [threshold, setThreshold] = useState('115');
  const [condition, setCondition] = useState<'above' | 'below'>('above');
  const [summaryTime, setSummaryTime] = useState('07:30');

  const market = liveMarkets.find((m) => m.slug === selectedMarket) || { slug: selectedMarket, name: selectedMarket.toUpperCase(), state: '' };

  const handleCreate = () => {
    const val = Number(threshold);
    if (!val || val <= 0) {
      Alert.alert('Invalid threshold', 'Please enter a valid target price.');
      return;
    }
    addAlert({
      marketSlug: market.slug,
      marketName: market.name,
      productSlug: 'broiler-billing',
      productName: 'Broiler Billing Rate',
      condition,
      threshold: val,
      dailySummaryTime: summaryTime,
      active: true,
    });
    Alert.alert('Alert saved locally', `You will be alerted when ${market.name} goes ${condition} ₹${val}/kg.`);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 14, paddingBottom: 32 }}>
      <View style={[styles.card, SHADOW]}>
        <Text style={styles.title}>Create Price Alert</Text>
        <Text style={styles.sub}>Active market: {market.name}, {market.state}</Text>

        <View style={styles.condRow}>
          <TouchableOpacity
            style={[styles.condBtn, condition === 'above' && styles.condActive]}
            onPress={() => setCondition('above')}
          >
            <Text style={[styles.condText, condition === 'above' && styles.condTextActive]}>
              Goes Above (↑)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.condBtn, condition === 'below' && styles.condActive]}
            onPress={() => setCondition('below')}
          >
            <Text style={[styles.condText, condition === 'below' && styles.condTextActive]}>
              Drops Below (↓)
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.inputRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Target billing rate (₹/kg)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={threshold} onChangeText={setThreshold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Daily summary time</Text>
            <TextInput style={styles.input} value={summaryTime} onChangeText={setSummaryTime} />
          </View>
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={handleCreate}>
          <Ionicons name="add-circle" size={18} color="#fff" />
          <Text style={styles.saveText}>Add Price Alert</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.section}>Your Active Alerts ({alerts.length})</Text>
      {alerts.map((a) => (
        <View key={a.id} style={[styles.alertRow, SHADOW]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.aTitle}>
              {a.marketName} · {a.productName}
            </Text>
            <Text style={styles.aSub}>
              When {a.condition} ₹{a.threshold} · Daily summary {a.dailySummaryTime}
            </Text>
          </View>
          <Switch value={a.active} onValueChange={() => toggleAlert(a.id)} trackColor={{ true: COLORS.primary }} />
          <TouchableOpacity onPress={() => removeAlert(a.id)} style={{ padding: 6 }}>
            <Ionicons name="trash-outline" size={18} color={COLORS.down} />
          </TouchableOpacity>
        </View>
      ))}

      <Text style={styles.section}>Notification Preview (Illustrative)</Text>
      <View style={[styles.notifCard, SHADOW]}>
        <Text style={styles.nTitle}>🌅 Morning Poultry Summary — 07:30 AM</Text>
        <Text style={styles.nBody}>Chittoor Billing ₹112/kg (↑ ₹4) · Paper ₹118 · Vellore Billing ₹115 · DOC ₹35</Text>
      </View>
      <View style={[styles.notifCard, SHADOW]}>
        <Text style={styles.nTitle}>🎯 Target Reached — Chittoor Broiler</Text>
        <Text style={styles.nBody}>Sample broiler billing rate reached ₹112/kg (above your alert threshold).</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  card: { backgroundColor: '#fff', borderRadius: RADIUS.lg, padding: 14, marginBottom: 14 },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  sub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  condRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  condBtn: { flex: 1, paddingVertical: 10, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', backgroundColor: COLORS.surfaceAlt },
  condActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  condText: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },
  condTextActive: { color: '#fff' },
  inputRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  label: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.sm, padding: 10, fontSize: 14, fontWeight: '700', color: COLORS.text, backgroundColor: COLORS.surfaceAlt },
  saveBtn: { flexDirection: 'row', backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingVertical: 12, justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 14 },
  saveText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  section: { fontSize: 14, fontWeight: '800', color: COLORS.text, marginBottom: 8, marginTop: 6 },
  alertRow: { backgroundColor: '#fff', borderRadius: RADIUS.md, padding: 12, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  aTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  aSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  notifCard: { backgroundColor: COLORS.primarySoft, borderRadius: RADIUS.md, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: '#bbf7d0' },
  nTitle: { fontSize: 13, fontWeight: '800', color: COLORS.primaryDark },
  nBody: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
});
