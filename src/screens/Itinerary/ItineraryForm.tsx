import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import Slider from '@react-native-community/slider';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import {
  itineraryAPI,
  GenerateItineraryPayload,
  ItineraryMode,
  VehicleType,
} from '../../services/itineraryAPI';
import { colors, radius, spacing, typography } from '../../theme';
import { DhamStatusBanner } from './DhamStatusBanner';
import type { DhamStatusMap } from './DhamStatusBanner';

type RootParam = {
  ItineraryPlanner: { prefill?: Partial<GenerateItineraryPayload> } | undefined;
  ItineraryResult: { result: Record<string, unknown>; itineraryId?: string; inputParams?: GenerateItineraryPayload };
};

const DHAMS: { key: string; label: string; alt: number }[] = [
  { key: 'yamunotri', label: 'Yamunotri', alt: 3293 },
  { key: 'gangotri', label: 'Gangotri', alt: 3048 },
  { key: 'kedarnath', label: 'Kedarnath', alt: 3583 },
  { key: 'badrinath', label: 'Badrinath', alt: 3133 },
];

const MESSAGES = [
  'Checking weather across Dhams…',
  'Loading crowd & pass data…',
  'Finding stays & parking near your stops…',
  'Building your personalised plan…',
];

function formatYmd(d: Date) {
  return d.toISOString().slice(0, 10);
}

function paceDaysHint(mode: ItineraryMode, singleKey: string, pace: string) {
  if (mode === 'all4') {
    return { relaxed: 13, moderate: 10, express: 7 }[pace] ?? 10;
  }
  if (singleKey === 'kedarnath') {
    return { relaxed: 4, moderate: 3, express: 2 }[pace] ?? 3;
  }
  return { relaxed: 3, moderate: 2, express: 2 }[pace] ?? 2;
}

export const ItineraryFormScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootParam>>();
  const route = useRoute<RouteProp<RootParam, 'ItineraryPlanner'>>();
  const { user, syncProfile } = useAuth();

  const [dhamStatus, setDhamStatus] = useState<DhamStatusMap | null>(null);
  const [mode, setMode] = useState<ItineraryMode>('all4');
  const [singleDham, setSingleDham] = useState('kedarnath');
  const [singleClosedMsg, setSingleClosedMsg] = useState<string | null>(null);

  const [step, setStep] = useState(1);
  const [groupSize, setGroupSize] = useState(4);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setUTCMonth(4);
    d.setUTCDate(15);
    const y = d.getUTCFullYear();
    if (y < 2026) d.setUTCFullYear(2026);
    return d;
  });
  const [showDate, setShowDate] = useState(false);
  const [budget, setBudget] = useState(25000);
  const [pace, setPace] = useState<'relaxed' | 'moderate' | 'express'>('moderate');
  const [accommodation, setAccommodation] = useState<'budget' | 'midrange' | 'premium'>('midrange');
  const [travelMode, setTravelMode] = useState<'road' | 'helicopter' | 'mixed'>('road');
  const [kedarnathTravel, setKedarnathTravel] = useState<'trek' | 'pony' | 'helicopter' | 'auto'>('auto');
  const [diet, setDiet] = useState<'vegetarian' | 'sattvic' | 'any'>('vegetarian');
  const [sideTrips, setSideTrips] = useState(true);
  const [vehicleType, setVehicleType] = useState<VehicleType>('car');
  const [loading, setLoading] = useState(false);
  const [msgIdx, setMsgIdx] = useState(0);

  useEffect(() => {
    void itineraryAPI
      .dhamStatus()
      .then(setDhamStatus)
      .catch(() => setDhamStatus(null));
  }, []);

  useEffect(() => {
    const p = route.params?.prefill;
    if (!p) return;
    if (p.groupSize != null) setGroupSize(Number(p.groupSize));
    if (p.budget != null) setBudget(Number(p.budget));
    if (p.pace) setPace(p.pace);
    if (p.accommodation) setAccommodation(p.accommodation);
    if (p.travelMode) setTravelMode(p.travelMode);
    if (p.kedarnathTravel) setKedarnathTravel(p.kedarnathTravel);
    if (p.diet) setDiet(p.diet);
    if (p.sideTrips != null) setSideTrips(!!p.sideTrips);
    if (p.startDate) setStartDate(new Date(`${p.startDate}T12:00:00`));
    if (p.mode) setMode(p.mode);
    if (p.selectedDhams?.length) setSingleDham(p.selectedDhams[0]);
    if (p.vehicleType) setVehicleType(p.vehicleType);
  }, [route.params?.prefill]);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setMsgIdx((i) => (i + 1) % MESSAGES.length), 2200);
    return () => clearInterval(t);
  }, [loading]);

  useEffect(() => {
    if (step === 3) void syncProfile();
  }, [step, syncProfile]);

  const planIncludesKedarnath =
    mode === 'all4' || (mode === 'single' && singleDham === 'kedarnath');

  const payload: GenerateItineraryPayload = useMemo(
    () => ({
      mode,
      selectedDhams: mode === 'single' ? [singleDham] : [...DHAMS.map((d) => d.key)],
      groupSize,
      startDate: formatYmd(startDate),
      budget,
      pace,
      accommodation,
      travelMode,
      sideTrips,
      diet,
      kedarnathTravel,
      vehicleType,
    }),
    [
      mode,
      singleDham,
      groupSize,
      startDate,
      budget,
      pace,
      accommodation,
      travelMode,
      sideTrips,
      diet,
      kedarnathTravel,
      vehicleType,
    ],
  );

  const selectDhamCard = useCallback(
    (key: string) => {
      setSingleDham(key);
      setSingleClosedMsg(null);
      const st = dhamStatus?.[key];
      if (st && !st.isOpen) {
        setSingleClosedMsg(
          `This dham is currently closed for the season. It opens on ${st.openingDate}. Adjust your start date.`,
        );
      }
    },
    [dhamStatus],
  );

  const submit = useCallback(async () => {
    if (!user?.pilgrimId) {
      Alert.alert(
        'Registration required',
        'Complete pilgrim registration before generating an itinerary.',
      );
      return;
    }
    setLoading(true);
    setMsgIdx(0);
    try {
      const data = await itineraryAPI.generate(payload);
      navigation.navigate('ItineraryResult', {
        result: data,
        itineraryId: data.itineraryId as string,
        inputParams: payload,
      });
    } catch (e: any) {
      const body = e?.body as { error?: string; message?: string; closedDhams?: unknown[] } | undefined;
      if (body?.error === 'dham_closed') {
        Alert.alert('Dates outside shrine season', body.message || 'Adjust your travel dates.');
      } else {
        Alert.alert('Could not generate', e?.message || 'Try again', [{ text: 'OK' }]);
      }
    } finally {
      setLoading(false);
    }
  }, [user?.pilgrimId, payload, navigation]);

  const paceEst = paceDaysHint(mode, singleDham, pace);

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Itinerary planner</Text>
        <DhamStatusBanner status={dhamStatus} />

        <View style={styles.card}>
          <Text style={styles.section}>Trip mode</Text>
          <View style={styles.modeRow}>
            <TouchableOpacity
              style={[styles.modeCard, mode === 'all4' && styles.modeCardOn]}
              onPress={() => setMode('all4')}
            >
              <Text style={styles.modeTitle}>All 4 Dhams</Text>
              <Text style={styles.modeSub}>Full Char Dham circuit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeCard, mode === 'single' && styles.modeCardOn]}
              onPress={() => setMode('single')}
            >
              <Text style={styles.modeTitle}>Single Dham</Text>
              <Text style={styles.modeSub}>Plan one shrine in depth</Text>
            </TouchableOpacity>
          </View>
        </View>

        {mode === 'single' ? (
          <View style={styles.card}>
            <Text style={styles.section}>Choose dham</Text>
            <View style={styles.grid2}>
              {DHAMS.map((d) => {
                const st = dhamStatus?.[d.key];
                const open = st ? st.isOpen : true;
                return (
                  <TouchableOpacity
                    key={d.key}
                    style={[styles.dhamCard, singleDham === d.key && styles.dhamCardOn]}
                    onPress={() => selectDhamCard(d.key)}
                  >
                    <Text style={styles.dhamName}>{d.label}</Text>
                    <Text style={styles.dhamAlt}>{d.alt} m</Text>
                    <View style={[styles.badge, open ? styles.badgeOpen : styles.badgeClosed]}>
                      <Text style={styles.badgeTxt}>{open ? 'Open' : 'Closed'}</Text>
                    </View>
                    {!open && st ? (
                      <Text style={styles.opens}>Opens {st.openingDate}</Text>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
            {singleClosedMsg ? <Text style={styles.warn}>{singleClosedMsg}</Text> : null}
          </View>
        ) : null}

        {step === 1 && (
          <View style={styles.card}>
            <Text style={styles.section}>Trip details</Text>
            <Text style={styles.hint}>
              Dham opening windows are validated automatically. Closed shrines return a clear error.
            </Text>
            <Text style={styles.label}>Start date</Text>
            <TouchableOpacity style={styles.dateBtn} onPress={() => setShowDate(true)}>
              <Text style={styles.dateBtnText}>{formatYmd(startDate)}</Text>
            </TouchableOpacity>
            {showDate ? (
              <DateTimePicker
                value={startDate}
                mode="date"
                display="default"
                minimumDate={new Date()}
                onChange={(_, d) => {
                  setShowDate(false);
                  if (d) setStartDate(d);
                }}
              />
            ) : null}

            <Text style={styles.label}>Pace</Text>
            <View style={styles.row}>
              {(
                [
                  ['relaxed', `Relaxed (~${paceDaysHint(mode, singleDham, 'relaxed')}d)`],
                  ['moderate', `Moderate (~${paceDaysHint(mode, singleDham, 'moderate')}d)`],
                  ['express', `Express (~${paceDaysHint(mode, singleDham, 'express')}d)`],
                ] as const
              ).map(([k, label]) => (
                <TouchableOpacity
                  key={k}
                  style={[styles.chip, pace === k && styles.chipOn]}
                  onPress={() => setPace(k)}
                >
                  <Text style={styles.chipText}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.mini}>Current selection ≈ {paceEst} days (varies with side trips).</Text>

            <Text style={styles.label}>Budget per person</Text>
            <Text style={styles.budgetVal}>₹{budget.toLocaleString('en-IN')}</Text>
            <Slider
              style={styles.slider}
              minimumValue={3000}
              maximumValue={100000}
              step={500}
              value={budget}
              onValueChange={setBudget}
              minimumTrackTintColor={colors.primary}
              maximumTrackTintColor={colors.border}
            />

            <Text style={styles.label}>Vehicle (for parking suggestions)</Text>
            <View style={styles.rowWrap}>
              {(
                [
                  ['none', 'None'],
                  ['bike', 'Bike'],
                  ['car', 'Car'],
                  ['suv', 'SUV'],
                  ['bus', 'Bus'],
                ] as const
              ).map(([k, label]) => (
                <TouchableOpacity
                  key={k}
                  style={[styles.chip, vehicleType === k && styles.chipOn]}
                  onPress={() => setVehicleType(k)}
                >
                  <Text style={styles.chipText}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Group size</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={String(groupSize)}
              onChangeText={(t) => setGroupSize(Math.max(1, parseInt(t || '1', 10) || 1))}
            />
          </View>
        )}

        {step === 2 && (
          <View style={styles.card}>
            <Text style={styles.section}>Preferences</Text>
            <Text style={styles.label}>Accommodation</Text>
            <View style={styles.row}>
              {(
                [
                  ['budget', 'Budget'],
                  ['midrange', 'Mid-range'],
                  ['premium', 'Premium'],
                ] as const
              ).map(([k, label]) => (
                <TouchableOpacity
                  key={k}
                  style={[styles.chip, accommodation === k && styles.chipOn]}
                  onPress={() => setAccommodation(k)}
                >
                  <Text style={styles.chipText}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Travel mode (circuit)</Text>
            <View style={styles.row}>
              {(
                [
                  ['road', 'Road'],
                  ['helicopter', 'Helicopter'],
                  ['mixed', 'Mixed'],
                ] as const
              ).map(([k, label]) => (
                <TouchableOpacity
                  key={k}
                  style={[styles.chip, travelMode === k && styles.chipOn]}
                  onPress={() => setTravelMode(k)}
                >
                  <Text style={styles.chipText}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {planIncludesKedarnath ? (
              <>
                <Text style={styles.label}>Kedarnath leg</Text>
                <View style={styles.rowWrap}>
                  {(
                    [
                      ['trek', 'Trek'],
                      ['pony', 'Pony/Palki'],
                      ['helicopter', 'Helicopter'],
                      ['auto', 'Let app decide'],
                    ] as const
                  ).map(([k, label]) => (
                    <TouchableOpacity
                      key={k}
                      style={[styles.chip, kedarnathTravel === k && styles.chipOn]}
                      onPress={() => setKedarnathTravel(k)}
                    >
                      <Text style={styles.chipText}>{label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            ) : null}

            <Text style={styles.label}>Diet</Text>
            <View style={styles.row}>
              {(
                [
                  ['vegetarian', 'Vegetarian'],
                  ['sattvic', 'Sattvic'],
                  ['any', 'Any'],
                ] as const
              ).map(([k, label]) => (
                <TouchableOpacity
                  key={k}
                  style={[styles.chip, diet === k && styles.chipOn]}
                  onPress={() => setDiet(k)}
                >
                  <Text style={styles.chipText}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.label}>Side trips (Mana, Hemkund, etc.)</Text>
              <Switch value={sideTrips} onValueChange={setSideTrips} />
            </View>
          </View>
        )}

        {step === 3 && (
          <View style={styles.card}>
            <Text style={styles.section}>Review & generate</Text>
            <View style={styles.summary}>
              <Text style={styles.sumLine}>
                Mode: {mode === 'all4' ? 'All 4 Dhams' : `Single · ${singleDham}`}
              </Text>
              <Text style={styles.sumLine}>
                📅 {formatYmd(startDate)} · 👥 {groupSize} · 🚙 {vehicleType}
              </Text>
              <Text style={styles.sumLine}>
                💰 ₹{budget.toLocaleString('en-IN')}/person · {pace} · {accommodation}
              </Text>
              <Text style={styles.sumLine}>
                🚐 {travelMode}
                {planIncludesKedarnath ? ` · Kedarnath: ${kedarnathTravel}` : ''} · {diet}
              </Text>
              <Text style={styles.sumLine}>🗺️ Side trips: {sideTrips ? 'Yes' : 'No'}</Text>
            </View>
            <Text style={styles.healthNote}>
              Personalised using your saved health profile (age, conditions, fitness).
            </Text>
            <View style={styles.healthBox}>
              <Text style={styles.healthLine}>Fitness: {user?.fitnessLevel || '—'}</Text>
              <Text style={styles.healthLine}>
                Conditions: {(user?.healthConditions || []).join(', ') || '—'}
              </Text>
            </View>
            <TouchableOpacity style={styles.generateBtn} onPress={submit}>
              <Text style={styles.generateBtnText}>Generate itinerary</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.navRow}>
          {step > 1 ? (
            <TouchableOpacity style={styles.navBtn} onPress={() => setStep(step - 1)}>
              <Text>Back</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.navBtn} />
          )}
          {step < 3 ? (
            <TouchableOpacity style={styles.navPrimary} onPress={() => setStep(step + 1)}>
              <Text style={styles.navPrimaryText}>Next</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.navBtn} />
          )}
        </View>
      </ScrollView>

      <Modal visible={loading} transparent animationType="fade">
        <View style={styles.modal}>
          <Text style={styles.modalIcon}>🛕</Text>
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: spacing.lg }} />
          <Text style={styles.modalMsg}>{MESSAGES[msgIdx]}</Text>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing['4xl'] },
  title: { fontSize: typography['2xl'], fontWeight: '800', marginBottom: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  section: { fontSize: typography.lg, fontWeight: '700', marginBottom: spacing.md },
  hint: { fontSize: typography.xs, color: colors.neutral[600], marginBottom: spacing.sm },
  modeRow: { flexDirection: 'row', gap: spacing.sm },
  modeCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  modeCardOn: { borderColor: colors.primary, backgroundColor: colors.primarySubtle },
  modeTitle: { fontWeight: '800', fontSize: typography.sm },
  modeSub: { fontSize: 11, color: colors.neutral[600], marginTop: 4 },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  dhamCard: {
    width: '48%',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  dhamCardOn: { borderColor: colors.primary, backgroundColor: colors.primarySubtle },
  dhamName: { fontWeight: '800', fontSize: typography.sm },
  dhamAlt: { fontSize: 11, color: colors.neutral[600], marginTop: 2 },
  badge: { alignSelf: 'flex-start', marginTop: spacing.sm, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeOpen: { backgroundColor: '#dcfce7' },
  badgeClosed: { backgroundColor: '#fee2e2' },
  badgeTxt: { fontSize: 10, fontWeight: '800' },
  opens: { fontSize: 10, color: colors.neutral[600], marginTop: 4 },
  warn: { color: colors.error, fontSize: typography.xs, marginTop: spacing.sm },
  label: { fontSize: typography.sm, color: colors.neutral[600], marginBottom: spacing.xs, marginTop: spacing.sm },
  mini: { fontSize: 10, color: colors.neutral[500], marginTop: 4 },
  dateBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  dateBtnText: { fontSize: typography.base },
  budgetVal: { fontSize: typography.lg, fontWeight: '700', marginBottom: spacing.sm },
  slider: { width: '100%', height: 44 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chipOn: { backgroundColor: colors.primarySubtle, borderColor: colors.primary },
  chipText: { fontSize: 11, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: typography.base,
  },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.lg },
  summary: { backgroundColor: colors.neutral[100], padding: spacing.md, borderRadius: radius.lg, marginBottom: spacing.md },
  sumLine: { fontSize: typography.sm, marginBottom: 4, color: colors.neutral[800] },
  healthNote: { fontSize: typography.xs, color: colors.neutral[600], marginBottom: spacing.sm },
  healthBox: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md },
  healthLine: { fontSize: typography.sm, color: colors.neutral[800] },
  generateBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary,
    padding: spacing.lg,
    borderRadius: radius.lg,
    alignItems: 'center',
  },
  generateBtnText: { color: '#fff', fontWeight: '800', fontSize: typography.base },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xl },
  navBtn: { padding: spacing.md, minWidth: 80 },
  navPrimary: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing['2xl'],
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
  },
  navPrimaryText: { color: '#fff', fontWeight: '700' },
  modal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing['2xl'],
  },
  modalIcon: { fontSize: 48 },
  modalMsg: { marginTop: spacing.lg, color: '#fff', fontSize: typography.base, textAlign: 'center' },
});
