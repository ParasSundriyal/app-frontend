import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';

export function RouteBottomSheet({
  selectedDham,
  setSelectedDham,
  selectedRoute,
  setSelectedRoute,
  routes,
  dhamCoordinates,
  userAltitude,
  altitudeWarning,
  onJumpToDham,
}) {
  const routeAltitudeRange = useMemo(() => {
    if (!selectedRoute?.coordinates?.length) return { min: 0, max: 0 };
    const altitudes = selectedRoute.coordinates.map((c) => c.altitude || 0);
    return { min: Math.min(...altitudes), max: Math.max(...altitudes) };
  }, [selectedRoute]);

  const sliderMax = Math.max(routeAltitudeRange.max || 1, 1);

  return (
    <View style={styles.sheet}>
      <View style={styles.handle} />
      <Text style={styles.head}>{selectedDham.toUpperCase()}</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {Object.keys(dhamCoordinates).map((dham) => (
          <Pressable
            key={dham}
            onPress={() => {
              setSelectedDham(dham);
              onJumpToDham?.(dham);
            }}
            style={[styles.chip, dham === selectedDham && styles.chipOn]}
          >
            <Text style={[styles.chipText, dham === selectedDham && styles.chipTextOn]}>
              {dham}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <Text style={styles.label}>Trek routes</Text>
      {routes.length ? (
        routes.map((route) => (
          <Pressable
            key={route.id}
            style={[styles.routeCard, selectedRoute?.id === route.id && styles.routeCardOn]}
            onPress={() => setSelectedRoute(route)}
          >
            <Text style={styles.routeTitle}>{route.name}</Text>
            <Text style={styles.routeMeta}>
              {route.distance} km • {route.duration} • {route.difficulty}
            </Text>
          </Pressable>
        ))
      ) : (
        <Text style={styles.empty}>No trek data for this dham yet.</Text>
      )}

      <Text style={styles.label}>Your altitude</Text>
      <Text style={styles.altitude}>{Math.round(userAltitude || 0)} m</Text>
      <Slider
        value={Math.min(userAltitude || 0, sliderMax)}
        minimumValue={routeAltitudeRange.min}
        maximumValue={sliderMax}
        minimumTrackTintColor="#0D9488"
        maximumTrackTintColor="#CBD5E1"
      />
      {altitudeWarning ? <Text style={styles.warnText}>{altitudeWarning.message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 340,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  handle: { width: 48, height: 4, borderRadius: 999, backgroundColor: '#CBD5E1', alignSelf: 'center' },
  head: { marginTop: 10, fontWeight: '800', fontSize: 14, color: '#0F172A' },
  chips: { gap: 8, marginTop: 10, paddingBottom: 6 },
  chip: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 7 },
  chipOn: { borderColor: '#0D9488', backgroundColor: '#CCFBF1' },
  chipText: { fontSize: 12, color: '#334155' },
  chipTextOn: { color: '#0A7268', fontWeight: '700' },
  label: { fontSize: 12, color: '#475569', marginTop: 10, marginBottom: 6, fontWeight: '600' },
  routeCard: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 10, marginBottom: 8 },
  routeCardOn: { borderColor: '#0D9488', backgroundColor: '#F0FDFA' },
  routeTitle: { fontSize: 13, color: '#0F172A', fontWeight: '700' },
  routeMeta: { marginTop: 2, fontSize: 11, color: '#64748B' },
  empty: { fontSize: 12, color: '#64748B' },
  altitude: { fontSize: 16, fontWeight: '800', color: '#0D9488' },
  warnText: { fontSize: 11, color: '#9A3412', marginTop: 6 },
});

