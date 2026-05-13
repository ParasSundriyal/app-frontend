import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

export function UserLocationDot() {
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.3, duration: 900, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 900, useNativeDriver: true }),
      ]),
    ).start();
  }, [scale]);

  return (
    <View style={styles.userDotWrap}>
      <Animated.View style={[styles.userDotOuter, { transform: [{ scale }] }]} />
      <View style={styles.userDotInner} />
    </View>
  );
}

export function DhamMarker({ name }) {
  return (
    <View style={styles.dhamWrap}>
      <View style={styles.dhamMarker}>
        <View style={styles.templePeak} />
        <View style={styles.templeBase} />
      </View>
      <Text style={styles.dhamLabel}>{String(name || '').charAt(0).toUpperCase()}</Text>
    </View>
  );
}

export function WaypointMarker({ type }) {
  if (type === 'start') return <View style={[styles.circle, { width: 16, height: 16, backgroundColor: '#16A34A' }]} />;
  if (type === 'destination') {
    return (
      <View style={[styles.circle, { width: 20, height: 20, backgroundColor: '#DC2626' }]}>
        <Text style={styles.star}>★</Text>
      </View>
    );
  }
  if (type === 'shelter') return <View style={[styles.square, { backgroundColor: '#D97706' }]} />;
  return <View style={[styles.circle, { width: 12, height: 12, backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: '#0D9488' }]} />;
}

export function ShelterMarker() {
  return (
    <View style={styles.shelterWrap}>
      <View style={styles.shelterTop} />
      <View style={styles.shelterBody} />
    </View>
  );
}

export function WarningMarker() {
  return <View style={styles.warningTriangle} />;
}

const styles = StyleSheet.create({
  userDotWrap: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  userDotOuter: { position: 'absolute', width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: 'rgba(13,148,136,0.55)' },
  userDotInner: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#0D9488' },
  dhamWrap: { alignItems: 'center' },
  dhamMarker: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#0D9488', alignItems: 'center', justifyContent: 'center' },
  templePeak: { width: 0, height: 0, borderLeftWidth: 8, borderRightWidth: 8, borderBottomWidth: 12, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#FFFFFF' },
  templeBase: { width: 14, height: 8, backgroundColor: '#FFFFFF', marginTop: 2, borderRadius: 2 },
  dhamLabel: { fontSize: 10, color: '#FFFFFF', marginTop: 2, fontWeight: '700', backgroundColor: '#0D9488', paddingHorizontal: 3, borderRadius: 4 },
  circle: { borderRadius: 99, alignItems: 'center', justifyContent: 'center' },
  square: { width: 14, height: 14, borderRadius: 2 },
  star: { color: '#FFF', fontSize: 12, marginTop: -1 },
  shelterWrap: { width: 16, height: 20, alignItems: 'center' },
  shelterTop: { width: 0, height: 0, borderLeftWidth: 8, borderRightWidth: 8, borderBottomWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#1D4ED8' },
  shelterBody: { width: 14, height: 12, backgroundColor: '#1D4ED8', borderRadius: 2 },
  warningTriangle: { width: 0, height: 0, borderLeftWidth: 9, borderRightWidth: 9, borderBottomWidth: 18, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#D97706' },
});

