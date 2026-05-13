import React, { useState } from 'react';
import { LayoutAnimation, Platform, StyleSheet, Text, TouchableOpacity, UIManager, View } from 'react-native';
import { colors, radius, spacing, typography } from '../../theme';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type Attraction = { name: string; distance?: number; type?: string; description?: string };
type Alt = { name: string; distance?: number; description?: string };

export const NearbyPlacesCard: React.FC<{
  dham: string | null;
  nearbyAttractions?: Attraction[];
  alternatives?: Alt[];
  crowdLevel?: string | null;
}> = ({ dham, nearbyAttractions = [], alternatives = [], crowdLevel }) => {
  const [open, setOpen] = useState(false);
  if (!dham) return null;
  const high = (crowdLevel || '').toLowerCase() === 'high';
  if (!nearbyAttractions.length && !alternatives.length) return null;

  return (
    <View style={styles.card}>
      <TouchableOpacity
        onPress={() => {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          setOpen(!open);
        }}
        style={styles.header}
      >
        <Text style={styles.title}>Nearby & alternatives · {dham}</Text>
        <Text style={styles.chev}>{open ? '▲' : '▼'}</Text>
      </TouchableOpacity>
      {open ? (
        <View style={styles.body}>
          {nearbyAttractions.map((a, i) => (
            <View key={i} style={styles.item}>
              <Text style={styles.name}>{a.name}</Text>
              <Text style={styles.meta}>
                {a.distance != null ? `${a.distance} km` : ''}
                {a.type ? ` · ${a.type}` : ''}
              </Text>
              {a.description ? <Text style={styles.desc}>{a.description}</Text> : null}
            </View>
          ))}
          {high && alternatives.length ? (
            <View style={styles.altBox}>
              <Text style={styles.altTitle}>Less crowded options</Text>
              {alternatives.map((x, i) => (
                <View key={i} style={styles.item}>
                  <Text style={styles.name}>{x.name}</Text>
                  {x.distance != null ? <Text style={styles.meta}>{x.distance} km</Text> : null}
                  {x.description ? <Text style={styles.desc}>{x.description}</Text> : null}
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
  },
  title: { fontSize: typography.sm, fontWeight: '700', color: colors.neutral[800] },
  chev: { fontSize: 12, color: colors.neutral[500] },
  body: { paddingHorizontal: spacing.md, paddingBottom: spacing.md },
  item: { marginBottom: spacing.sm },
  name: { fontWeight: '700', fontSize: typography.sm, color: colors.neutral[900] },
  meta: { fontSize: 11, color: colors.neutral[600] },
  desc: { fontSize: typography.xs, color: colors.neutral[700], marginTop: 2 },
  altBox: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fcd34d',
  },
  altTitle: { fontWeight: '800', fontSize: typography.xs, color: '#92400e', marginBottom: spacing.xs },
});
