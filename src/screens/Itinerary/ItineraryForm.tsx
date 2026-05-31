import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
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
  BudgetTier,
  TravelMode,
  InterestTag,
  SpecialNeed,
} from '../../services/itineraryAPI';
import { DhamStatusBanner } from './DhamStatusBanner';
import type { DhamStatusMap } from './DhamStatusBanner';
import { ITINERARY_THEME as T } from './itineraryTheme';
import { saveItineraryOffline } from '../../utils/itineraryOfflineStorage';

type RootParam = {
  ItineraryPlanner: { prefill?: Partial<GenerateItineraryPayload> } | undefined;
  ItineraryResult: {
    result: Record<string, unknown>;
    itineraryId?: string;
    inputParams?: GenerateItineraryPayload;
  };
};

const DHAMS = [
  { key: 'yamunotri', label: 'Yamunotri' },
  { key: 'gangotri', label: 'Gangotri' },
  { key: 'kedarnath', label: 'Kedarnath' },
  { key: 'badrinath', label: 'Badrinath' },
];

const TRAVEL_MODES: { key: TravelMode; label: string; icon: string }[] = [
  { key: 'road', label: 'By Road', icon: '🚗' },
  { key: 'helicopter', label: 'Helicopter', icon: '🚁' },
  { key: 'trek', label: 'On Foot', icon: '🥾' },
  { key: 'mixed', label: 'Mixed', icon: '🔀' },
];

const BUDGET_TIERS: { key: BudgetTier; label: string; hint: string }[] = [
  { key: 'budget', label: 'Budget', hint: '₹500–₹1500/day' },
  { key: 'moderate', label: 'Moderate', hint: '₹1500–₹4000/day' },
  { key: 'premium', label: 'Premium', hint: '₹4000+/day' },
];

const INTERESTS: { key: InterestTag; label: string }[] = [
  { key: 'spiritual', label: 'Spiritual' },
  { key: 'trekking', label: 'Trekking' },
  { key: 'nature', label: 'Nature' },
  { key: 'photography', label: 'Photography' },
  { key: 'history', label: 'History' },
];

const SPECIAL_NEEDS: { key: SpecialNeed; label: string }[] = [
  { key: 'seniors', label: 'Senior citizens' },
  { key: 'children', label: 'Children' },
  { key: 'medical', label: 'Medical conditions' },
  { key: 'wheelchair', label: 'Wheelchair access' },
];

const LOADING_MSGS = [
  'Geocoding dhams via OpenTripMap…',
  'Fetching POIs & nearby places…',
  'Loading OpenWeather forecasts…',
  'Running crowd prediction…',
  'Calculating your budget…',
];

function formatYmd(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

type FormProps = {
  /** When nested inside hub — hide duplicate page title */
  embedded?: boolean;
  onSaved?: () => void;
};

export const ItineraryFormScreen: React.FC<FormProps> = ({ embedded, onSaved }) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootParam>>();
  const route = useRoute<RouteProp<RootParam, 'ItineraryPlanner'>>();
  const { user } = useAuth();

  const [step, setStep] = useState(1);
  const [dhamStatus, setDhamStatus] = useState<DhamStatusMap | null>(null);
  const [selectedDhams, setSelectedDhams] = useState<string[]>(DHAMS.map((d) => d.key));
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setMonth(4);
    d.setDate(15);
    if (d.getFullYear() < 2026) d.setFullYear(2026);
    return d;
  });
  const [showDate, setShowDate] = useState(false);
  const [numberOfDays, setNumberOfDays] = useState(3);
  const [travelMode, setTravelMode] = useState<TravelMode>('road');
  const [budgetTier, setBudgetTier] = useState<BudgetTier>('moderate');
  const [groupSize, setGroupSize] = useState(2);
  const [specialNeeds, setSpecialNeeds] = useState<SpecialNeed[]>([]);
  const [interests, setInterests] = useState<InterestTag[]>(['spiritual']);
  const [loading, setLoading] = useState(false);
  const [msgIdx, setMsgIdx] = useState(0);

  useEffect(() => {
    void itineraryAPI.dhamStatus().then(setDhamStatus).catch(() => setDhamStatus(null));
  }, []);

  useEffect(() => {
    const p = route.params?.prefill;
    if (!p) return;
    if (p.selectedDhams?.length) setSelectedDhams(p.selectedDhams);
    if (p.groupSize != null) setGroupSize(Number(p.groupSize));
    if (p.numberOfDays != null) setNumberOfDays(Number(p.numberOfDays));
    if (p.budgetTier) setBudgetTier(p.budgetTier);
    if (p.travelMode) setTravelMode(p.travelMode);
    if (p.specialNeeds) setSpecialNeeds(p.specialNeeds);
    if (p.interests) setInterests(p.interests);
    if (p.startDate) setStartDate(new Date(`${p.startDate}T12:00:00`));
  }, [route.params?.prefill]);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setMsgIdx((i) => (i + 1) % LOADING_MSGS.length), 2000);
    return () => clearInterval(t);
  }, [loading]);

  const toggleDham = (key: string) => {
    setSelectedDhams((prev) => {
      if (prev.includes(key)) {
        if (prev.length === 1) return prev;
        return prev.filter((k) => k !== key);
      }
      return [...prev, key];
    });
  };

  const toggleTag = <T extends string>(list: T[], key: T, setter: (v: T[]) => void) => {
    setter(list.includes(key) ? list.filter((x) => x !== key) : [...list, key]);
  };

  const suggestedMinDays = useMemo(() => {
    let dhamDays = 0;
    for (const key of selectedDhams) {
      if (key === 'kedarnath') {
        dhamDays +=
          travelMode === 'helicopter' ? 2 : travelMode === 'road' ? 2 : 3;
      } else if (key === 'yamunotri') dhamDays += 2;
      else dhamDays += 1;
    }
    const padding = selectedDhams.length === 1 ? 0 : 2;
    return dhamDays + padding;
  }, [selectedDhams, travelMode]);

  const payload: GenerateItineraryPayload = useMemo(
    () => ({
      selectedDhams,
      startDate: formatYmd(startDate),
      numberOfDays: Math.round(numberOfDays),
      travelMode,
      budgetTier,
      groupSize,
      specialNeeds,
      interests: interests.length ? interests : ['spiritual'],
      vehicleType: 'car',
      diet: 'vegetarian',
    }),
    [
      selectedDhams,
      startDate,
      numberOfDays,
      travelMode,
      budgetTier,
      groupSize,
      specialNeeds,
      interests,
    ],
  );

  const submit = useCallback(async () => {
    if (!user?.pilgrimId) {
      Alert.alert(
        'Registration required',
        'Complete pilgrim registration before generating an itinerary.',
      );
      return;
    }
    if (!selectedDhams.length) {
      Alert.alert('Select dhams', 'Choose at least one dham to visit.');
      return;
    }
    setLoading(true);
    setMsgIdx(0);
    try {
      const data = await itineraryAPI.generate(payload);
      await saveItineraryOffline({
        savedAt: new Date().toISOString(),
        result: data as Record<string, unknown>,
        inputParams: payload,
        itineraryId: data.itineraryId as string | undefined,
      });
      onSaved?.();
      navigation.navigate('ItineraryResult', {
        result: data,
        itineraryId: data.itineraryId as string,
        inputParams: payload,
      });
    } catch (e: unknown) {
      const err = e as { message?: string };
      Alert.alert('Could not generate', err?.message || 'Try again');
    } finally {
      setLoading(false);
    }
  }, [user?.pilgrimId, payload, navigation, selectedDhams.length, onSaved]);

  const stepDots = (
    <View style={styles.steps}>
      {[1, 2, 3].map((s) => (
        <View key={s} style={[styles.stepDot, step >= s && styles.stepDotOn]} />
      ))}
    </View>
  );

  const body = (
    <>
        {!embedded ? (
          <>
            <Text style={styles.title}>Char Dham Planner</Text>
            <Text style={styles.subtitle}>AI-powered itinerary · weather · crowd · POIs</Text>
          </>
        ) : null}
        {stepDots}
        <DhamStatusBanner status={dhamStatus} />

        {step === 1 && (
          <View style={styles.card}>
            <Text style={styles.section}>Which Dhaam(s)?</Text>
            <View style={styles.dhamGrid}>
              {DHAMS.map((d) => {
                const on = selectedDhams.includes(d.key);
                const st = dhamStatus?.[d.key];
                return (
                  <TouchableOpacity
                    key={d.key}
                    style={[styles.dhamChip, on && styles.dhamChipOn]}
                    onPress={() => toggleDham(d.key)}
                  >
                    <Text style={[styles.dhamChipText, on && styles.dhamChipTextOn]}>
                      {d.label}
                    </Text>
                    {st && !st.isOpen ? (
                      <Text style={styles.closedHint}>Closed</Text>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity
              style={styles.linkBtn}
              onPress={() => setSelectedDhams(DHAMS.map((d) => d.key))}
            >
              <Text style={styles.linkText}>Select all 4</Text>
            </TouchableOpacity>

            <Text style={styles.label}>Travel start date</Text>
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

            <Text style={styles.label}>Number of days: {Math.round(numberOfDays)}</Text>
            <Slider
              style={styles.slider}
              minimumValue={2}
              maximumValue={21}
              step={1}
              value={numberOfDays}
              onValueChange={setNumberOfDays}
              minimumTrackTintColor={T.saffron}
              maximumTrackTintColor={T.border}
              thumbTintColor={T.green}
            />
            <Text style={styles.hint}>
              2–21 days · recommended at least {suggestedMinDays} for your selection
              {numberOfDays < suggestedMinDays ? ' (trip may feel rushed)' : ''}
            </Text>

            <Text style={styles.label}>Group size</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={String(groupSize)}
              onChangeText={(t) =>
                setGroupSize(Math.min(50, Math.max(1, parseInt(t || '1', 10) || 1)))
              }
            />
          </View>
        )}

        {step === 2 && (
          <View style={styles.card}>
            <Text style={styles.section}>Travel & budget</Text>
            <Text style={styles.label}>Mode of travel</Text>
            <View style={styles.modeGrid}>
              {TRAVEL_MODES.map((m) => (
                <TouchableOpacity
                  key={m.key}
                  style={[styles.modeBtn, travelMode === m.key && styles.modeBtnOn]}
                  onPress={() => setTravelMode(m.key)}
                >
                  <Text style={styles.modeIcon}>{m.icon}</Text>
                  <Text
                    style={[styles.modeLabel, travelMode === m.key && styles.modeLabelOn]}
                  >
                    {m.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Budget range</Text>
            {BUDGET_TIERS.map((b) => (
              <TouchableOpacity
                key={b.key}
                style={[styles.tierRow, budgetTier === b.key && styles.tierRowOn]}
                onPress={() => setBudgetTier(b.key)}
              >
                <Text style={[styles.tierLabel, budgetTier === b.key && styles.tierLabelOn]}>
                  {b.label}
                </Text>
                <Text style={styles.tierHint}>{b.hint}</Text>
              </TouchableOpacity>
            ))}

            <Text style={styles.label}>Special needs</Text>
            <View style={styles.tagWrap}>
              {SPECIAL_NEEDS.map((s) => (
                <TouchableOpacity
                  key={s.key}
                  style={[styles.tag, specialNeeds.includes(s.key) && styles.tagOn]}
                  onPress={() => toggleTag(specialNeeds, s.key, setSpecialNeeds)}
                >
                  <Text
                    style={[
                      styles.tagText,
                      specialNeeds.includes(s.key) && styles.tagTextOn,
                    ]}
                  >
                    {s.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {step === 3 && (
          <View style={styles.card}>
            <Text style={styles.section}>Interests & review</Text>
            <Text style={styles.label}>What interests you?</Text>
            <View style={styles.tagWrap}>
              {INTERESTS.map((i) => (
                <TouchableOpacity
                  key={i.key}
                  style={[styles.tag, interests.includes(i.key) && styles.tagOn]}
                  onPress={() => toggleTag(interests, i.key, setInterests)}
                >
                  <Text
                    style={[styles.tagText, interests.includes(i.key) && styles.tagTextOn]}
                  >
                    {i.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.review}>
              <Text style={styles.reviewLine}>
                🛕 {selectedDhams.map((k) => DHAMS.find((d) => d.key === k)?.label).join(', ')}
              </Text>
              <Text style={styles.reviewLine}>
                📅 {formatYmd(startDate)} · {Math.round(numberOfDays)} days · 👥 {groupSize}
              </Text>
              <Text style={styles.reviewLine}>
                🚐 {travelMode} · 💰 {budgetTier}
              </Text>
            </View>

            <TouchableOpacity style={styles.generateBtn} onPress={submit}>
              <Text style={styles.generateBtnText}>Build my itinerary</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.navRow}>
          {step > 1 ? (
            <TouchableOpacity onPress={() => setStep(step - 1)}>
              <Text style={styles.navBack}>← Back</Text>
            </TouchableOpacity>
          ) : (
            <View />
          )}
          {step < 3 ? (
            <TouchableOpacity style={styles.navNext} onPress={() => setStep(step + 1)}>
              <Text style={styles.navNextText}>Continue →</Text>
            </TouchableOpacity>
          ) : (
            <View />
          )}
        </View>
    </>
  );

  return (
    <View style={[styles.root, embedded && styles.rootEmbedded]}>
      {embedded ? (
        <View style={[styles.content, styles.contentEmbedded]}>{body}</View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>{body}</ScrollView>
      )}

      <Modal visible={loading} transparent animationType="fade">
        <View style={styles.modal}>
          <Text style={styles.modalOm}>🛕</Text>
          <ActivityIndicator size="large" color={T.saffron} />
          <Text style={styles.modalTitle}>Building your yatra plan</Text>
          <Text style={styles.modalMsg}>{LOADING_MSGS[msgIdx]}</Text>
          <View style={styles.skeletonRow}>
            <View style={styles.skel} />
            <View style={[styles.skel, { width: '70%' }]} />
            <View style={[styles.skel, { width: '85%' }]} />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: T.greenLight },
  rootEmbedded: { flex: 0, backgroundColor: 'transparent' },
  content: { padding: 16, paddingBottom: 40 },
  contentEmbedded: { paddingTop: 0, paddingHorizontal: 0 },
  title: { fontSize: 26, fontWeight: '800', color: T.greenDark },
  subtitle: { fontSize: 14, color: T.textMuted, marginBottom: 12 },
  steps: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  stepDot: { flex: 1, height: 4, borderRadius: 2, backgroundColor: T.border },
  stepDotOn: { backgroundColor: T.saffron },
  card: {
    backgroundColor: T.white,
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: T.border,
  },
  section: { fontSize: 18, fontWeight: '700', color: T.green, marginBottom: 12 },
  label: { fontSize: 14, fontWeight: '600', color: T.text, marginTop: 14, marginBottom: 8 },
  hint: { fontSize: 12, color: T.textMuted },
  dhamGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dhamChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: T.border,
    backgroundColor: T.white,
  },
  dhamChipOn: { borderColor: T.saffron, backgroundColor: T.saffronLight },
  dhamChipText: { fontWeight: '600', color: T.text },
  dhamChipTextOn: { color: T.saffronDark },
  closedHint: { fontSize: 10, color: T.danger, marginTop: 2 },
  linkBtn: { marginTop: 8 },
  linkText: { color: T.green, fontWeight: '600', fontSize: 13 },
  dateBtn: {
    borderWidth: 1,
    borderColor: T.border,
    borderRadius: 12,
    padding: 14,
    backgroundColor: T.greenLight,
  },
  dateBtnText: { fontSize: 16, fontWeight: '600', color: T.text },
  slider: { width: '100%', height: 40 },
  input: {
    borderWidth: 1,
    borderColor: T.border,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    backgroundColor: T.white,
  },
  modeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modeBtn: {
    width: '47%',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: T.border,
    alignItems: 'center',
  },
  modeBtnOn: { borderColor: T.green, backgroundColor: T.greenLight },
  modeIcon: { fontSize: 22 },
  modeLabel: { fontSize: 13, fontWeight: '600', color: T.textMuted, marginTop: 4 },
  modeLabelOn: { color: T.green },
  tierRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: T.border,
    marginBottom: 8,
  },
  tierRowOn: { borderColor: T.saffron, backgroundColor: T.saffronLight },
  tierLabel: { fontWeight: '700', color: T.text },
  tierLabelOn: { color: T.saffronDark },
  tierHint: { fontSize: 12, color: T.textMuted },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: T.border,
  },
  tagOn: { backgroundColor: T.green, borderColor: T.green },
  tagText: { fontSize: 13, fontWeight: '600', color: T.textMuted },
  tagTextOn: { color: T.white },
  review: {
    marginTop: 16,
    padding: 14,
    backgroundColor: T.greenLight,
    borderRadius: 12,
  },
  reviewLine: { fontSize: 14, marginBottom: 6, color: T.text },
  generateBtn: {
    marginTop: 20,
    backgroundColor: T.saffron,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  generateBtnText: { color: T.white, fontWeight: '800', fontSize: 16 },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  navBack: { fontSize: 16, color: T.green, fontWeight: '600' },
  navNext: {
    backgroundColor: T.green,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  navNextText: { color: T.white, fontWeight: '700' },
  modal: {
    flex: 1,
    backgroundColor: 'rgba(8,61,40,0.94)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalOm: { fontSize: 48, marginBottom: 12 },
  modalTitle: { color: T.white, fontSize: 20, fontWeight: '700', marginTop: 16 },
  modalMsg: { color: T.saffronLight, marginTop: 10, textAlign: 'center', fontSize: 15 },
  skeletonRow: { width: '100%', marginTop: 28, gap: 10 },
  skel: {
    height: 12,
    width: '55%',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 6,
  },
});
