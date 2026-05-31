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
import { TOKENS } from '../theme/tokens';

type Card = {
  dham: string;
  crowd: { level: string; pct: number; color: string };
  passesToday: number;
  passQuota?: number;
  passUtilizationPct?: number;
  temperatureC: number | null;
  weatherSource: string;
  waitTimeMins: number;
  roadStatus: string;
  dataSource?: string;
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
        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={TOKENS.colors.teal} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>Live Dashboard</Text>
        <View style={styles.livePill}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>Live</Text>
        </View>
      </View>
      <Text style={styles.sub}>Auto-refresh every 60s · Pull to refresh</Text>
      {lastUpdated ? (
        <Text style={styles.updated}>Last updated: {new Date(lastUpdated).toLocaleString()}</Text>
      ) : null}

      {loading && !cards.length ? <ActivityIndicator style={{ marginTop: TOKENS.spacing.lg }} color={TOKENS.colors.teal} /> : null}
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
          <Text style={styles.stat}>
            📋 Passes today: {c.passesToday}
            {c.passQuota != null ? ` / ${c.passQuota}` : ''}
            {c.passUtilizationPct != null ? ` (${c.passUtilizationPct}% quota)` : ''}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: TOKENS.colors.bg },
  content: { padding: TOKENS.spacing.lg, paddingBottom: TOKENS.spacing.xxl },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: TOKENS.font.xl, fontWeight: '600', color: TOKENS.colors.text },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: TOKENS.colors.tealLight,
    borderRadius: TOKENS.radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  liveDot: { width: 8, height: 8, borderRadius: 8, backgroundColor: TOKENS.colors.success },
  liveText: { color: TOKENS.colors.forest, fontSize: TOKENS.font.xs, fontWeight: '600' },
  sub: { fontSize: TOKENS.font.sm, color: TOKENS.colors.textSub, marginBottom: TOKENS.spacing.xs },
  updated: { fontSize: TOKENS.font.xs, color: TOKENS.colors.textHint, marginBottom: TOKENS.spacing.lg },
  card: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: 18,
    padding: TOKENS.spacing.lg,
    marginBottom: TOKENS.spacing.md,
    borderWidth: 0.5,
    borderColor: TOKENS.colors.borderMid,
  },
  dhamName: { fontSize: TOKENS.font.lg, fontWeight: '600', marginBottom: TOKENS.spacing.sm, color: TOKENS.colors.text },
  barTrack: { height: 4, backgroundColor: TOKENS.colors.borderMid, borderRadius: 2, overflow: 'hidden', marginBottom: TOKENS.spacing.sm },
  barFill: { height: '100%' },
  crowdLabel: { fontSize: TOKENS.font.sm, color: TOKENS.colors.textSub, marginBottom: TOKENS.spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  stat: { fontSize: TOKENS.font.sm, color: TOKENS.colors.text, marginBottom: TOKENS.spacing.xs },
  err: { color: TOKENS.colors.danger, marginBottom: TOKENS.spacing.md },
});
