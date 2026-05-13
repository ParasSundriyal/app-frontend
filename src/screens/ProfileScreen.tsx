import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { colors, radius, shadows, spacing, touchOpacity, typography } from '../theme';

export const ProfileScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const navigation = useNavigation<any>();
  const { t, locale, setLocale } = useI18n();

  const handleLogout = async () => {
    await logout();
    Alert.alert('Signed out', 'You have been signed out safely.');
  };

  if (!user) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>👤</Text>
          <Text style={styles.emptyTitle}>Not signed in</Text>
          <Text style={styles.emptySubtitle}>Please sign in to view your profile.</Text>
        </View>
      </View>
    );
  }

  const initials = user.name
    ? user.name
        .split(' ')
        .map((w: string) => w.charAt(0))
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : '?';

  const infoRows = [
    { icon: '✉️', label: 'Email', value: user.email },
    ...(user.phone ? [{ icon: '📱', label: 'Phone', value: user.phone }] : []),
    ...(user.pilgrimId
      ? [{ icon: '🔢', label: t('profile.pilgrimId'), value: user.pilgrimId }]
      : []),
    ...(user.aadhar ? [{ icon: '🪪', label: 'Aadhar', value: user.aadhar }] : []),
  ];

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {/* Hero Banner */}
      <View style={styles.heroBanner}>
        <View style={styles.avatarRing}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
        </View>
        <Text style={styles.heroName}>{user.name}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{user.role.toUpperCase()}</Text>
        </View>
      </View>

      {/* Info Card */}
      <View style={styles.card}>
        <View style={styles.cardSectionHeader}>
          <View style={styles.sectionDot} />
          <Text style={styles.cardSectionTitle}>Account information</Text>
        </View>

        {infoRows.map((row, i) => (
          <View key={row.label} style={[styles.infoRow, i < infoRows.length - 1 && styles.infoRowBorder]}>
            <Text style={styles.infoIcon}>{row.icon}</Text>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>{row.label}</Text>
              <Text style={styles.infoValue}>{row.value}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={[styles.card, styles.cardFollow]}>
        {!user.registrationCompleted ? (
          <>
            <View style={styles.cardSectionHeader}>
              <View style={styles.sectionDot} />
              <Text style={styles.cardSectionTitle}>{t('profile.registration')}</Text>
            </View>
            <Text style={styles.hint}>{t('profile.registrationHint')}</Text>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => navigation.navigate('RegistrationWizard')}
              activeOpacity={touchOpacity}
            >
              <Text style={styles.primaryButtonText}>{t('profile.registration')}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <View style={styles.doneBanner}>
            <Text style={styles.doneBannerText}>{t('profile.registrationDone')}</Text>
          </View>
        )}
        <Text style={[styles.cardSectionTitle, { marginTop: spacing.xl, marginBottom: spacing.sm }]}>Language / भाषा</Text>
        <View style={styles.langRow}>
          <TouchableOpacity
            style={[styles.langChip, locale === 'en' && styles.langChipOn]}
            onPress={() => setLocale('en')}
          >
            <Text style={styles.langChipText}>English</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.langChip, locale === 'hi' && styles.langChipOn]}
            onPress={() => setLocale('hi')}
          >
            <Text style={styles.langChipText}>हिन्दी</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Sign Out */}
      <TouchableOpacity
        style={styles.signOutButton}
        onPress={handleLogout}
        activeOpacity={touchOpacity}
      >
        <Text style={styles.signOutIcon}>🚪</Text>
        <Text style={styles.signOutText}>Sign out</Text>
      </TouchableOpacity>

      <View style={styles.aboutCard}>
        <Text style={styles.aboutTitle}>Map attribution</Text>
        <Text style={styles.aboutText}>
          Map data © OpenStreetMap contributors, ODbL license. Offline tiles provided via MBTiles format.
        </Text>
      </View>

      <Text style={styles.footer}>🔱 May your Char Dham journey be blessed 🔱</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingBottom: spacing['4xl'] },
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing['2xl'],
  },

  // Empty state
  emptyCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius['2xl'],
    padding: spacing['3xl'],
    ...shadows.md,
  },
  emptyIcon: { fontSize: 48, marginBottom: spacing.lg },
  emptyTitle: { fontSize: typography.xl, fontWeight: typography.bold, color: colors.neutral[800], marginBottom: spacing.sm },
  emptySubtitle: { fontSize: typography.base, color: colors.neutral[500], textAlign: 'center' },

  // Hero Banner
  heroBanner: {
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    paddingTop: spacing['3xl'],
    paddingBottom: spacing['4xl'],
    borderBottomLeftRadius: radius['3xl'],
    borderBottomRightRadius: radius['3xl'],
    marginBottom: -spacing['3xl'],
  },
  avatarRing: {
    width: 108,
    height: 108,
    borderRadius: radius.full,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
    ...shadows.xl,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: radius.full,
    backgroundColor: colors.saffron,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.surface,
    fontSize: typography['3xl'],
    fontWeight: typography.extrabold,
  },
  heroName: {
    fontSize: typography['2xl'],
    fontWeight: typography.extrabold,
    color: '#FFFFFF',
    marginBottom: spacing.md,
  },
  roleBadge: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  roleText: {
    fontSize: typography.xs,
    fontWeight: typography.extrabold,
    color: '#FFFFFF',
    letterSpacing: 1.5,
  },

  // Info Card
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius['2xl'],
    marginHorizontal: spacing.lg,
    paddingTop: spacing['3xl'],
    paddingHorizontal: spacing['2xl'],
    paddingBottom: spacing['2xl'],
    ...shadows.lg,
    zIndex: 1,
  },
  cardFollow: { marginTop: spacing.lg },
  cardSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  sectionDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  cardSectionTitle: {
    fontSize: typography.base,
    fontWeight: typography.bold,
    color: colors.neutral[800],
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  infoRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  infoIcon: { fontSize: 22, width: 32 },
  infoContent: { flex: 1 },
  infoLabel: {
    fontSize: typography.xs,
    color: colors.neutral[400],
    fontWeight: typography.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  infoValue: {
    fontSize: typography.base,
    color: colors.neutral[800],
    fontWeight: typography.medium,
  },
  hint: { fontSize: typography.sm, color: colors.neutral[500], marginBottom: spacing.md },
  primaryButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    alignItems: 'center',
  },
  primaryButtonText: { color: '#fff', fontWeight: typography.bold, fontSize: typography.base },
  doneBanner: {
    backgroundColor: colors.primarySubtle,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary + '44',
  },
  doneBannerText: { fontSize: typography.sm, fontWeight: typography.semibold, color: colors.primaryDark, textAlign: 'center' },
  langRow: { flexDirection: 'row', gap: spacing.sm },
  langChip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  langChipOn: { backgroundColor: colors.primarySubtle, borderColor: colors.primary },
  langChipText: { fontSize: typography.sm, fontWeight: typography.semibold, color: colors.neutral[800] },

  // Sign Out
  signOutButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing['2xl'],
    marginHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.errorMuted,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.error + '40',
  },
  signOutIcon: { fontSize: 20 },
  signOutText: {
    color: colors.error,
    fontSize: typography.base,
    fontWeight: typography.bold,
  },
  aboutCard: {
    marginTop: spacing.lg,
    marginHorizontal: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.md,
  },
  aboutTitle: { fontSize: typography.sm, fontWeight: typography.bold, color: colors.neutral[800] },
  aboutText: { marginTop: spacing.xs, fontSize: typography.xs, color: colors.neutral[600] },
  footer: {
    textAlign: 'center',
    color: colors.neutral[400],
    fontSize: typography.xs,
    marginTop: spacing['2xl'],
    paddingHorizontal: spacing.lg,
  },
});
