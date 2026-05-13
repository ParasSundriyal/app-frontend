import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../../theme';

export type DayCardData = {
  day: number;
  date: string;
  title: string;
  location: string;
  dham: string | null;
  weather: { avgTempC: number; condition: string; rainMm: number };
  crowdLevel: string | null;
  events: { time: string; title: string; note?: string }[];
  estimatedCost: number;
  warning?: string | null;
  tip?: string | null;
};

function crowdColor(level: string | null) {
  if (!level) return colors.neutral[400];
  const u = level.toLowerCase();
  if (u === 'low') return '#16a34a';
  if (u === 'high') return colors.error;
  return '#d97706';
}

function weatherEmoji(cond: string) {
  const c = cond?.toLowerCase() || '';
  if (c.includes('rain') || c.includes('drizzle')) return '🌧️';
  if (c.includes('snow')) return '❄️';
  if (c.includes('thunder')) return '⛈️';
  if (c.includes('clear')) return '☀️';
  return '☁️';
}

export const DayCard: React.FC<{ data: DayCardData }> = ({ data }) => {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.dayPill}>
          <Text style={styles.dayPillText}>Day {data.day}</Text>
        </View>
        <Text style={styles.date}>{data.date}</Text>
      </View>
      <Text style={styles.title}>{data.title}</Text>
      <Text style={styles.loc}>📍 {data.location}</Text>
      {data.dham ? (
        <View style={styles.row}>
          <Text style={styles.dham}>🏔️ {data.dham}</Text>
          {data.crowdLevel ? (
            <View
              style={[
                styles.crowdBadge,
                { borderColor: crowdColor(data.crowdLevel) },
              ]}
            >
              <Text style={[styles.crowdText, { color: crowdColor(data.crowdLevel) }]}>
                Crowd: {data.crowdLevel}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.weatherBar}>
        <Text style={styles.weatherText}>
          {weatherEmoji(data.weather.condition)} {Math.round(data.weather.avgTempC)}°C ·{' '}
          {data.weather.condition}
          {data.weather.rainMm > 0 ? ` · rain ${data.weather.rainMm}mm` : ''}
        </Text>
      </View>

      <View style={styles.timeline}>
        {(data.events || []).map((e, i) => (
          <View key={i} style={styles.evRow}>
            <Text style={styles.evTime}>{e.time}</Text>
            <View style={styles.dotCol}>
              <View style={styles.dot} />
              {i < (data.events?.length || 0) - 1 ? <View style={styles.line} /> : null}
            </View>
            <View style={styles.evBody}>
              <Text style={styles.evTitle}>{e.title}</Text>
              {e.note ? <Text style={styles.evNote}>{e.note}</Text> : null}
            </View>
          </View>
        ))}
      </View>

      <Text style={styles.cost}>Est. ₹{data.estimatedCost.toLocaleString('en-IN')} / person</Text>

      {data.warning ? (
        <View style={styles.warnBanner}>
          <Text style={styles.warnText}>⚠️ {data.warning}</Text>
        </View>
      ) : null}
      {data.tip ? <Text style={styles.tip}>💡 {data.tip}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  dayPill: {
    backgroundColor: '#0d9488',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  dayPillText: { color: '#fff', fontWeight: '700', fontSize: typography.xs },
  date: { fontSize: typography.sm, color: colors.neutral[500] },
  title: { fontSize: typography.lg, fontWeight: '700', color: colors.neutral[900] },
  loc: { fontSize: typography.sm, color: colors.neutral[600], marginTop: spacing.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center', marginTop: spacing.xs },
  dham: { fontSize: typography.sm, fontWeight: '600' },
  crowdBadge: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  crowdText: { fontSize: typography.xs, fontWeight: '700' },
  weatherBar: {
    marginTop: spacing.md,
    backgroundColor: colors.neutral[100],
    padding: spacing.sm,
    borderRadius: radius.md,
  },
  weatherText: { fontSize: typography.sm, color: colors.neutral[800] },
  timeline: { marginTop: spacing.md },
  evRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.sm },
  evTime: { width: 48, fontSize: typography.xs, color: colors.neutral[500], paddingTop: 2 },
  dotCol: { width: 16, alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  line: { width: 2, flex: 1, minHeight: 16, backgroundColor: colors.border, marginVertical: 2 },
  evBody: { flex: 1, paddingLeft: spacing.sm },
  evTitle: { fontSize: typography.sm, fontWeight: '600', color: colors.neutral[900] },
  evNote: { fontSize: typography.xs, color: colors.neutral[500], marginTop: 2 },
  cost: {
    marginTop: spacing.md,
    fontSize: typography.sm,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  warnBanner: {
    marginTop: spacing.sm,
    backgroundColor: '#fef3c7',
    padding: spacing.sm,
    borderRadius: radius.md,
  },
  warnText: { fontSize: typography.xs, color: '#92400e' },
  tip: { marginTop: spacing.sm, fontSize: typography.xs, fontStyle: 'italic', color: colors.neutral[600] },
});
