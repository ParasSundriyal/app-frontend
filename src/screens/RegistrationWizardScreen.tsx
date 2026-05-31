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
import { TOKENS } from '../theme/tokens';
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
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Pilgrim registration</Text>
        <Text style={styles.headerStep}>{step} of 6</Text>
      </View>

      <View style={styles.progressWrap}>
        <View style={styles.progressRow}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <React.Fragment key={i}>
              {i < step ? <View style={styles.dotDone} /> : null}
              {i === step ? <View style={styles.dotActive} /> : null}
              {i > step ? <View style={styles.dotIdle} /> : null}
              {i < 6 ? <View style={[styles.connector, i < step ? styles.connectorDone : null]} /> : null}
            </React.Fragment>
          ))}
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>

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
          <Text style={styles.h}>Health profile</Text>
          {CONDITIONS.map((c) => (
            <TouchableOpacity key={c} onPress={() => toggleH(c)}>
              <Text style={styles.line}>{health.includes(c) ? '✓' : '○'} {c}</Text>
            </TouchableOpacity>
          ))}
          {health.some((h) => ['heart', 'bp', 'asthma', 'pregnancy'].includes(h)) ? (
            <View style={styles.insightBox}>
              <Text style={styles.insightText}>
                Helicopter or assisted Kedarnath route is recommended based on selected health profile.
              </Text>
            </View>
          ) : null}
          <Text style={[styles.label, { marginTop: TOKENS.spacing.md }]}>Fitness</Text>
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
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: TOKENS.colors.bg },
  header: {
    backgroundColor: TOKENS.colors.forest,
    paddingTop: 52,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { color: TOKENS.colors.white, fontSize: 17, fontWeight: '600' },
  headerStep: { color: 'rgba(255,255,255,0.7)', fontSize: 13 },
  progressWrap: { backgroundColor: TOKENS.colors.bg, paddingHorizontal: 20, paddingVertical: 14 },
  progressRow: { flexDirection: 'row', alignItems: 'center' },
  dotDone: { width: 8, height: 8, borderRadius: 8, backgroundColor: TOKENS.colors.teal },
  dotActive: { width: 24, height: 8, borderRadius: 6, backgroundColor: TOKENS.colors.teal },
  dotIdle: {
    width: 8,
    height: 8,
    borderRadius: 8,
    backgroundColor: TOKENS.colors.bgSecondary,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderMid,
  },
  connector: { flex: 1, height: 1, backgroundColor: TOKENS.colors.borderMid, marginHorizontal: 6 },
  connectorDone: { backgroundColor: TOKENS.colors.tealMid },
  scroll: { flex: 1 },
  content: { padding: 20, paddingBottom: TOKENS.spacing.xxl },
  card: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.lg,
    padding: TOKENS.spacing.lg,
    borderWidth: 0.5,
    borderColor: TOKENS.colors.border,
  },
  h: { fontSize: 17, fontWeight: '600', color: TOKENS.colors.text, marginBottom: 4 },
  label: { fontSize: 13, color: TOKENS.colors.textSub, marginBottom: 8, marginTop: 6 },
  input: {
    height: 52,
    borderWidth: 0.5,
    borderColor: TOKENS.colors.border,
    borderRadius: TOKENS.radius.md,
    paddingHorizontal: 16,
    marginBottom: TOKENS.spacing.md,
    backgroundColor: TOKENS.colors.card,
    color: TOKENS.colors.text,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: TOKENS.radius.full,
    borderWidth: 0.5,
    borderColor: TOKENS.colors.borderMid,
    backgroundColor: TOKENS.colors.card,
  },
  chipOn: { backgroundColor: TOKENS.colors.tealLight, borderColor: TOKENS.colors.teal, borderWidth: 1 },
  chipText: { fontSize: 13, color: TOKENS.colors.textSub },
  line: { marginBottom: TOKENS.spacing.xs, fontSize: 14, color: TOKENS.colors.text },
  insightBox: {
    backgroundColor: TOKENS.colors.amberLight,
    borderLeftWidth: 3,
    borderLeftColor: TOKENS.colors.amber,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: TOKENS.spacing.md,
  },
  insightText: { fontSize: 12, color: TOKENS.colors.amber },
  nav: {
    flexDirection: 'row',
    gap: TOKENS.spacing.md,
    marginTop: TOKENS.spacing.lg,
    backgroundColor: TOKENS.colors.card,
    borderTopWidth: 0.5,
    borderTopColor: TOKENS.colors.borderMid,
    paddingTop: 16,
  },
  primary: {
    flex: 1,
    backgroundColor: TOKENS.colors.teal,
    height: 52,
    borderRadius: TOKENS.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: TOKENS.colors.white, fontWeight: '600', fontSize: 16 },
  secondary: {
    paddingHorizontal: TOKENS.spacing.lg,
    height: 52,
    borderRadius: TOKENS.radius.md,
    borderWidth: 0.5,
    borderColor: TOKENS.colors.border,
    justifyContent: 'center',
  },
});
