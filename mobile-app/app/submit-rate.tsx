import React, { useMemo, useState } from 'react';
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
import { parseRateMessageLocal } from '../services/whatsappParser';
import { StatusBadge } from '../components/StatusBadge';

const SAMPLE_MSG = `AP & TN BROILER RATES
Date: 28-12-2026
Chittoor Paper: 118
Chittoor Billing: 112
Vellore Paper: 120
Vellore Billing: 115
DOC: 35`;

export default function SubmitRateScreen() {
  const { submissions, addSubmission, apiUrl } = useApp();
  const [message, setMessage] = useState(SAMPLE_MSG);

  const parsed = useMemo(() => parseRateMessageLocal(message), [message]);

  const handleSubmit = async () => {
    if (parsed.records.length === 0) {
      Alert.alert('Nothing parsed', 'Enter lines like "Chittoor Billing: 112".');
      return;
    }

    parsed.records.forEach((rec) => {
      addSubmission({
        marketSlug: rec.marketSlug,
        productSlug: rec.productSlug,
        rateValue: rec.rateValue,
        unit: rec.unit,
        effectiveDate: parsed.date,
        notes: 'Submitted via WhatsApp-format parser',
        status: 'pending',
      });
    });

    // Best-effort sync to backend if reachable
    try {
      await fetch(`${apiUrl.replace(/\/$/, '')}/api/rates/parse-whatsapp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, save_submissions: true }),
      });
    } catch {
      // Offline queue kept locally
    }

    Alert.alert(
      'Queued for Verification',
      `${parsed.records.length} rate(s) saved with status Pending. Admins must verify before publishing as Verified.`
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 14, paddingBottom: 32 }}>
      <View style={[styles.card, SHADOW]}>
        <Text style={styles.title}>WhatsApp-Format Rate Sheet Submission</Text>
        <Text style={styles.sub}>
          Paste daily rates from an authorised supplier or trader message. Note: Official WhatsApp API requires authorised integration (no arbitrary personal group scraping).
        </Text>
        <TextInput
          style={styles.textarea}
          multiline
          value={message}
          onChangeText={setMessage}
          textAlignVertical="top"
        />
        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
          <Text style={styles.submitText}>Submit {parsed.records.length} Parsed Rate(s)</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.section}>Live Extracted Preview ({parsed.date})</Text>
      {parsed.records.map((r, i) => (
        <View key={i} style={[styles.pRow, SHADOW]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.pTitle}>{r.marketSlug.toUpperCase()} · {r.productSlug}</Text>
            <Text style={styles.pSub}>From: "{r.label}"</Text>
          </View>
          <Text style={styles.pVal}>₹{r.rateValue} {r.unit}</Text>
        </View>
      ))}

      {submissions.length > 0 ? (
        <>
          <Text style={styles.section}>Submitted Queue ({submissions.length})</Text>
          {submissions.slice(0, 10).map((s) => (
            <View key={s.id} style={[styles.pRow, SHADOW]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.pTitle}>{s.marketSlug.toUpperCase()} · {s.productSlug}</Text>
                <Text style={styles.pSub}>₹{s.rateValue} {s.unit} · {s.createdAt}</Text>
              </View>
              <StatusBadge status={s.status} />
            </View>
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  card: { backgroundColor: '#fff', borderRadius: RADIUS.lg, padding: 14, marginBottom: 12 },
  title: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  sub: { fontSize: 11, color: COLORS.textMuted, marginTop: 4, lineHeight: 16 },
  textarea: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
    minHeight: 145,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    backgroundColor: COLORS.surfaceAlt,
    marginTop: 10,
  },
  submitBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingVertical: 12, alignItems: 'center', marginTop: 12 },
  submitText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  section: { fontSize: 14, fontWeight: '800', color: COLORS.text, marginVertical: 8 },
  pRow: { backgroundColor: '#fff', borderRadius: RADIUS.md, padding: 12, marginBottom: 8, flexDirection: 'row', alignItems: 'center' },
  pTitle: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  pSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  pVal: { fontSize: 14, fontWeight: '900', color: COLORS.primary },
});
