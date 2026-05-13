import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { colors, radius, spacing, typography } from '../theme';
import { captureApproximateLocationForRegistration } from '../utils/registrationLocation';

const CONDITIONS = ['heart', 'bp', 'knee', 'asthma', 'diabetes', 'pregnancy', 'none'] as const;

/**
 * Multi-step pilgrim registration (OTP/Firebase can replace step 1 later).
 * Step 1 here = phone placeholder (already logged in with email/password).
 */
export const RegistrationWizardScreen: React.FC = () => {
  const navigation = useNavigation();
  const { syncProfile } = useAuth();
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other' | 'prefer_not_say'>('prefer_not_say');
  const [homeState, setHomeState] = useState('Uttarakhand');
  const [emName, setEmName] = useState('');
  const [emPhone, setEmPhone] = useState('');
  const [aadhaar, setAadhaar] = useState('');
  const [health, setHealth] = useState<string[]>([]);
  const [fitness, setFitness] = useState<'low' | 'moderate' | 'active'>('moderate');
  const [vType, setVType] = useState('');
  const [vReg, setVReg] = useState('');
  const [vPass, setVPass] = useState('');
  const [gName, setGName] = useState('');
  const [gSize, setGSize] = useState('');
  const [gPin, setGPin] = useState('');
  const [loading, setLoading] = useState(false);

  const toggleH = (c: string) => {
    setHealth((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const submit = async () => {
    if (!homeState.trim()) {
      Alert.alert('Required', 'Please enter home state (step 1).');
      setStep(1);
      return;
    }
    if (!emName.trim() || !/^[0-9]{10}$/.test(emPhone)) {
      Alert.alert('Required', 'Emergency contact needs name and a 10-digit phone (step 2).');
      setStep(2);
      return;
    }
    if (!/^[0-9]{12}$/.test(aadhaar)) {
      Alert.alert('Required', 'Enter a valid 12-digit Aadhaar (step 3).');
      setStep(3);
      return;
    }
    setLoading(true);
    try {
      const locationCapture = await captureApproximateLocationForRegistration();
      await api.registration.completeProfile({
        fullName: fullName || undefined,
        dateOfBirth: dob ? `${dob}T00:00:00.000Z` : undefined,
        gender,
        homeState: homeState.trim(),
        emergencyContact: { name: emName.trim(), phone: emPhone },
        aadhaar12: aadhaar,
        healthConditions: health,
        fitnessLevel: fitness,
        vehicle:
          vType || vReg
            ? { vehicleType: vType, registrationNumber: vReg, passengers: parseInt(vPass || '0', 10) || 0 }
            : undefined,
        groupInfo: gName ? { name: gName, size: parseInt(gSize || '1', 10), pin: gPin || undefined } : undefined,
        ...(locationCapture ? { locationCapture } : {}),
      });
      const updated = await syncProfile();
      const pid = updated?.pilgrimId;
      Alert.alert(
        'Registration complete',
        pid
          ? `Your pilgrim registration number is:\n\n${pid}\n\nIt is saved with your account.`
          : 'Your pilgrim profile is saved to your account.',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (e: any) {
      if (e?.status === 409) {
        const updated = await syncProfile();
        const pid = updated?.pilgrimId;
        Alert.alert(
          'Already registered',
          pid
            ? `Your pilgrim ID: ${pid}`
            : 'This account has already completed pilgrim registration.',
          [{ text: 'OK', onPress: () => navigation.goBack() }],
        );
        return;
      }
      Alert.alert('Error', e?.message || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Pilgrim registration</Text>
      <Text style={styles.step}>Step {step} of 6</Text>

      {step === 1 && (
        <View style={styles.card}>
          <Text style={styles.h}>Basic info</Text>
          <Text style={styles.label}>Full name</Text>
          <TextInput style={styles.input} value={fullName} onChangeText={setFullName} placeholder="As per ID" />
          <Text style={styles.label}>Date of birth (YYYY-MM-DD)</Text>
          <TextInput style={styles.input} value={dob} onChangeText={setDob} />
          <Text style={styles.label}>Gender</Text>
          <View style={styles.row}>
            {(['male', 'female', 'other', 'prefer_not_say'] as const).map((g) => (
              <TouchableOpacity key={g} style={[styles.chip, gender === g && styles.chipOn]} onPress={() => setGender(g)}>
                <Text style={styles.chipText}>{g}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.label}>Home state</Text>
          <TextInput style={styles.input} value={homeState} onChangeText={setHomeState} />
        </View>
      )}

      {step === 2 && (
        <View style={styles.card}>
          <Text style={styles.h}>Emergency contact</Text>
          <Text style={styles.label}>Name</Text>
          <TextInput style={styles.input} value={emName} onChangeText={setEmName} />
          <Text style={styles.label}>Phone (10 digits)</Text>
          <TextInput style={styles.input} keyboardType="phone-pad" value={emPhone} onChangeText={setEmPhone} />
        </View>
      )}

      {step === 3 && (
        <View style={styles.card}>
          <Text style={styles.h}>Aadhaar (stored as SHA-256 only)</Text>
          <TextInput style={styles.input} keyboardType="number-pad" maxLength={12} value={aadhaar} onChangeText={setAadhaar} placeholder="12 digits" />
        </View>
      )}

      {step === 4 && (
        <View style={styles.card}>
          <Text style={styles.h}>Health</Text>
          {CONDITIONS.map((c) => (
            <TouchableOpacity key={c} onPress={() => toggleH(c)}>
              <Text style={styles.line}>{health.includes(c) ? '✓' : '○'} {c}</Text>
            </TouchableOpacity>
          ))}
          <Text style={[styles.label, { marginTop: spacing.md }]}>Fitness</Text>
          <View style={styles.row}>
            {(['low', 'moderate', 'active'] as const).map((f) => (
              <TouchableOpacity key={f} style={[styles.chip, fitness === f && styles.chipOn]} onPress={() => setFitness(f)}>
                <Text style={styles.chipText}>{f}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {step === 5 && (
        <View style={styles.card}>
          <Text style={styles.h}>Vehicle (optional)</Text>
          <TextInput style={styles.input} placeholder="Type" value={vType} onChangeText={setVType} />
          <TextInput style={styles.input} placeholder="Registration" value={vReg} onChangeText={setVReg} />
          <TextInput style={styles.input} placeholder="Passengers" keyboardType="number-pad" value={vPass} onChangeText={setVPass} />
        </View>
      )}

      {step === 6 && (
        <View style={styles.card}>
          <Text style={styles.h}>Group (optional)</Text>
          <TextInput style={styles.input} placeholder="Group name" value={gName} onChangeText={setGName} />
          <TextInput style={styles.input} placeholder="Group size" keyboardType="number-pad" value={gSize} onChangeText={setGSize} />
          <TextInput style={styles.input} placeholder="Group PIN (min 4 chars)" secureTextEntry value={gPin} onChangeText={setGPin} />
        </View>
      )}

      <View style={styles.nav}>
        {step > 1 && (
          <TouchableOpacity style={styles.secondary} onPress={() => setStep(step - 1)}>
            <Text>Back</Text>
          </TouchableOpacity>
        )}
        {step < 6 ? (
          <TouchableOpacity style={styles.primary} onPress={() => setStep(step + 1)}>
            <Text style={styles.primaryText}>Next</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.primary} onPress={submit} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Complete</Text>}
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing['4xl'] },
  title: { fontSize: typography['2xl'], fontWeight: '700' },
  step: { color: colors.neutral[500], marginBottom: spacing.lg },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  h: { fontWeight: '700', marginBottom: spacing.md },
  label: { fontSize: typography.sm, color: colors.neutral[600], marginBottom: spacing.xs },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border },
  chipOn: { backgroundColor: colors.primarySubtle, borderColor: colors.primary },
  chipText: { fontSize: 11, color: colors.neutral[800] },
  line: { marginBottom: spacing.xs, fontSize: typography.sm },
  nav: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  primary: { flex: 1, backgroundColor: colors.primary, padding: spacing.md, borderRadius: radius.lg, alignItems: 'center' },
  primaryText: { color: '#fff', fontWeight: '600' },
  secondary: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
});
