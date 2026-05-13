import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

export function AltitudeWarning({ warning, onDismiss }) {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (warning?.level !== 'danger') return;
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.02, duration: 500, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
    ).start();
  }, [warning, pulse]);

  if (!warning) return null;
  const tone = warning.level === 'danger' ? styles.danger : styles.warning;

  return (
    <Animated.View style={[styles.wrap, tone, warning.level === 'danger' ? { transform: [{ scale: pulse }] } : null]}>
      <Text style={styles.text}>{warning.message}</Text>
      <Pressable onPress={onDismiss}>
        <Text style={styles.close}>Dismiss</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: 70,
    zIndex: 30,
    borderRadius: 10,
    padding: 10,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  warning: { backgroundColor: '#F59E0B' },
  danger: { backgroundColor: '#DC2626' },
  text: { color: '#fff', flex: 1, fontSize: 12, fontWeight: '600' },
  close: { color: '#fff', fontSize: 12, fontWeight: '700' },
});

