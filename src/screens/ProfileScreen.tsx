import React from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BrutalCard } from '../components/BrutalCard';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { ProfileStackParamList } from '../navigation/ProfileStackNavigator';
import { NEO, brutalShadow } from '../theme/neoBrutal';
import { TOKENS } from '../theme/tokens';
import { touchOpacity } from '../theme';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'ProfileMain'>;

type MenuItem = {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  danger?: boolean;
};

export const ProfileScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const navigation = useNavigation<Nav>();
  const tabNav = navigation.getParent();
  const rootNav = tabNav?.getParent();
  const { t, locale, setLocale } = useI18n();

  const openRoot = (screen: string) => {
    rootNav?.navigate(screen as never);
  };

  const openTab = (screen: string) => {
    tabNav?.navigate(screen as never);
  };

  const handleLogout = async () => {
    await logout();
    Alert.alert('Signed out', 'You have been signed out safely.');
  };

  if (!user) {
    return (
      <View style={styles.container}>
        <BrutalCard color={NEO.lavender}>
          <Text style={styles.emptyIcon}>👤</Text>
          <Text style={styles.emptyTitle}>Not signed in</Text>
          <Text style={styles.emptySubtitle}>Please sign in to view your profile.</Text>
        </BrutalCard>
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

  const menuItems: MenuItem[] = [
    {
      key: 'bookings',
      label: 'My Bookings & Passes',
      icon: 'calendar-outline',
      onPress: () => navigation.navigate('MyBookings'),
    },
    ...(!user.registrationCompleted
      ? [
          {
            key: 'registration',
            label: t('profile.registration'),
            icon: 'document-text-outline' as const,
            onPress: () => openRoot('RegistrationWizard'),
          },
        ]
      : []),
    {
      key: 'dham-pass',
      label: 'Dham passes',
      icon: 'ticket-outline',
      onPress: () => openRoot('DhamPass'),
    },
    {
      key: 'assistant',
      label: 'Help & Support',
      icon: 'help-circle-outline',
      onPress: () => openTab('Chatbot'),
    },
    {
      key: 'logout',
      label: 'Log out',
      icon: 'log-out-outline',
      onPress: handleLogout,
      danger: true,
    },
  ];

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <SafeAreaView edges={['top']}>
          <Text style={styles.pageTitle}>PROFILE</Text>

          <BrutalCard color={NEO.bgAlt} style={styles.heroCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <Text style={styles.heroName}>{user.name}</Text>
            <Text style={styles.heroEmail}>{user.email}</Text>

            <View style={styles.quickRow}>
              {[
                { icon: 'calendar-outline' as const, label: 'Bookings', onPress: () => navigation.navigate('MyBookings') },
                { icon: 'ticket-outline' as const, label: 'Passes', onPress: () => openRoot('DhamPass') },
                { icon: 'chatbubble-ellipses-outline' as const, label: 'Support', onPress: () => openTab('Chatbot') },
              ].map((q) => (
                <TouchableOpacity
                  key={q.label}
                  style={styles.quickBtn}
                  onPress={q.onPress}
                  activeOpacity={touchOpacity}
                >
                  <Ionicons name={q.icon} size={22} color={NEO.ink} />
                  <Text style={styles.quickLabel}>{q.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </BrutalCard>
        </SafeAreaView>

        <View style={styles.body}>
          <BrutalCard style={styles.menuCard} noPadding>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={item.key}
                style={[styles.menuRow, index < menuItems.length - 1 && styles.menuRowBorder]}
                onPress={item.onPress}
                activeOpacity={touchOpacity}
              >
                <View
                  style={[
                    styles.menuIconWrap,
                    { backgroundColor: item.danger ? NEO.coral : NEO.mint },
                  ]}
                >
                  <Ionicons name={item.icon} size={20} color={NEO.ink} />
                </View>
                <Text style={[styles.menuLabel, item.danger && styles.menuLabelDanger]}>
                  {item.label}
                </Text>
                {!item.danger ? (
                  <Ionicons name="chevron-forward" size={20} color={NEO.ink} />
                ) : null}
              </TouchableOpacity>
            ))}
          </BrutalCard>

          <BrutalCard color={NEO.white}>
            <Text style={styles.cardTitle}>ACCOUNT INFO</Text>
            {infoRows.map((row, i) => (
              <View
                key={row.label}
                style={[styles.infoRow, i < infoRows.length - 1 && styles.infoRowBorder]}
              >
                <Text style={styles.infoIcon}>{row.icon}</Text>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>{row.label}</Text>
                  <Text style={styles.infoValue}>{row.value}</Text>
                </View>
              </View>
            ))}
          </BrutalCard>

          {user.registrationCompleted ? (
            <BrutalCard color={NEO.mint}>
              <Text style={styles.doneBannerText}>{t('profile.registrationDone')}</Text>
            </BrutalCard>
          ) : (
            <BrutalCard color={NEO.sky}>
              <Text style={styles.cardTitle}>{t('profile.registration')}</Text>
              <Text style={styles.hint}>{t('profile.registrationHint')}</Text>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => openRoot('RegistrationWizard')}
                activeOpacity={touchOpacity}
              >
                <Text style={styles.primaryButtonText}>{t('profile.registration')}</Text>
              </TouchableOpacity>
            </BrutalCard>
          )}

          <BrutalCard color={NEO.lavender}>
            <Text style={styles.cardTitle}>LANGUAGE / भाषा</Text>
            <View style={styles.langRow}>
              <TouchableOpacity
                style={[styles.langChip, locale === 'en' && styles.langChipOn]}
                onPress={() => setLocale('en')}
              >
                <Text style={[styles.langChipText, locale === 'en' && styles.langChipTextOn]}>
                  English
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.langChip, locale === 'hi' && styles.langChipOn]}
                onPress={() => setLocale('hi')}
              >
                <Text style={[styles.langChipText, locale === 'hi' && styles.langChipTextOn]}>
                  हिन्दी
                </Text>
              </TouchableOpacity>
            </View>
          </BrutalCard>

          <Text style={styles.footer}>🔱 May your Char Dham journey be blessed 🔱</Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: NEO.bg },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: TOKENS.spacing.xxl },
  container: {
    flex: 1,
    backgroundColor: NEO.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: TOKENS.spacing.xl,
  },
  emptyIcon: { fontSize: 48, marginBottom: TOKENS.spacing.lg, textAlign: 'center' },
  emptyTitle: {
    fontSize: TOKENS.font.xl,
    fontWeight: '900',
    color: NEO.ink,
    marginBottom: TOKENS.spacing.sm,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: TOKENS.font.sm,
    fontWeight: '600',
    color: NEO.textSub,
    textAlign: 'center',
  },

  pageTitle: {
    fontSize: TOKENS.font.sm,
    fontWeight: '900',
    letterSpacing: 1.2,
    color: NEO.ink,
    marginHorizontal: TOKENS.spacing.lg,
    marginTop: TOKENS.spacing.sm,
    marginBottom: TOKENS.spacing.md,
  },
  heroCard: { marginHorizontal: TOKENS.spacing.lg, alignItems: 'center' },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 12,
    backgroundColor: NEO.white,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    alignItems: 'center',
    justifyContent: 'center',
    ...brutalShadow(4),
    marginBottom: TOKENS.spacing.md,
  },
  avatarText: { color: NEO.ink, fontSize: 28, fontWeight: '900' },
  heroName: {
    fontSize: TOKENS.font.xl,
    fontWeight: '900',
    color: NEO.ink,
    marginBottom: 4,
  },
  heroEmail: {
    fontSize: TOKENS.font.sm,
    fontWeight: '600',
    color: NEO.textSub,
    marginBottom: TOKENS.spacing.lg,
  },
  quickRow: {
    flexDirection: 'row',
    gap: TOKENS.spacing.sm,
    width: '100%',
  },
  quickBtn: {
    flex: 1,
    backgroundColor: NEO.white,
    borderRadius: 10,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    paddingVertical: TOKENS.spacing.md,
    alignItems: 'center',
    gap: 6,
    ...brutalShadow(3),
  },
  quickLabel: { fontSize: 11, fontWeight: '800', color: NEO.ink },

  body: {
    paddingHorizontal: TOKENS.spacing.lg,
    paddingTop: TOKENS.spacing.lg,
    gap: TOKENS.spacing.md,
  },
  menuCard: { marginBottom: 0 },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: TOKENS.spacing.md,
    paddingHorizontal: TOKENS.spacing.lg,
    gap: TOKENS.spacing.md,
  },
  menuRowBorder: {
    borderBottomWidth: NEO.borderWidth,
    borderBottomColor: NEO.ink,
  },
  menuIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: NEO.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    flex: 1,
    fontSize: TOKENS.font.md,
    fontWeight: '800',
    color: NEO.ink,
  },
  menuLabelDanger: { color: NEO.coral },
  cardTitle: {
    fontSize: TOKENS.font.sm,
    fontWeight: '900',
    letterSpacing: 0.8,
    color: NEO.ink,
    marginBottom: TOKENS.spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: TOKENS.spacing.md,
    gap: TOKENS.spacing.md,
  },
  infoRowBorder: {
    borderBottomWidth: 2,
    borderBottomColor: NEO.ink,
  },
  infoIcon: { fontSize: 20, width: 28 },
  infoContent: { flex: 1 },
  infoLabel: {
    fontSize: TOKENS.font.xs,
    color: NEO.textSub,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  infoValue: { fontSize: TOKENS.font.sm, color: NEO.ink, fontWeight: '700' },
  hint: {
    fontSize: TOKENS.font.sm,
    fontWeight: '600',
    color: NEO.textSub,
    marginBottom: TOKENS.spacing.md,
  },
  primaryButton: {
    backgroundColor: NEO.ink,
    paddingVertical: TOKENS.spacing.md,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    ...brutalShadow(3),
  },
  primaryButtonText: {
    color: NEO.white,
    fontWeight: '900',
    fontSize: TOKENS.font.md,
  },
  doneBannerText: {
    fontSize: TOKENS.font.sm,
    fontWeight: '800',
    color: NEO.ink,
    textAlign: 'center',
  },
  langRow: { flexDirection: 'row', gap: TOKENS.spacing.sm },
  langChip: {
    paddingHorizontal: TOKENS.spacing.lg,
    paddingVertical: TOKENS.spacing.sm,
    borderRadius: 8,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    backgroundColor: NEO.white,
  },
  langChipOn: { backgroundColor: NEO.ink },
  langChipText: { fontSize: TOKENS.font.sm, fontWeight: '800', color: NEO.ink },
  langChipTextOn: { color: NEO.white },
  footer: {
    textAlign: 'center',
    color: NEO.textHint,
    fontSize: TOKENS.font.xs,
    fontWeight: '600',
    marginTop: TOKENS.spacing.sm,
  },
});
