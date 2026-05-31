import React, { useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { colors, radius, shadows, spacing, touchOpacity, typography } from '../theme';

type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Missing details', 'Please enter email and password.');
      return;
    }

    try {
      setSubmitting(true);
      await login(email.trim(), password);
    } catch (e: any) {
      Alert.alert('Login failed', e?.message || 'Unexpected error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.authPanel}>
            <View style={styles.hero}>
              <View style={styles.topChip}>
                <Text style={styles.topChipText}>Sign In</Text>
              </View>
              <View style={styles.logoBadge}>
                <Text style={styles.logoText}>ॐ</Text>
              </View>
              <Text style={styles.appName}>Char Dham Yatra</Text>
              <Text style={styles.title}>Sign In</Text>
              <Text style={styles.subtitle}>Continue your journey with live updates and planning tools.</Text>
              <View style={styles.heroDots}>
                <View style={[styles.heroDot, styles.heroDotActive]} />
                <View style={styles.heroDot} />
                <View style={styles.heroDot} />
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionLabel}>Welcome back</Text>

              <Text style={styles.label}>Email address</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={colors.neutral[400]}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={[styles.input, focusedField === 'email' && styles.inputFocused]}
                editable={!submitting}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
              />

              <Text style={[styles.label, styles.labelSpaced]}>Password</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={colors.neutral[400]}
                secureTextEntry
                style={[styles.input, focusedField === 'password' && styles.inputFocused]}
                editable={!submitting}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
              />

              <TouchableOpacity
                style={[styles.button, submitting && styles.buttonDisabled]}
                onPress={handleLogin}
                disabled={submitting}
                activeOpacity={touchOpacity}
              >
                {submitting ? (
                  <ActivityIndicator color={colors.neutral[900]} size="small" />
                ) : (
                  <Text style={styles.buttonText}>Sign In</Text>
                )}
              </TouchableOpacity>

              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>OR</Text>
                <View style={styles.dividerLine} />
              </View>

              <View style={styles.footer}>
                <Text style={styles.footerText}>New here? </Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate('Register')}
                  disabled={submitting}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                >
                  <Text style={styles.footerLink}>Create New Account</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F5F2' },
  container: { flex: 1, backgroundColor: '#F4F5F2' },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing['2xl'],
  },
  authPanel: {
    borderRadius: radius['3xl'],
    backgroundColor: '#F4D33D',
    padding: spacing.md,
  },
  hero: {
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  topChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.55)',
    marginBottom: spacing.md,
  },
  topChipText: {
    fontSize: typography.xs,
    color: '#2A2A25',
    fontWeight: typography.bold,
    letterSpacing: 0.4,
  },
  logoBadge: {
    width: 70,
    height: 70,
    borderRadius: radius.full,
    backgroundColor: '#1B4D3E',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  logoText: { fontSize: 32, color: '#FFFFFF', fontWeight: typography.extrabold },
  appName: {
    fontSize: typography.sm,
    color: '#2C2C28',
    fontWeight: typography.semibold,
    marginBottom: spacing.xs,
  },
  title: {
    fontSize: typography['2xl'],
    fontWeight: typography.extrabold,
    color: '#1A1A18',
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.sm,
    color: '#474741',
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
  },
  heroDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: radius.full,
    backgroundColor: 'rgba(27,77,62,0.3)',
  },
  heroDotActive: {
    width: 14,
    backgroundColor: '#1B4D3E',
  },
  card: {
    backgroundColor: '#FDFDFB',
    borderRadius: radius.xl,
    padding: spacing['2xl'],
    borderWidth: 1,
    borderColor: '#E6E6DF',
    ...shadows.md,
  },
  sectionLabel: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: '#1A1A18',
    marginBottom: spacing.xl,
    textAlign: 'center',
  },
  label: {
    fontSize: typography.sm,
    fontWeight: typography.semibold,
    color: colors.neutral[700],
    marginBottom: spacing.sm,
  },
  labelSpaced: { marginTop: spacing.lg },
  input: {
    width: '100%',
    height: 50,
    borderWidth: 1,
    borderColor: '#E5E4DD',
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    fontSize: typography.base,
    color: colors.neutral[900],
    backgroundColor: '#FFFFFF',
  },
  inputFocused: {
    borderColor: '#D0AF1E',
    backgroundColor: '#FFFDF5',
  },
  button: {
    width: '100%',
    height: 50,
    backgroundColor: '#F4D33D',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#D9B826',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: {
    color: '#1D1D19',
    fontSize: typography.base,
    fontWeight: typography.bold,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing['2xl'],
    gap: spacing.md,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#E6E6DF' },
  dividerText: { fontSize: typography.xs, color: colors.neutral[400], fontWeight: typography.semibold },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  footerText: { fontSize: typography.sm, color: '#696963' },
  footerLink: { fontSize: typography.sm, fontWeight: typography.bold, color: '#1B4D3E' },
});
