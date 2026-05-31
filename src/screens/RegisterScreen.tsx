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

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const handleRegister = async () => {
    if (!name || !email || !phone || !password) {
      Alert.alert('Missing details', 'Please fill all required fields.');
      return;
    }

    try {
      setSubmitting(true);
      await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        role: 'user',
      });
    } catch (e: any) {
      Alert.alert('Registration failed', e?.message || 'Unexpected error');
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = (field: string) => [
    styles.input,
    focusedField === field && styles.inputFocused,
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.authPanel}>
            <View style={styles.hero}>
              <View style={styles.topChip}>
                <Text style={styles.topChipText}>Sign Up</Text>
              </View>
              <View style={styles.logoBadge}>
                <Text style={styles.logoText}>ॐ</Text>
              </View>
              <Text style={styles.appName}>Char Dham Yatra</Text>
              <Text style={styles.title}>Sign Up</Text>
              <Text style={styles.subtitle}>Create your account to plan, track, and travel with confidence.</Text>
              <View style={styles.heroDots}>
                <View style={styles.heroDot} />
                <View style={[styles.heroDot, styles.heroDotActive]} />
                <View style={styles.heroDot} />
              </View>
            </View>

            <View style={styles.card}>

              {/* Personal Info Section */}
              <View style={styles.sectionHeader}>
                <View style={styles.sectionDot} />
                <Text style={styles.sectionTitle}>Personal details</Text>
              </View>

              <Text style={styles.label}>Full name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Enter your full name"
                placeholderTextColor={colors.neutral[400]}
                style={inputStyle('name')}
                autoCapitalize="words"
                editable={!submitting}
                onFocus={() => setFocusedField('name')}
                onBlur={() => setFocusedField(null)}
              />

              <Text style={[styles.label, styles.labelSpaced]}>Phone number</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="10-digit mobile number"
                placeholderTextColor={colors.neutral[400]}
                keyboardType="phone-pad"
                style={inputStyle('phone')}
                editable={!submitting}
                onFocus={() => setFocusedField('phone')}
                onBlur={() => setFocusedField(null)}
              />

              {/* Account Section Divider */}
              <View style={styles.sectionDivider} />

              <View style={styles.sectionHeader}>
                <View style={[styles.sectionDot, styles.sectionDotAlt]} />
                <Text style={styles.sectionTitle}>Account credentials</Text>
              </View>

              <Text style={styles.label}>Email address</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={colors.neutral[400]}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={inputStyle('email')}
                editable={!submitting}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
              />

              <Text style={[styles.label, styles.labelSpaced]}>Password</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Min. 6 characters"
                placeholderTextColor={colors.neutral[400]}
                secureTextEntry
                style={inputStyle('password')}
                editable={!submitting}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
              />

              <TouchableOpacity
                style={[styles.button, submitting && styles.buttonDisabled]}
                onPress={handleRegister}
                disabled={submitting}
                activeOpacity={touchOpacity}
              >
                {submitting ? (
                  <ActivityIndicator color={colors.neutral[900]} size="small" />
                ) : (
                  <Text style={styles.buttonText}>Create Account</Text>
                )}
              </TouchableOpacity>

              <View style={styles.footer}>
                <Text style={styles.footerText}>Already have an account? </Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate('Login')}
                  disabled={submitting}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                >
                  <Text style={styles.footerLink}>Sign In</Text>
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

  // Sections
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  sectionDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: '#1B4D3E',
  },
  sectionDotAlt: { backgroundColor: '#D0AF1E' },
  sectionTitle: {
    fontSize: typography.base,
    fontWeight: typography.bold,
    color: colors.neutral[800],
  },
  sectionDivider: {
    height: 1,
    backgroundColor: '#E6E6DF',
    marginVertical: spacing['2xl'],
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
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing['2xl'],
    flexWrap: 'wrap',
  },
  footerText: { fontSize: typography.sm, color: '#696963' },
  footerLink: { fontSize: typography.sm, fontWeight: typography.bold, color: '#1B4D3E' },
});
