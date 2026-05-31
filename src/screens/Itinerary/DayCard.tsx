import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { ITINERARY_THEME as T } from './itineraryTheme';

export type PoiSlot = {
  name: string;
  category?: string;
  description?: string;
  image?: string | null;
  time?: string;
  estimatedMinutes?: number;
};

export type DayCardData = {
  day: number;
  date: string;
  title: string;
  location: string;
  dham: string | null;
  dhamKey?: string | null;
  weather: {
    avgTempC: number;
    condition: string;
    rainMm?: number;
  };
  rainChance?: number;
  weatherWarning?: boolean;
  snowWarning?: boolean;
  crowdLevel: string | null;
  crowdBadge?: { emoji: string; label: string; level: string } | null;
  slots?: {
    morning?: PoiSlot[];
    afternoon?: PoiSlot[];
    evening?: PoiSlot[];
  };
  events: { time: string; title: string; note?: string; image?: string; category?: string }[];
  travel?: {
    mode?: string;
    distanceKm?: number;
    durationHours?: number;
    note?: string;
  };
  estimatedCost: number;
  weatherSource?: string;
  warning?: string | null;
  tip?: string | null;
};

function crowdColor(level: string | null) {
  if (!level) return T.textMuted;
  const u = level.toLowerCase();
  if (u === 'low') return '#16a34a';
  if (u === 'high') return T.danger;
  return T.warning;
}

function weatherEmoji(cond: string) {
  const c = cond?.toLowerCase() || '';
  if (c.includes('rain') || c.includes('drizzle')) return '🌧️';
  if (c.includes('snow')) return '❄️';
  if (c.includes('thunder')) return '⛈️';
  if (c.includes('clear')) return '☀️';
  return '☁️';
}

function categoryIcon(cat?: string) {
  const c = (cat || '').toLowerCase();
  if (c.includes('religion')) return '🛕';
  if (c.includes('natural') || c.includes('mountain')) return '🏔️';
  if (c.includes('historic')) return '🏛️';
  if (c.includes('travel')) return '🚗';
  return '📍';
}

function SlotBlock({ label, items }: { label: string; items?: PoiSlot[] }) {
  if (!items?.length) return null;
  return (
    <View style={styles.slotBlock}>
      <Text style={styles.slotLabel}>{label}</Text>
      {items.map((p, i) => (
        <View key={i} style={styles.poiRow}>
          {p.image ? (
            <Image source={{ uri: p.image }} style={styles.thumb} />
          ) : (
            <View style={styles.thumbPlaceholder}>
              <Text>{categoryIcon(p.category)}</Text>
            </View>
          )}
          <View style={styles.poiBody}>
            <Text style={styles.poiName}>
              {categoryIcon(p.category)} {p.name}
            </Text>
            {p.time ? <Text style={styles.poiTime}>{p.time}</Text> : null}
            {p.description ? (
              <Text style={styles.poiDesc} numberOfLines={2}>
                {p.description}
              </Text>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

export const DayCard: React.FC<{ data: DayCardData }> = ({ data }) => {
  const badge = data.crowdBadge;
  const useSlots =
    data.slots &&
    (data.slots.morning?.length || data.slots.afternoon?.length || data.slots.evening?.length);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.dayPill}>
          <Text style={styles.dayPillText}>Day {data.day}</Text>
        </View>
        <Text style={styles.date}>{data.date}</Text>
        {data.weatherWarning ? <Text style={styles.warnIcon}>⚠️</Text> : null}
      </View>

      <Text style={styles.title}>{data.title}</Text>
      <Text style={styles.loc}>📍 {data.location}</Text>

      {data.dham ? (
        <View style={styles.row}>
          <View style={styles.dhamBadge}>
            <Text style={styles.dhamBadgeText}>{data.dham}</Text>
          </View>
          {badge || data.crowdLevel ? (
            <Text style={[styles.crowdText, { color: crowdColor(data.crowdLevel) }]}>
              {badge?.emoji || '🟡'} {badge?.label || data.crowdLevel}
            </Text>
          ) : null}
        </View>
      ) : null}

      <View style={styles.weatherBar}>
        <Text style={styles.weatherText}>
          {weatherEmoji(data.weather.condition)} {Math.round(data.weather.avgTempC)}°C ·{' '}
          {data.weather.condition}
          {data.rainChance != null ? ` · rain ${data.rainChance}%` : ''}
          {data.snowWarning ? ' · snow risk' : ''}
        </Text>
        {data.weatherSource ? (
          <Text style={styles.weatherSource}>
            {data.weatherSource === 'openweather' ? '● Live forecast (IST)' : '○ Seasonal estimate'}
          </Text>
        ) : null}
      </View>

      {useSlots ? (
        <>
          <SlotBlock label="Morning" items={data.slots?.morning} />
          <SlotBlock label="Afternoon" items={data.slots?.afternoon} />
          <SlotBlock label="Evening" items={data.slots?.evening} />
        </>
      ) : (
        <View style={styles.timeline}>
          {(data.events || []).map((e, i) => (
            <View key={i} style={styles.evRow}>
              <Text style={styles.evTime}>{e.time}</Text>
              <View style={styles.evBody}>
                <Text style={styles.evTitle}>{e.title}</Text>
                {e.note ? <Text style={styles.evNote}>{e.note}</Text> : null}
              </View>
            </View>
          ))}
        </View>
      )}

      {data.travel ? (
        <View style={styles.travelBox}>
          <Text style={styles.travelText}>
            🛣️ {data.travel.distanceKm ?? 0} km · ~{data.travel.durationHours ?? 0}h ·{' '}
            {data.travel.mode}
            {data.travel.note ? ` · ${data.travel.note}` : ''}
          </Text>
        </View>
      ) : null}

      <Text style={styles.cost}>
        Est. ₹{data.estimatedCost.toLocaleString('en-IN')} / person today
      </Text>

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
    backgroundColor: T.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: T.border,
  },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 },
  dayPill: {
    backgroundColor: T.saffron,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  dayPillText: { color: T.white, fontWeight: '800', fontSize: 12 },
  date: { flex: 1, fontSize: 13, color: T.textMuted },
  warnIcon: { fontSize: 18 },
  title: { fontSize: 17, fontWeight: '700', color: T.text },
  loc: { fontSize: 13, color: T.textMuted, marginTop: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 8 },
  dhamBadge: {
    backgroundColor: T.greenLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  dhamBadgeText: { fontSize: 12, fontWeight: '700', color: T.green },
  crowdText: { fontSize: 12, fontWeight: '700' },
  weatherBar: {
    marginTop: 10,
    backgroundColor: T.greenLight,
    padding: 10,
    borderRadius: 10,
  },
  weatherText: { fontSize: 13, color: T.text },
  weatherSource: { fontSize: 10, color: T.textMuted, marginTop: 4 },
  slotBlock: { marginTop: 12 },
  slotLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: T.saffronDark,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  poiRow: { flexDirection: 'row', marginBottom: 10, gap: 10 },
  thumb: { width: 56, height: 56, borderRadius: 8, backgroundColor: T.border },
  thumbPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: T.greenLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  poiBody: { flex: 1 },
  poiName: { fontSize: 14, fontWeight: '700', color: T.text },
  poiTime: { fontSize: 11, color: T.textMuted, marginTop: 2 },
  poiDesc: { fontSize: 12, color: T.textMuted, marginTop: 4 },
  timeline: { marginTop: 12 },
  evRow: { flexDirection: 'row', marginBottom: 8 },
  evTime: { width: 72, fontSize: 11, color: T.textMuted },
  evBody: { flex: 1 },
  evTitle: { fontSize: 14, fontWeight: '600' },
  evNote: { fontSize: 12, color: T.textMuted, marginTop: 2 },
  travelBox: {
    marginTop: 10,
    padding: 8,
    backgroundColor: T.saffronLight,
    borderRadius: 8,
  },
  travelText: { fontSize: 12, color: T.text },
  cost: { marginTop: 12, fontSize: 14, fontWeight: '700', color: T.green },
  warnBanner: {
    marginTop: 8,
    backgroundColor: '#FEF3C7',
    padding: 8,
    borderRadius: 8,
  },
  warnText: { fontSize: 12, color: '#92400E' },
  tip: { marginTop: 6, fontSize: 12, fontStyle: 'italic', color: T.textMuted },
});
