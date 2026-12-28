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
import { Ionicons } from '@expo/vector-icons';

import { COLORS, RADIUS, SHADOW } from '../constants/theme';
import { useApp } from '../storage/AppContext';

export default function FarmScreen() {
  const { batches, addBatch, updateBatch } = useApp();
  const [showNew, setShowNew] = useState(false);
  const [batchNumber, setBatchNumber] = useState('B-2026-02');
  const [shedName, setShedName] = useState('Shed 2');
  const [chicksPlaced, setChicksPlaced] = useState('3000');
  const [chickCost, setChickCost] = useState('35');
  const [mortDelta, setMortDelta] = useState('5');

  const handleCreate = () => {
    const count = parseInt(chicksPlaced, 10) || 0;
    if (!batchNumber.trim() || count <= 0) {
      Alert.alert('Invalid input', 'Provide batch number and chicks placed.');
      return;
    }
    addBatch({
      batchNumber: batchNumber.trim(),
      shedName: shedName.trim() || 'Shed 1',
      breed: 'Cobb 400',
      placementDate: new Date().toISOString().slice(0, 10),
      chicksPlaced: count,
      chickCostPerBird: Number(chickCost) || 35,
      mortality: 0,
      avgWeightKg: 0.04,
      feedPurchasedKg: 0,
      feedConsumedKg: 0,
      feedCostTotal: 0,
      medicineCost: 0,
      otherExpenses: 0,
      salesKg: 0,
      salesRate: 112,
      salesDeductions: 0,
      vaccinations: [
        { name: 'Lasota F1 (Day 7)', day: 7, done: false },
        { name: 'Gumboro IBD (Day 14)', day: 14, done: false },
        { name: 'Lasota Booster (Day 21)', day: 21, done: false },
      ],
    });
    setShowNew(false);
    Alert.alert('Batch created', `Batch ${batchNumber} added locally.`);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 14, paddingBottom: 36 }}>
      <View style={styles.banner}>
        <Text style={styles.bannerTitle}>Optional Farm Management Module</Text>
        <Text style={styles.bannerSub}>
          Farmers checking only market prices never need to register a farm. Track multiple sheds, mortality, feed stock, vaccines, expenses, sales & P&L here.
        </Text>
      </View>

      <TouchableOpacity style={styles.addBtn} onPress={() => setShowNew((v) => !v)}>
        <Ionicons name={showNew ? 'close' : 'add-circle'} size={18} color="#fff" />
        <Text style={styles.addText}>{showNew ? 'Cancel' : 'Add New Poultry Batch / Shed'}</Text>
      </TouchableOpacity>

      {showNew ? (
        <View style={[styles.card, SHADOW]}>
          <Text style={styles.cardTitle}>New Batch</Text>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Batch #</Text>
              <TextInput style={styles.input} value={batchNumber} onChangeText={setBatchNumber} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Shed</Text>
              <TextInput style={styles.input} value={shedName} onChangeText={setShedName} />
            </View>
          </View>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Chicks placed</Text>
              <TextInput style={styles.input} keyboardType="numeric" value={chicksPlaced} onChangeText={setChicksPlaced} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Cost/chick (₹)</Text>
              <TextInput style={styles.input} keyboardType="numeric" value={chickCost} onChangeText={setChickCost} />
            </View>
          </View>
          <TouchableOpacity style={styles.saveBtn} onPress={handleCreate}>
            <Text style={styles.saveText}>Save Batch</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {batches.map((b) => {
        const surviving = Math.max(0, b.chicksPlaced - b.mortality);
        const mortPct = b.chicksPlaced > 0 ? ((b.mortality / b.chicksPlaced) * 100).toFixed(2) : '0.00';
        const chickTotal = b.chicksPlaced * b.chickCostPerBird;
        const totalExp = chickTotal + b.feedCostTotal + b.medicineCost + b.otherExpenses;
        const totalSales = b.salesKg * b.salesRate - b.salesDeductions;
        const pnl = totalSales - totalExp;
        const stockKg = Math.max(0, b.feedPurchasedKg - b.feedConsumedKg);

        return (
          <View key={b.id} style={[styles.card, SHADOW]}>
            <View style={styles.headerRow}>
              <View>
                <Text style={styles.batchTitle}>{b.batchNumber} · {b.shedName}</Text>
                <Text style={styles.batchSub}>{b.breed} · Placed {b.placementDate}</Text>
              </View>
              <View style={[styles.pnlBadge, { backgroundColor: pnl >= 0 ? COLORS.upBg : COLORS.downBg }]}>
                <Text style={[styles.pnlText, { color: pnl >= 0 ? COLORS.up : COLORS.down }]}>
                  {pnl >= 0 ? '+' : ''}₹{Math.round(pnl).toLocaleString()}
                </Text>
              </View>
            </View>

            <View style={styles.grid}>
              <View style={styles.statBox}>
                <Text style={styles.sLabel}>Surviving</Text>
                <Text style={styles.sVal}>{surviving}</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.sLabel}>Mortality</Text>
                <Text style={[styles.sVal, { color: COLORS.down }]}>{b.mortality} ({mortPct}%)</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.sLabel}>Feed Stock</Text>
                <Text style={styles.sVal}>{stockKg} kg</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.sLabel}>Expenses</Text>
                <Text style={styles.sVal}>₹{Math.round(totalExp).toLocaleString()}</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.sLabel}>Sales</Text>
                <Text style={[styles.sVal, { color: COLORS.up }]}>₹{Math.round(totalSales).toLocaleString()}</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.sLabel}>Avg Wt</Text>
                <Text style={styles.sVal}>{b.avgWeightKg} kg</Text>
              </View>
            </View>

            <View style={styles.quickActionRow}>
              <TextInput
                style={[styles.input, { width: 70, paddingVertical: 6 }]}
                keyboardType="numeric"
                value={mortDelta}
                onChangeText={setMortDelta}
              />
              <TouchableOpacity
                style={styles.miniBtn}
                onPress={() => {
                  const add = parseInt(mortDelta, 10) || 0;
                  if (add > 0) updateBatch(b.id, { mortality: b.mortality + add });
                }}
              >
                <Text style={styles.miniBtnText}>+ Record Mortality</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.vaxHeading}>Vaccination Schedule</Text>
            {b.vaccinations.map((v, i) => (
              <TouchableOpacity
                key={i}
                style={styles.vaxRow}
                onPress={() => {
                  const next = b.vaccinations.map((x, idx) => (idx === i ? { ...x, done: !x.done } : x));
                  updateBatch(b.id, { vaccinations: next });
                }}
              >
                <Ionicons
                  name={v.done ? 'checkbox' : 'square-outline'}
                  size={18}
                  color={v.done ? COLORS.up : COLORS.textMuted}
                />
                <Text style={[styles.vaxText, v.done && { textDecorationLine: 'line-through', color: COLORS.textMuted }]}>
                  {v.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  banner: { backgroundColor: COLORS.primarySoft, borderRadius: RADIUS.lg, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: '#bbf7d0' },
  bannerTitle: { fontSize: 13, fontWeight: '800', color: COLORS.primaryDark },
  bannerSub: { fontSize: 11, color: COLORS.textSecondary, marginTop: 3 },
  addBtn: { flexDirection: 'row', backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingVertical: 12, alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 12 },
  addText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  card: { backgroundColor: '#fff', borderRadius: RADIUS.lg, padding: 14, marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text, marginBottom: 6 },
  row: { flexDirection: 'row', gap: 10, marginTop: 8 },
  label: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.sm, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13, fontWeight: '700', backgroundColor: COLORS.surfaceAlt, color: COLORS.text },
  saveBtn: { backgroundColor: COLORS.primaryDark, borderRadius: RADIUS.md, paddingVertical: 11, alignItems: 'center', marginTop: 12 },
  saveText: { color: '#fff', fontWeight: '800' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  batchTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  batchSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  pnlBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  pnlText: { fontSize: 13, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  statBox: { width: '31%', backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.sm, padding: 9, alignItems: 'center' },
  sLabel: { fontSize: 10, color: COLORS.textMuted, fontWeight: '600' },
  sVal: { fontSize: 13, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  quickActionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  miniBtn: { flex: 1, backgroundColor: COLORS.downBg, paddingVertical: 8, borderRadius: RADIUS.sm, alignItems: 'center' },
  miniBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.down },
  vaxHeading: { fontSize: 12, fontWeight: '800', color: COLORS.text, marginTop: 14, marginBottom: 6 },
  vaxRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  vaxText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
});
