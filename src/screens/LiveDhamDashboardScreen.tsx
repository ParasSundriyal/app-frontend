import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { api } from '../api/client';
import { colors, radius, spacing, typography } from '../theme';

type Card = {
  dham: string;
  crowd: { level: string; pct: number; color: string };
  passesToday: number;
  temperatureC: number | null;
  weatherSource: string;
  waitTimeMins: number;
  roadStatus: string;
};

export const LiveDhamDashboardScreen: React.FC = () => {
  const [cards, setCards] = useState<Card[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await api.dashboard.live();
      setCards(data.cards || []);
      setLastUpdated(data.lastUpdated || '');
    } catch (e: any) {
      setError(e?.message || 'Failed to load');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, [load]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} />
      }
    >
      <Text style={styles.title}>Live Dham dashboard</Text>
      <Text style={styles.sub}>Auto-refresh every 60s · Pull to refresh</Text>
      {lastUpdated ? (
        <Text style={styles.updated}>Last updated: {new Date(lastUpdated).toLocaleString()}</Text>
      ) : null}

      {loading && !cards.length ? <ActivityIndicator style={{ marginTop: spacing.lg }} color={colors.primary} /> : null}
      {error ? <Text style={styles.err}>{error}</Text> : null}

      {cards.map((c) => (
        <View key={c.dham} style={styles.card}>
          <Text style={styles.dhamName}>{c.dham}</Text>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${c.crowd.pct}%`, backgroundColor: c.crowd.color }]} />
          </View>
          <Text style={styles.crowdLabel}>Crowd: {c.crowd.level}</Text>
          <View style={styles.row}>
            <Text style={styles.stat}>🌡 {c.temperatureC != null ? `${c.temperatureC.toFixed(1)}°C` : '—'} ({c.weatherSource})</Text>
          </View>
          <Text style={styles.stat}>⏱ Wait ~{c.waitTimeMins} min</Text>
          <Text style={styles.stat}>🛣 Road: {c.roadStatus}</Text>
          <Text style={styles.stat}>📋 Passes today (proxy): {c.passesToday}</Text>
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  title: { fontSize: typography['2xl'], fontWeight: '700', color: colors.neutral[900] },
  sub: { fontSize: typography.sm, color: colors.neutral[500], marginBottom: spacing.xs },
  updated: { fontSize: typography.xs, color: colors.neutral[400], marginBottom: spacing.lg },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dhamName: { fontSize: typography.lg, fontWeight: '700', marginBottom: spacing.sm },
  barTrack: { height: 8, backgroundColor: colors.neutral[100], borderRadius: 4, overflow: 'hidden', marginBottom: spacing.sm },
  barFill: { height: '100%' },
  crowdLabel: { fontSize: typography.sm, color: colors.neutral[600], marginBottom: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  stat: { fontSize: typography.sm, color: colors.neutral[700], marginBottom: spacing.xs },
  err: { color: colors.error, marginBottom: spacing.md },
});
