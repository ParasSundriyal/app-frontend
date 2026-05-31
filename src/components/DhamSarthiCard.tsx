import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BrutalCard } from './BrutalCard';
import { DhamSarthiIcon, DhamSarthiIntent, DhamSarthiPriority, DhamSarthiResponse } from '../chatbot/types/dhamSarthi';
import { NEO } from '../theme/neoBrutal';
import { dedupeActions } from '../chatbot/utils/dhamContext';

type Props = {
  response: DhamSarthiResponse;
  onActionPress?: (action: string) => void;
};

const ICON_MAP: Record<DhamSarthiIcon, keyof typeof Ionicons.glyphMap> = {
  weather: 'partly-sunny-outline',
  route: 'navigate-outline',
  temple: 'business-outline',
  hotel: 'bed-outline',
  hospital: 'medkit-outline',
  emergency: 'warning-outline',
  bag: 'bag-outline',
  map: 'map-outline',
  crowd: 'people-outline',
  info: 'information-circle-outline',
  alert: 'alert-circle-outline',
};

const PRIORITY_COLORS: Record<DhamSarthiPriority, string> = {
  normal: NEO.mint,
  important: NEO.saffron,
  critical: NEO.coral,
};

function str(val: unknown): string {
  if (val == null || val === '') return '';
  return String(val);
}

function DataRow({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <View style={styles.row}>
      <Text style={styles.dataKey}>{label}</Text>
      <Text style={styles.dataValue}>{value}</Text>
    </View>
  );
}

function WeatherBody({ data }: { data: Record<string, unknown> }) {
  const temp = str(data.temperature);
  const condition = str(data.condition);
  return (
    <View style={styles.weatherBlock}>
      {temp ? (
        <View style={styles.weatherHero}>
          <Text style={styles.weatherTemp}>{temp}</Text>
          {condition ? <Text style={styles.weatherCond}>{condition}</Text> : null}
        </View>
      ) : null}
      <View style={styles.dataBlock}>
        <DataRow label="Location" value={str(data.location)} />
        <DataRow label="Clouds" value={str(data.clouds)} />
        <DataRow label="Humidity" value={str(data.humidity)} />
        <DataRow label="Wind" value={str(data.wind)} />
        <DataRow label="Rain chance" value={str(data.rainChance)} />
      </View>
    </View>
  );
}

function TempleInfoBody({ data }: { data: Record<string, unknown> }) {
  return (
    <View style={styles.dataBlock}>
      <DataRow label="Temple" value={str(data.name)} />
      <DataRow label="Location" value={str(data.location)} />
      {str(data.history) ? (
        <View style={styles.textSection}>
          <Text style={styles.sectionLabel}>History</Text>
          <Text style={styles.sectionText}>{str(data.history)}</Text>
        </View>
      ) : null}
      {str(data.importance) ? (
        <View style={styles.textSection}>
          <Text style={styles.sectionLabel}>Significance</Text>
          <Text style={styles.sectionText}>{str(data.importance)}</Text>
        </View>
      ) : null}
    </View>
  );
}

function HotelBody({ data }: { data: Record<string, unknown> }) {
  const hotels = Array.isArray(data.hotels) ? data.hotels : [];
  if (!hotels.length) return null;
  return (
    <View style={styles.arrayBlock}>
      {hotels.map((item, idx) => {
        const h = item as Record<string, unknown>;
        return (
          <View key={idx} style={styles.subCard}>
            <Text style={styles.subCardTitle}>{str(h.name)}</Text>
            <DataRow label="Distance" value={str(h.distance)} />
            <DataRow label="Price" value={str(h.priceRange)} />
          </View>
        );
      })}
    </View>
  );
}

function CrowdBody({ data }: { data: Record<string, unknown> }) {
  const level = str(data.level);
  return (
    <View style={styles.dataBlock}>
      <DataRow label="Location" value={str(data.location)} />
      {level ? (
        <View style={styles.crowdBadgeRow}>
          <Text style={styles.dataKey}>Crowd level</Text>
          <View style={[styles.crowdBadge, /high|very/i.test(level) ? styles.crowdHigh : null]}>
            <Text style={styles.crowdBadgeText}>{level}</Text>
          </View>
        </View>
      ) : null}
      <DataRow label="Est. wait" value={str(data.estimatedWait)} />
      <DataRow label="Status" value={str(data.status)} />
    </View>
  );
}

function DarshanBody({ data }: { data: Record<string, unknown> }) {
  return (
    <View style={styles.dataBlock}>
      <DataRow label="Temple" value={str(data.temple)} />
      <DataRow label="Opens" value={str(data.openingTime)} />
      <DataRow label="Closes" value={str(data.closingTime)} />
      <DataRow label="Wait" value={str(data.estimatedWait)} />
      <DataRow label="Status" value={str(data.status)} />
    </View>
  );
}

function GenericBody({ data }: { data: Record<string, unknown> }) {
  const entries = Object.entries(data).filter(([, v]) => v != null && v !== '');
  if (!entries.length) return null;
  return (
    <View style={styles.dataBlock}>
      {entries.map(([key, value]) => {
        if (Array.isArray(value) && typeof value[0] === 'object') {
          return (
            <View key={key} style={styles.arrayBlock}>
              {value.map((item, idx) => (
                <View key={idx} style={styles.subCard}>
                  {Object.entries(item as Record<string, unknown>).map(([k, v]) =>
                    v ? (
                      <Text key={k} style={styles.dataLine}>
                        <Text style={styles.dataKey}>{k}: </Text>
                        {String(v)}
                      </Text>
                    ) : null,
                  )}
                </View>
              ))}
            </View>
          );
        }
        if (Array.isArray(value)) {
          return <DataRow key={key} label={key} value={value.map(String).join(', ')} />;
        }
        return <DataRow key={key} label={key} value={String(value)} />;
      })}
    </View>
  );
}

function IntentBody({ intent, data }: { intent: DhamSarthiIntent; data: Record<string, unknown> }) {
  switch (intent) {
    case 'weather':
      return <WeatherBody data={data} />;
    case 'temple_info':
      return <TempleInfoBody data={data} />;
    case 'hotel_search':
      return <HotelBody data={data} />;
    case 'crowd_status':
      return <CrowdBody data={data} />;
    case 'darshan':
      return <DarshanBody data={data} />;
    default:
      return <GenericBody data={data} />;
  }
}

export const DhamSarthiCard: React.FC<Props> = ({ response, onActionPress }) => {
  const iconName = ICON_MAP[response.icon] || 'information-circle-outline';
  const priorityColor = PRIORITY_COLORS[response.priority] || NEO.mint;
  const actions = useMemo(() => dedupeActions(response.actions), [response.actions]);

  return (
    <BrutalCard style={styles.card} shadowSm>
      <View style={styles.header}>
        <View style={[styles.iconWrap, { backgroundColor: priorityColor }]}>
          <Ionicons name={iconName} size={18} color={NEO.ink} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title}>{response.title}</Text>
          {response.priority !== 'normal' ? (
            <View style={[styles.priorityBadge, { backgroundColor: priorityColor }]}>
              <Text style={styles.priorityText}>{response.priority}</Text>
            </View>
          ) : null}
        </View>
      </View>

      <Text style={styles.summary}>{response.summary}</Text>
      <IntentBody intent={response.intent} data={response.data} />

      {actions.length > 0 ? (
        <View style={styles.actionsRow}>
          {actions.map((action, index) => (
            <TouchableOpacity
              key={`${index}-${action}`}
              style={styles.actionChip}
              onPress={() => onActionPress?.(action)}
              activeOpacity={0.75}
            >
              <Text style={styles.actionText}>{action}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </BrutalCard>
  );
};

const styles = StyleSheet.create({
  card: { maxWidth: '92%', marginVertical: 4 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 8 },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: NEO.radiusSm,
    borderWidth: 2,
    borderColor: NEO.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1, gap: 4 },
  title: { fontSize: 15, fontWeight: '800', color: NEO.ink, lineHeight: 20 },
  priorityBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: NEO.ink,
  },
  priorityText: { fontSize: 10, fontWeight: '800', color: NEO.ink, textTransform: 'uppercase' },
  summary: { fontSize: 14, lineHeight: 20, color: NEO.textSub, marginBottom: 8 },
  weatherBlock: { marginBottom: 8 },
  weatherHero: {
    backgroundColor: NEO.sky,
    borderWidth: 2,
    borderColor: NEO.ink,
    borderRadius: NEO.radiusSm,
    padding: 12,
    marginBottom: 8,
    alignItems: 'center',
  },
  weatherTemp: { fontSize: 32, fontWeight: '900', color: NEO.ink },
  weatherCond: { fontSize: 14, fontWeight: '600', color: NEO.textSub, marginTop: 4, textTransform: 'capitalize' },
  dataBlock: { gap: 6, marginBottom: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  dataKey: { fontSize: 12, fontWeight: '700', color: NEO.ink, flex: 1 },
  dataValue: { fontSize: 12, color: NEO.textSub, flex: 1.2, textAlign: 'right' },
  dataLine: { fontSize: 12, color: NEO.textSub, lineHeight: 18 },
  textSection: { gap: 4, marginTop: 4 },
  sectionLabel: { fontSize: 12, fontWeight: '800', color: NEO.ink },
  sectionText: { fontSize: 12, lineHeight: 18, color: NEO.textSub },
  arrayBlock: { gap: 6 },
  subCard: {
    backgroundColor: NEO.bg,
    borderWidth: 2,
    borderColor: NEO.ink,
    borderRadius: NEO.radiusSm,
    padding: 8,
    gap: 4,
  },
  subCardTitle: { fontSize: 13, fontWeight: '800', color: NEO.ink },
  crowdBadgeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  crowdBadge: {
    backgroundColor: NEO.mint,
    borderWidth: 2,
    borderColor: NEO.ink,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  crowdHigh: { backgroundColor: NEO.saffron },
  crowdBadgeText: { fontSize: 12, fontWeight: '800', color: NEO.ink },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  actionChip: {
    backgroundColor: NEO.lime,
    borderWidth: 2,
    borderColor: NEO.ink,
    borderRadius: NEO.radiusSm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  actionText: { fontSize: 11, fontWeight: '700', color: NEO.ink },
});
