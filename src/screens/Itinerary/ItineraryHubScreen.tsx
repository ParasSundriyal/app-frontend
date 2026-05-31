import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  loadItineraryOffline,
  OfflineItineraryRecord,
} from '../../utils/itineraryOfflineStorage';
import { ItineraryFormScreen } from './ItineraryForm';
import { ITINERARY_THEME as T } from './itineraryTheme';
import type { GenerateItineraryPayload } from '../../services/itineraryAPI';

type RootParam = {
  ItineraryResult: {
    result: Record<string, unknown>;
    itineraryId?: string;
    inputParams?: GenerateItineraryPayload;
    fromOffline?: boolean;
  };
};

function formatSavedAt(iso: string) {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export const ItineraryHubScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootParam>>();
  const [offline, setOffline] = useState<OfflineItineraryRecord | null>(null);
  const [loadingOffline, setLoadingOffline] = useState(true);

  const refreshOffline = useCallback(async () => {
    setLoadingOffline(true);
    const data = await loadItineraryOffline();
    setOffline(data);
    setLoadingOffline(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refreshOffline();
    }, [refreshOffline]),
  );

  const result = offline?.result as {
    totalDays?: number;
    totalCostPerPerson?: number;
    summary?: string;
    selectedDhams?: string[];
    days?: { date: string; title: string; dham?: string | null }[];
  } | undefined;

  const openOffline = () => {
    if (!offline) return;
    navigation.navigate('ItineraryResult', {
      result: offline.result,
      itineraryId: offline.itineraryId,
      inputParams: offline.inputParams,
      fromOffline: true,
    });
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>My Yatra Itinerary</Text>

      {loadingOffline ? (
        <ActivityIndicator color={T.green} style={{ marginVertical: 24 }} />
      ) : offline && result?.days?.length ? (
        <View style={styles.savedCard}>
          <View style={styles.savedHeader}>
            <Text style={styles.savedBadge}>📱 Saved on device</Text>
            <Text style={styles.savedAt}>Updated {formatSavedAt(offline.savedAt)}</Text>
          </View>
          <Text style={styles.savedSummary}>
            {result.summary ||
              `${result.totalDays || result.days.length} day plan · ${(result.selectedDhams || []).length} dham(s)`}
          </Text>
          <Text style={styles.savedCost}>
            Est. ₹{result.totalCostPerPerson?.toLocaleString('en-IN') || '—'} / person
          </Text>
          <View style={styles.previewDays}>
            {(result.days || []).slice(0, 3).map((d, i) => (
              <Text key={i} style={styles.previewLine}>
                Day {i + 1} · {d.date} — {d.dham || d.title}
              </Text>
            ))}
            {(result.days?.length || 0) > 3 ? (
              <Text style={styles.previewMore}>+{(result.days?.length || 0) - 3} more days</Text>
            ) : null}
          </View>
          <TouchableOpacity style={styles.viewBtn} onPress={openOffline}>
            <Text style={styles.viewBtnText}>View full itinerary</Text>
          </TouchableOpacity>
          <Text style={styles.offlineNote}>
            Works without internet. Generate a new plan below to replace this save.
          </Text>
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No saved itinerary yet</Text>
          <Text style={styles.emptySub}>
            Your plan is saved automatically after you generate one — you can open it here anytime,
            even offline.
          </Text>
        </View>
      )}

      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>Plan a new trip</Text>
        <View style={styles.dividerLine} />
      </View>

      <ItineraryFormScreen embedded onSaved={refreshOffline} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: T.greenLight },
  content: { paddingBottom: 32 },
  pageTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: T.greenDark,
    paddingHorizontal: 16,
    paddingTop: 8,
    marginBottom: 8,
  },
  savedCard: {
    marginHorizontal: 16,
    backgroundColor: T.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: T.border,
    marginBottom: 8,
  },
  savedHeader: { marginBottom: 8 },
  savedBadge: { fontSize: 13, fontWeight: '800', color: T.green },
  savedAt: { fontSize: 11, color: T.textMuted, marginTop: 4 },
  savedSummary: { fontSize: 15, color: T.text, marginBottom: 6 },
  savedCost: { fontSize: 16, fontWeight: '700', color: T.saffronDark, marginBottom: 10 },
  previewDays: {
    backgroundColor: T.greenLight,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  previewLine: { fontSize: 12, color: T.text, marginBottom: 4 },
  previewMore: { fontSize: 11, color: T.textMuted, fontStyle: 'italic' },
  viewBtn: {
    backgroundColor: T.green,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  viewBtnText: { color: T.white, fontWeight: '800', fontSize: 15 },
  offlineNote: { fontSize: 11, color: T.textMuted, marginTop: 10, textAlign: 'center' },
  emptyCard: {
    marginHorizontal: 16,
    padding: 20,
    backgroundColor: T.saffronLight,
    borderRadius: 14,
    marginBottom: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: T.saffronDark },
  emptySub: { fontSize: 13, color: T.textMuted, marginTop: 8, lineHeight: 20 },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
    paddingHorizontal: 16,
    gap: 10,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: T.border },
  dividerText: { fontSize: 13, fontWeight: '700', color: T.textMuted },
});
