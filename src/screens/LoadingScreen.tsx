import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, radius, shadows, spacing, typography } from '../theme';

export const LoadingScreen: React.FC = () => {
  return (
    <View style={styles.container}>
      {/* Top dark teal banner */}
      <View style={styles.topBand} />

      <View style={styles.content}>
        {/* Logo ring with saffron circle */}
        <View style={styles.logoRing}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoText}>ॐ</Text>
          </View>
        </View>

        <Text style={styles.appName}>CHAR DHAM YATRA</Text>
        <Text style={styles.tagline}>Your sacred journey companion ⛰️</Text>

        <View style={styles.spinnerWrap}>
          <ActivityIndicator size="large" color={colors.saffron} style={styles.spinner} />
          <Text style={styles.loadingLabel}>Loading…</Text>
        </View>
      </View>

      {/* Bottom decorative strip */}
      <View style={styles.bottomStrip}>
        <Text style={styles.bottomText}>🔱  Yamunotri · Gangotri · Kedarnath · Badrinath  🔱</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primaryDark,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topBand: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '55%',
    backgroundColor: colors.primaryDark,
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: spacing['3xl'],
    zIndex: 1,
  },
  logoRing: {
    width: 120,
    height: 120,
    borderRadius: radius.full,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing['2xl'],
    backgroundColor: 'rgba(255,255,255,0.08)',
    ...shadows.xl,
  },
  logoCircle: {
    width: 96,
    height: 96,
    borderRadius: radius.full,
    backgroundColor: colors.saffron,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 46,
    color: '#fff',
    fontWeight: typography.extrabold,
  },
  appName: {
    fontSize: typography.sm,
    fontWeight: typography.extrabold,
    color: '#FFFFFF',
    letterSpacing: 3,
    marginBottom: spacing.sm,
  },
  tagline: {
    fontSize: typography.base,
    color: 'rgba(255,255,255,0.75)',
    marginBottom: spacing['3xl'],
    textAlign: 'center',
  },
  spinnerWrap: {
    alignItems: 'center',
    gap: spacing.md,
  },
  spinner: {
    marginTop: spacing.sm,
  },
  loadingLabel: {
    fontSize: typography.xs,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: typography.medium,
    letterSpacing: 1,
  },
  bottomStrip: {
    position: 'absolute',
    bottom: spacing['3xl'],
    paddingHorizontal: spacing.xl,
  },
  bottomText: {
    fontSize: typography.xs,
    color: 'rgba(255,255,255,0.4)',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
});
