import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../theme';

export const EasBuildInfoScreen: React.FC = () => {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>EAS builds</Text>
      <Text style={styles.body}>
        This project includes expo-dev-client for custom native code when you need it. Maps use react-native-maps
        with free OSM-style tiles (Carto) — no Mapbox billing.
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Development client (Android example)</Text>
        <Text style={styles.mono}>npm run build:dev:android</Text>
        <Text style={styles.li}>Install the APK on device or emulator.</Text>
        <Text style={styles.mono}>npm run start:dev</Text>
        <Text style={styles.li}>Open the dev client and load the JS bundle from Metro.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Internal / store builds</Text>
        <Text style={styles.mono}>npm run build:preview:android</Text>
        <Text style={styles.mono}>npm run build:prod:android</Text>
        <Text style={styles.li}>iOS: build:dev:ios / build:preview:ios / build:prod:ios (Apple team setup required).</Text>
      </View>

      <View style={styles.note}>
        <Text style={styles.noteTitle}>Google Maps on Android</Text>
        <Text style={styles.bodyMuted}>
          This screen uses UrlTile OSM-style layers, not the Google basemap. If you add Google as the base map
          elsewhere, you may still need a Google Maps API key for production per Google’s terms.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing['2xl'] },
  title: { fontSize: typography['2xl'], fontWeight: '700', marginBottom: spacing.md },
  body: { fontSize: typography.base, color: colors.neutral[600], lineHeight: 24, marginBottom: spacing.lg },
  bodyMuted: { fontSize: typography.sm, color: colors.neutral[600], lineHeight: 22 },
  card: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  cardTitle: { fontWeight: '700', marginBottom: spacing.sm, color: colors.neutral[800] },
  li: { fontSize: typography.sm, color: colors.neutral[700], lineHeight: 22, marginBottom: spacing.sm },
  mono: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: colors.primaryDark,
    marginBottom: spacing.xs,
    backgroundColor: colors.neutral[100],
    padding: spacing.sm,
    borderRadius: radius.md,
  },
  note: {
    backgroundColor: colors.primarySubtle,
    padding: spacing.lg,
    borderRadius: radius.lg,
    marginTop: spacing.sm,
  },
  noteTitle: { fontWeight: '600', marginBottom: spacing.sm, color: colors.primaryDark },
});
