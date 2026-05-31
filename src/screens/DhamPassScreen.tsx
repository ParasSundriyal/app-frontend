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
import { TOKENS } from '../theme/tokens';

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

      {loading ? <ActivityIndicator color={TOKENS.colors.teal} /> : null}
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
  container: { flex: 1, backgroundColor: TOKENS.colors.bg },
  content: { padding: TOKENS.spacing.lg, paddingBottom: TOKENS.spacing.xxl },
  title: { fontSize: TOKENS.font.xl, fontWeight: '600', color: TOKENS.colors.text },
  sub: { fontSize: TOKENS.font.sm, color: TOKENS.colors.textSub, marginBottom: TOKENS.spacing.lg },
  card: {
    backgroundColor: TOKENS.colors.forest,
    borderRadius: 20,
    padding: TOKENS.spacing.lg,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.15)',
    marginBottom: TOKENS.spacing.lg,
  },
  label: { fontSize: TOKENS.font.sm, color: 'rgba(255,255,255,0.75)', marginBottom: TOKENS.spacing.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.md },
  chip: { paddingHorizontal: TOKENS.spacing.md, paddingVertical: TOKENS.spacing.sm, borderRadius: TOKENS.radius.full, borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.28)' },
  chipOn: { backgroundColor: TOKENS.colors.tealLight, borderColor: TOKENS.colors.teal },
  chipText: { fontSize: TOKENS.font.xs, color: TOKENS.colors.white },
  input: { borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.28)', borderRadius: TOKENS.radius.md, padding: TOKENS.spacing.md, marginBottom: TOKENS.spacing.md, color: TOKENS.colors.white },
  primaryBtn: { backgroundColor: TOKENS.colors.teal, height: 52, borderRadius: TOKENS.radius.full, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: TOKENS.colors.white, fontWeight: '600', fontSize: TOKENS.font.md },
  section: { fontSize: TOKENS.font.lg, fontWeight: '600', marginBottom: TOKENS.spacing.sm, color: TOKENS.colors.text },
  passRow: { padding: TOKENS.spacing.md, backgroundColor: TOKENS.colors.card, borderRadius: TOKENS.radius.lg, marginBottom: TOKENS.spacing.sm, borderWidth: 0.5, borderColor: TOKENS.colors.border },
  passTitle: { fontWeight: '600', color: TOKENS.colors.text },
  passMeta: { fontSize: TOKENS.font.sm, color: TOKENS.colors.textSub },
  err: { color: TOKENS.colors.danger, marginBottom: TOKENS.spacing.md },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: TOKENS.spacing.lg },
  modalCard: { backgroundColor: TOKENS.colors.card, borderRadius: TOKENS.radius.xl, padding: TOKENS.spacing.xl, alignItems: 'center' },
  modalTitle: { fontSize: TOKENS.font.lg, fontWeight: '600', marginBottom: TOKENS.spacing.lg, color: TOKENS.colors.text },
  qrWrap: { padding: TOKENS.spacing.md, backgroundColor: TOKENS.colors.card, borderRadius: TOKENS.radius.sm },
  passId: { fontSize: TOKENS.font.xs, color: TOKENS.colors.textSub, marginTop: TOKENS.spacing.md },
  closeBtn: { marginTop: TOKENS.spacing.lg, paddingHorizontal: TOKENS.spacing.xl, paddingVertical: TOKENS.spacing.md },
  closeText: { color: TOKENS.colors.teal, fontWeight: '600' },
});
