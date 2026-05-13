import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DHAM_COORDINATES } from '../data/trekRoutes';
import { getCurrentPosition, haversineDistance, requestLocationPermission } from '../services/gpsService';
import { colors, radius, spacing, typography } from '../theme';

export const SOSScreen: React.FC = () => {
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    (async () => {
      const permission = await requestLocationPermission();
      if (!permission.granted) return;
      const coords = await getCurrentPosition();
      setPosition({ lat: coords.lat, lng: coords.lng });
    })();
  }, []);

  const nearest = useMemo(() => {
    if (!position) return null;
    return Object.entries(DHAM_COORDINATES)
      .map(([name, coords]) => ({
        name,
        coords,
        distance: haversineDistance(position.lat, position.lng, coords.lat, coords.lng),
      }))
      .sort((a, b) => a.distance - b.distance)[0];
  }, [position]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>SOS Reference</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Your current coordinates</Text>
        <Text style={styles.value}>
          {position ? `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}` : 'Fetching GPS...'}
        </Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>Nearest dham reference</Text>
        <Text style={styles.value}>
          {nearest
            ? `${nearest.name}: ${nearest.coords.lat.toFixed(4)}, ${nearest.coords.lng.toFixed(
                4,
              )} (${(nearest.distance / 1000).toFixed(1)} km)`
            : 'Calculating...'}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg, gap: spacing.md },
  title: { fontSize: typography.xl, fontWeight: '800', color: colors.neutral[900] },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  label: { fontSize: typography.sm, color: colors.neutral[600] },
  value: { marginTop: spacing.xs, fontSize: typography.base, fontWeight: '700', color: colors.neutral[900] },
});

