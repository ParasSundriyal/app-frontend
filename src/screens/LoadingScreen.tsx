import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { NEO, brutalShadow } from '../theme/neoBrutal';
import { TOKENS } from '../theme/tokens';

export const LoadingScreen: React.FC = () => {
  return (
    <View style={styles.container}>
      <View style={styles.topSection}>
        <Text style={styles.appName}>Char Dham Yatra</Text>
        <Text style={styles.tagline}>Your sacred journey,{'\n'}guided by AI</Text>
        <View style={styles.mountainBox}>
          <Text style={styles.mountain}>🏔️</Text>
        </View>
      </View>

      <View style={styles.bottomSection}>
        <ActivityIndicator size="large" color={NEO.ink} />
        <Text style={styles.loadingLabel}>Preparing your yatra…</Text>
        <View style={styles.dots}>
          <View style={[styles.dot, styles.dotActive]} />
          <View style={[styles.dot]} />
          <View style={[styles.dot]} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: NEO.bg },
  topSection: {
    height: '58%',
    backgroundColor: NEO.bgAlt,
    borderBottomWidth: NEO.borderWidth,
    borderBottomColor: NEO.ink,
    paddingHorizontal: 28,
    paddingTop: 56,
    ...brutalShadow(0),
  },
  mountainBox: {
    width: 120,
    height: 120,
    borderRadius: 16,
    backgroundColor: NEO.white,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: TOKENS.spacing.xxl,
    ...brutalShadow(5),
  },
  mountain: { fontSize: 64 },
  bottomSection: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 32,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  loadingLabel: {
    fontSize: TOKENS.font.sm,
    fontWeight: '800',
    color: NEO.ink,
  },
  dots: { flexDirection: 'row', gap: 8, marginTop: 8 },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 2,
    borderWidth: 2,
    borderColor: NEO.ink,
    backgroundColor: NEO.white,
  },
  dotActive: { backgroundColor: NEO.ink },
  appName: {
    color: NEO.ink,
    fontSize: 28,
    fontWeight: '900',
  },
  tagline: {
    marginTop: TOKENS.spacing.sm,
    fontSize: TOKENS.font.lg,
    lineHeight: 24,
    fontWeight: '700',
    color: NEO.textSub,
  },
});
