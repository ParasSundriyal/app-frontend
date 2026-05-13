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
          {/* Hero */}
          <View style={styles.hero}>
            <View style={styles.logoRing}>
              <View style={styles.logoCircle}>
                <Text style={styles.logoText}>ॐ</Text>
              </View>
            </View>
            <Text style={styles.appName}>Char Dham Yatra</Text>
            <Text style={styles.title}>Create account</Text>
            <Text style={styles.subtitle}>
              Join pilgrims from across India on the sacred journey 🏔️
            </Text>
          </View>

          {/* Form Card */}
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
                <ActivityIndicator color={colors.surface} size="small" />
              ) : (
                <Text style={styles.buttonText}>Create account →</Text>
              )}
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Login')}
                disabled={submitting}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Text style={styles.footerLink}>Sign in</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.primaryDark },
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing['4xl'],
  },

  // Hero
  hero: {
    alignItems: 'center',
    paddingTop: spacing['2xl'],
    paddingBottom: spacing['4xl'],
    backgroundColor: colors.primaryDark,
    borderBottomLeftRadius: radius['3xl'],
    borderBottomRightRadius: radius['3xl'],
    marginBottom: -spacing['2xl'],
  },
  logoRing: {
    width: 92,
    height: 92,
    borderRadius: radius.full,
    borderWidth: 2.5,
    borderColor: 'rgba(255,255,255,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
    ...shadows.lg,
  },
  logoCircle: {
    width: 76,
    height: 76,
    borderRadius: radius.full,
    backgroundColor: colors.saffron,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: { fontSize: 34, color: '#fff', fontWeight: typography.extrabold },
  appName: {
    fontSize: typography.sm,
    color: 'rgba(255,255,255,0.65)',
    fontWeight: typography.medium,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: typography['2xl'],
    fontWeight: typography.extrabold,
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.sm,
    color: 'rgba(255,255,255,0.75)',
    textAlign: 'center',
    paddingHorizontal: spacing['2xl'],
  },

  // Card
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius['3xl'],
    padding: spacing['2xl'],
    marginHorizontal: spacing.lg,
    paddingTop: spacing['3xl'],
    ...shadows.xl,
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
    backgroundColor: colors.primary,
  },
  sectionDotAlt: { backgroundColor: colors.saffron },
  sectionTitle: {
    fontSize: typography.base,
    fontWeight: typography.bold,
    color: colors.neutral[800],
  },
  sectionDivider: {
    height: 1,
    backgroundColor: colors.border,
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
    height: 52,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    fontSize: typography.base,
    color: colors.neutral[900],
    backgroundColor: colors.neutral[50],
  },
  inputFocused: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySubtle,
  },
  button: {
    width: '100%',
    height: 54,
    backgroundColor: colors.saffron,
    borderRadius: radius.xl,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing['2xl'],
    ...shadows.md,
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: {
    color: colors.surface,
    fontSize: typography.base,
    fontWeight: typography.bold,
    letterSpacing: 0.5,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing['2xl'],
    flexWrap: 'wrap',
  },
  footerText: { fontSize: typography.base, color: colors.neutral[500] },
  footerLink: { fontSize: typography.base, fontWeight: typography.bold, color: colors.primary },
});
