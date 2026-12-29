import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, RADIUS, SHADOW } from '../../constants/theme';
import { useApp } from '../../storage/AppContext';

export default function ToolsScreen() {
  const insets = useSafeAreaInsets();
  const { liveRates, colors } = useApp();
  const [tab, setTab] = useState<'sell' | 'fcr' | 'more'>('sell');

  // Smart Selling Assistant inputs
  const [liveWeightKg, setLiveWeightKg] = useState('2000');
  const [transportCost, setTransportCost] = useState('1500');
  const [commissionPct, setCommissionPct] = useState('0.5');
  const [shrinkagePct, setShrinkagePct] = useState('1.0');
  const [loadingFee, setLoadingFee] = useState('800');

  // FCR & Mortality inputs
  const [feedKg, setFeedKg] = useState('8200');
  const [gainKg, setGainKg] = useState('4800');
  const [placed, setPlaced] = useState('2500');
  const [mortality, setMortality] = useState('75');
  const [ageDays, setAgeDays] = useState('38');

  // Break-even / egg / water inputs
  const [chickCost, setChickCost] = useState('35');
  const [feedPerBag, setFeedPerBag] = useState('2050');
  const [fcrTarget, setFcrTarget] = useState('1.65');
  const [eggHens, setEggHens] = useState('1000');
  const [eggsToday, setEggsToday] = useState('885');

  const compareRows = useMemo(() => {
    const wt = Math.max(0, Number(liveWeightKg) || 0);
    const transport = Math.max(0, Number(transportCost) || 0);
    const comm = Math.max(0, Number(commissionPct) || 0);
    const shrink = Math.max(0, Number(shrinkagePct) || 0);
    const load = Math.max(0, Number(loadingFee) || 0);

    const candidates = liveRates.filter(
      (r) => r.product_slug === 'broiler-live' || r.product_slug === 'broiler-billing'
    );
    return candidates
      .slice(0, 12)
      .map((r) => {
        const effWt = wt * (1 - shrink / 100);
        const gross = effWt * r.rate_value;
        const commissionAmt = gross * (comm / 100);
        const net = gross - transport - commissionAmt - load;
        const netPerKg = wt > 0 ? net / wt : 0;
        return { market: r, transport, net, netPerKg, effWt };
      })
      .sort((a, b) => b.net - a.net);
  }, [liveRates, liveWeightKg, transportCost, commissionPct, shrinkagePct, loadingFee]);

  const fcrStats = useMemo(() => {
    const f = Number(feedKg) || 0;
    const g = Number(gainKg) || 0;
    const p = Number(placed) || 0;
    const mort = Number(mortality) || 0;
    const age = Number(ageDays) || 38;
    const fcr = g > 0 ? f / g : 0;
    const mortPct = p > 0 ? (mort / p) * 100 : 0;
    const surviving = Math.max(0, p - mort);
    const livability = p > 0 ? (surviving / p) * 100 : 0;
    const avgWt = surviving > 0 ? g / surviving : 0;
    const epef = age > 0 && fcr > 0 ? (livability * avgWt * 100) / (age * fcr) : 0;
    return {
      fcr: fcr.toFixed(3),
      mortPct: mortPct.toFixed(2),
      surviving,
      livability: livability.toFixed(2),
      avgWt: avgWt.toFixed(2),
      epef: epef.toFixed(1),
    };
  }, [feedKg, gainKg, placed, mortality, ageDays]);

  const extraStats = useMemo(() => {
    const feedPerKgCost = (Number(feedPerBag) || 0) / 50;
    const breakEvenPerKg =
      (Number(fcrTarget) || 1.65) * feedPerKgCost + (Number(chickCost) || 0) / 2.0 + 10;
    const eggPct =
      (Number(eggHens) || 0) > 0 ? ((Number(eggsToday) || 0) / Number(eggHens)) * 100 : 0;
    const waterLitersPerDay = Math.round((Number(placed) || 0) * 0.28);
    return {
      breakEvenPerKg: breakEvenPerKg.toFixed(2),
      eggPct: eggPct.toFixed(1),
      waterLitersPerDay,
    };
  }, [feedPerBag, fcrTarget, chickCost, eggHens, eggsToday, placed]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Smart Tools & Calculators</Text>
        <Text style={styles.sub}>Selling assistant, FCR, EPEF, break-even & egg %</Text>
      </View>

      <View style={styles.tabs}>
        {[
          { k: 'sell', l: 'Sell Assistant' },
          { k: 'fcr', l: 'FCR & EPEF' },
          { k: 'more', l: 'Break-Even / Egg' },
        ].map((x) => (
          <TouchableOpacity
            key={x.k}
            style={[styles.tabBtn, tab === x.k && styles.tabBtnActive]}
            onPress={() => setTab(x.k as any)}
          >
            <Text style={[styles.tabText, tab === x.k && styles.tabTextActive]}>{x.l}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 32 }}>
        {tab === 'sell' ? (
          <>
            <View style={[styles.card, SHADOW]}>
              <Text style={styles.cardTitle}>Where should I sell my broilers?</Text>
              <Text style={styles.cardNote}>
                Compares net realization using REAL live collected broiler rates after transport, shrinkage, commission & loading.
              </Text>
              <View style={styles.inputRow}>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Total live weight (kg)</Text>
                  <TextInput style={styles.input} keyboardType="numeric" value={liveWeightKg} onChangeText={setLiveWeightKg} />
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Est. transport (₹)</Text>
                  <TextInput style={styles.input} keyboardType="numeric" value={transportCost} onChangeText={setTransportCost} />
                </View>
              </View>
              <View style={styles.inputRow}>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Commission (%)</Text>
                  <TextInput style={styles.input} keyboardType="numeric" value={commissionPct} onChangeText={setCommissionPct} />
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Weight loss (%)</Text>
                  <TextInput style={styles.input} keyboardType="numeric" value={shrinkagePct} onChangeText={setShrinkagePct} />
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Loading (₹)</Text>
                  <TextInput style={styles.input} keyboardType="numeric" value={loadingFee} onChangeText={setLoadingFee} />
                </View>
              </View>
            </View>

            {compareRows.length === 0 ? (
              <View style={[styles.card, SHADOW]}>
                <Text style={styles.cardNote}>
                  No live broiler rates loaded yet. Pull down to refresh on Home.
                </Text>
              </View>
            ) : null}

            {compareRows.map((row, idx) => (
              <View key={`${row.market.id}-${idx}`} style={[styles.resultRow, SHADOW, idx === 0 && styles.bestRow]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.resTitle}>
                    {idx === 0 ? '🏆 ' : ''}{row.market.market} ({row.market.state})
                  </Text>
                  <Text style={styles.resSub}>
                    Rate ₹{row.market.rate_value}/kg · {row.market.effective_date} · {row.market.source}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.resNet}>₹{Math.round(row.net).toLocaleString()}</Text>
                  <Text style={styles.resRate}>₹{row.netPerKg.toFixed(2)}/kg net</Text>
                </View>
              </View>
            ))}
          </>
        ) : null}

        {tab === 'fcr' ? (
          <View style={[styles.card, SHADOW]}>
            <Text style={styles.cardTitle}>FCR, Mortality & EPEF Calculator</Text>
            <View style={styles.inputRow}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Feed consumed (kg)</Text>
                <TextInput style={styles.input} keyboardType="numeric" value={feedKg} onChangeText={setFeedKg} />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Total weight gain (kg)</Text>
                <TextInput style={styles.input} keyboardType="numeric" value={gainKg} onChangeText={setGainKg} />
              </View>
            </View>
            <View style={styles.inputRow}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Chicks placed</Text>
                <TextInput style={styles.input} keyboardType="numeric" value={placed} onChangeText={setPlaced} />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Total mortality</Text>
                <TextInput style={styles.input} keyboardType="numeric" value={mortality} onChangeText={setMortality} />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Age (days)</Text>
                <TextInput style={styles.input} keyboardType="numeric" value={ageDays} onChangeText={setAgeDays} />
              </View>
            </View>

            <View style={styles.outGrid}>
              <View style={styles.outBox}>
                <Text style={styles.outLabel}>FCR</Text>
                <Text style={styles.outVal}>{fcrStats.fcr}</Text>
              </View>
              <View style={styles.outBox}>
                <Text style={styles.outLabel}>Mortality Rate</Text>
                <Text style={[styles.outVal, { color: COLORS.down }]}>{fcrStats.mortPct}%</Text>
              </View>
              <View style={styles.outBox}>
                <Text style={styles.outLabel}>Surviving Birds</Text>
                <Text style={styles.outVal}>{fcrStats.surviving}</Text>
              </View>
              <View style={styles.outBox}>
                <Text style={styles.outLabel}>Livability</Text>
                <Text style={[styles.outVal, { color: COLORS.up }]}>{fcrStats.livability}%</Text>
              </View>
              <View style={styles.outBox}>
                <Text style={styles.outLabel}>Avg Body Wt</Text>
                <Text style={styles.outVal}>{fcrStats.avgWt} kg</Text>
              </View>
              <View style={styles.outBox}>
                <Text style={styles.outLabel}>EPEF Score</Text>
                <Text style={[styles.outVal, { color: COLORS.primary }]}>{fcrStats.epef}</Text>
              </View>
            </View>
          </View>
        ) : null}

        {tab === 'more' ? (
          <>
            <View style={[styles.card, SHADOW]}>
              <Text style={styles.cardTitle}>Break-Even Broiler Rate</Text>
              <Text style={styles.cardNote}>Includes chick cost (~2kg bird), feed cost/kg, plus ₹10/kg overhead estimate.</Text>
              <View style={styles.inputRow}>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Chick cost (₹)</Text>
                  <TextInput style={styles.input} keyboardType="numeric" value={chickCost} onChangeText={setChickCost} />
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Feed 50kg bag (₹)</Text>
                  <TextInput style={styles.input} keyboardType="numeric" value={feedPerBag} onChangeText={setFeedPerBag} />
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Target FCR</Text>
                  <TextInput style={styles.input} keyboardType="numeric" value={fcrTarget} onChangeText={setFcrTarget} />
                </View>
              </View>
              <View style={styles.highlightBox}>
                <Text style={styles.label}>Estimated Break-Even Billing Rate</Text>
                <Text style={styles.bigOut}>₹{extraStats.breakEvenPerKg}/kg</Text>
              </View>
            </View>

            <View style={[styles.card, SHADOW]}>
              <Text style={styles.cardTitle}>Egg Production % & Water Estimate</Text>
              <View style={styles.inputRow}>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Total layer hens</Text>
                  <TextInput style={styles.input} keyboardType="numeric" value={eggHens} onChangeText={setEggHens} />
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Eggs collected today</Text>
                  <TextInput style={styles.input} keyboardType="numeric" value={eggsToday} onChangeText={setEggsToday} />
                </View>
              </View>
              <View style={styles.outGrid}>
                <View style={styles.outBox}>
                  <Text style={styles.outLabel}>Hen-Day Production</Text>
                  <Text style={[styles.outVal, { color: COLORS.primary }]}>{extraStats.eggPct}%</Text>
                </View>
                <View style={styles.outBox}>
                  <Text style={styles.outLabel}>Daily Water ({placed} birds)</Text>
                  <Text style={styles.outVal}>{extraStats.waterLitersPerDay} L</Text>
                </View>
              </View>
            </View>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { backgroundColor: COLORS.primaryDark, padding: 16 },
  title: { color: '#fff', fontSize: 20, fontWeight: '800' },
  sub: { color: '#bbf7d0', fontSize: 12, marginTop: 2 },
  tabs: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: COLORS.border },
  tabBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2.5, borderBottomColor: 'transparent' },
  tabBtnActive: { borderBottomColor: COLORS.primary },
  tabText: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted },
  tabTextActive: { color: COLORS.primary },
  card: { backgroundColor: '#fff', borderRadius: RADIUS.lg, padding: 14, marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  cardNote: { fontSize: 11, color: COLORS.textMuted, marginTop: 3, marginBottom: 8 },
  inputRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  inputGroup: { flex: 1 },
  label: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    backgroundColor: COLORS.surfaceAlt,
  },
  resultRow: {
    backgroundColor: '#fff',
    borderRadius: RADIUS.md,
    padding: 14,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  bestRow: { borderColor: COLORS.up, backgroundColor: COLORS.primarySoft },
  resTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  resSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  resNet: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  resRate: { fontSize: 11, fontWeight: '700', color: COLORS.primary, marginTop: 2 },
  outGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  outBox: { width: '48%', backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.md, padding: 12, alignItems: 'center' },
  outLabel: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600' },
  outVal: { fontSize: 20, fontWeight: '900', color: COLORS.text, marginTop: 3 },
  highlightBox: { backgroundColor: COLORS.primarySoft, borderRadius: RADIUS.md, padding: 14, alignItems: 'center', marginTop: 12 },
  bigOut: { fontSize: 28, fontWeight: '900', color: COLORS.primary, marginTop: 4 },
});
