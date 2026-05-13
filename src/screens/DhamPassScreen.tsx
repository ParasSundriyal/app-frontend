import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { api } from '../api/client';
import { colors, radius, spacing, typography } from '../theme';

const DHAMS = ['Yamunotri', 'Gangotri', 'Kedarnath', 'Badrinath'] as const;

export const DhamPassScreen: React.FC = () => {
  const [passes, setPasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dham, setDham] = useState<(typeof DHAMS)[number]>('Kedarnath');
  const [visitDate, setVisitDate] = useState('2026-05-15');
  const [qrPassId, setQrPassId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setErr(null);
      const data = await api.passes.myPasses();
      setPasses(data.passes || []);
    } catch (e: any) {
      setErr(e?.message || 'Failed to load passes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const issue = async () => {
    try {
      setErr(null);
      const res = await api.passes.create({ dham, visitDate });
      setQrPassId(res.pass?.passId);
      await load();
    } catch (e: any) {
      setErr(e?.message || 'Could not issue pass');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Dham pass</Text>
      <Text style={styles.sub}>Issue a pass · QR encodes passId only</Text>

      {loading ? <ActivityIndicator color={colors.primary} /> : null}
      {err ? <Text style={styles.err}>{err}</Text> : null}

      <View style={styles.card}>
        <Text style={styles.label}>Dham</Text>
        <View style={styles.row}>
          {DHAMS.map((d) => (
            <TouchableOpacity key={d} style={[styles.chip, dham === d && styles.chipOn]} onPress={() => setDham(d)}>
              <Text style={styles.chipText}>{d}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>Visit date (YYYY-MM-DD)</Text>
        <TextInput style={styles.input} value={visitDate} onChangeText={setVisitDate} />
        <TouchableOpacity style={styles.primaryBtn} onPress={issue}>
          <Text style={styles.primaryText}>Request pass</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.section}>Your passes</Text>
      {passes.map((p) => (
        <TouchableOpacity key={p.passId} style={styles.passRow} onPress={() => setQrPassId(p.passId)}>
          <Text style={styles.passTitle}>{p.dham}</Text>
          <Text style={styles.passMeta}>{p.visitDate?.slice?.(0, 10)} · {p.status}</Text>
        </TouchableOpacity>
      ))}

      <Modal visible={!!qrPassId} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Show at gate</Text>
            {qrPassId ? (
              <View style={styles.qrWrap}>
                <QRCode value={qrPassId} size={240} />
              </View>
            ) : null}
            <Text style={styles.passId}>{qrPassId}</Text>
            <TouchableOpacity style={styles.closeBtn} onPress={() => setQrPassId(null)}>
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing['4xl'] },
  title: { fontSize: typography['2xl'], fontWeight: '700' },
  sub: { fontSize: typography.sm, color: colors.neutral[500], marginBottom: spacing.lg },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.lg,
  },
  label: { fontSize: typography.sm, color: colors.neutral[600], marginBottom: spacing.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border },
  chipOn: { backgroundColor: colors.primarySubtle, borderColor: colors.primary },
  chipText: { fontSize: typography.xs, color: colors.neutral[800] },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  primaryBtn: { backgroundColor: colors.primary, padding: spacing.md, borderRadius: radius.lg, alignItems: 'center' },
  primaryText: { color: colors.surface, fontWeight: '600' },
  section: { fontSize: typography.lg, fontWeight: '600', marginBottom: spacing.sm },
  passRow: { padding: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border },
  passTitle: { fontWeight: '600' },
  passMeta: { fontSize: typography.sm, color: colors.neutral[500] },
  err: { color: colors.error, marginBottom: spacing.md },
  modalBg: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: spacing.lg },
  modalCard: { backgroundColor: colors.surface, borderRadius: radius['2xl'], padding: spacing['2xl'], alignItems: 'center' },
  modalTitle: { fontSize: typography.lg, fontWeight: '700', marginBottom: spacing.lg },
  qrWrap: { padding: spacing.md, backgroundColor: colors.surface },
  passId: { fontSize: typography.xs, color: colors.neutral[500], marginTop: spacing.md },
  closeBtn: { marginTop: spacing.lg, paddingHorizontal: spacing['2xl'], paddingVertical: spacing.md },
  closeText: { color: colors.primary, fontWeight: '600' },
});
