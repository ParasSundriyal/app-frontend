import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker } from 'react-native-maps';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { BrutalCard } from '../components/BrutalCard';
import { ParkingPassTimer } from '../components/ParkingPassTimer';
import { NEO, brutalShadow } from '../theme/neoBrutal';
import { TOKENS } from '../theme/tokens';
import { touchOpacity } from '../theme';
import {
  ActiveParkingPass,
  clearActiveParkingPass,
  loadActiveParkingPass,
  passFromBookingResponse,
  saveActiveParkingPass,
  syncActiveParkingPassFromServer,
} from '../utils/parkingPassStorage';
import {
  buildParkingWindow,
  combineLocalDateAndTime,
  formatLocalDateKey,
  formatLocalDateTime,
  formatLocalTime,
  normalizeEndAfterStart,
  startOfLocalDay,
} from '../utils/parkingDateTime';

const DEFAULT_REGION = {
  latitude: 30.85,
  longitude: 79,
  latitudeDelta: 0.5,
  longitudeDelta: 1,
};

type Step = 'browse' | 'details' | 'pick' | 'book' | 'active';

interface ParkingArea {
  _id: string;
  name: string;
  location: string;
  coordinates?: { lat: number; lng: number };
  totalSlots: number;
  availableSlots: number;
}

interface ParkingSlot {
  id: string;
  slotNumber: string;
  status: string;
  size: string;
  pricePerDay: number;
  location: string;
}

export const ParkingScreen: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState<Step>('browse');
  const [areas, setAreas] = useState<ParkingArea[]>([]);
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [selectedArea, setSelectedArea] = useState<ParkingArea | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<ParkingSlot | null>(null);
  const [floorTab, setFloorTab] = useState(0);

  const [loadingAreas, setLoadingAreas] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [bookDate, setBookDate] = useState(() => startOfLocalDay(new Date()));
  const [startTime, setStartTime] = useState(() => new Date());
  const [endTime, setEndTime] = useState(() => {
    const entry = combineLocalDateAndTime(new Date(), new Date());
    return new Date(entry.getTime() + 4 * 60 * 60 * 1000);
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [durationHours, setDurationHours] = useState(4);
  const [vehicleNumber, setVehicleNumber] = useState('');

  const [activePass, setActivePass] = useState<ActiveParkingPass | null>(null);
  const [syncingPass, setSyncingPass] = useState(false);

  const loadAreas = useCallback(async () => {
    setLoadingAreas(true);
    try {
      const res = await api.parking.getAreas();
      setAreas(res.areas ?? []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load parking areas');
    } finally {
      setLoadingAreas(false);
    }
  }, []);

  const refreshActivePass = useCallback(async () => {
    if (!isAuthenticated) {
      const saved = await loadActiveParkingPass();
      if (saved) setActivePass(saved);
      return;
    }
    setSyncingPass(true);
    try {
      const pass = await syncActiveParkingPassFromServer();
      setActivePass(pass);
    } finally {
      setSyncingPass(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void loadAreas();
    void refreshActivePass();
  }, [loadAreas, refreshActivePass]);

  useEffect(() => {
    if (!isAuthenticated || !activePass) return;
    const pollMs = activePass.activatedAt ? 15000 : 5000;
    const id = setInterval(() => void refreshActivePass(), pollMs);
    return () => clearInterval(id);
  }, [isAuthenticated, activePass?.bookingId, activePass?.activatedAt, refreshActivePass]);

  const loadSlots = async (area: ParkingArea) => {
    setSelectedArea(area);
    setLoadingSlots(true);
    setSlots([]);
    setError(null);
    try {
      const res = await api.parking.getSlots(area._id, {});
      setSlots(res.slots ?? []);
      setStep('pick');
    } catch (e: any) {
      setError(e?.message || 'Failed to load slots');
    } finally {
      setLoadingSlots(false);
    }
  };

  const floorSlots = useMemo(() => {
    if (!slots.length) return [[], []];
    const mid = Math.ceil(slots.length / 2);
    return [slots.slice(0, mid), slots.slice(mid)];
  }, [slots]);

  const displayedSlots = floorSlots[floorTab] ?? [];

  const priceEstimate = useMemo(() => {
    if (!selectedSlot) return 0;
    const days = Math.max(1, Math.ceil(durationHours / 24));
    return selectedSlot.pricePerDay * days;
  }, [selectedSlot, durationHours]);

  const bookingWindow = useMemo(
    () => buildParkingWindow(bookDate, startTime, durationHours),
    [bookDate, startTime, durationHours],
  );

  const submitBooking = async () => {
    if (!selectedArea || !selectedSlot) return;
    if (!isAuthenticated) {
      setError('Please sign in to book parking.');
      return;
    }
    if (!vehicleNumber.trim()) {
      setError('Vehicle number is required.');
      return;
    }
    const { entry, exit } = bookingWindow;
    if (exit.getTime() <= entry.getTime()) {
      setError('End time must be after start time.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.parking.bookSlot({
        areaId: selectedArea._id,
        slotId: selectedSlot.id,
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        entryTime: entry.toISOString(),
        exitTime: exit.toISOString(),
      });
      if (res.success && res.booking) {
        const pass = passFromBookingResponse(
          res.booking,
          selectedArea.name,
          selectedArea.location,
        );
        pass.amount = res.booking.amount ?? priceEstimate;
        await saveActiveParkingPass(pass);
        setActivePass(pass);
        setStep('browse');
        showToast('Parking booked! Show your QR at entry for admin scan.');
        await loadAreas();
      } else {
        setError(res.message || 'Booking failed');
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to book parking slot.');
    } finally {
      setSubmitting(false);
    }
  };

  const onPassExpired = async () => {
    await clearActiveParkingPass();
    showToast('Parking pass expired.');
    setActivePass(null);
    setStep('browse');
  };

  const goBack = () => {
    if (step === 'details') setStep('browse');
    else if (step === 'pick') setStep('details');
    else if (step === 'book') setStep('pick');
    else if (step === 'active') setStep('browse');
  };

  const renderPassCard = (compact = false) => {
    if (!activePass) return null;
    return (
      <BrutalCard style={compact ? styles.pinnedPass : styles.passGlass} color={NEO.mint}>
        <View style={styles.passHeaderRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.passTitle}>{activePass.areaName}</Text>
            <Text style={styles.passMeta}>
              Slot {activePass.slotNumber} · {activePass.vehicleNumber}
            </Text>
            {!compact ? (
              <Text style={styles.passMeta}>
                {activePass.activatedAt
                  ? `Valid until ${formatLocalDateTime(new Date(activePass.exitTime))}`
                  : `Reserved ${formatLocalDateTime(new Date(activePass.entryTime))} → ${formatLocalDateTime(new Date(activePass.exitTime))}`}
              </Text>
            ) : null}
          </View>
          {syncingPass ? <ActivityIndicator size="small" color={NEO.ink} /> : null}
        </View>

        <ParkingPassTimer
          exitTimeIso={activePass.exitTime}
          entryTimeIso={activePass.entryTime}
          activatedAtIso={activePass.activatedAt}
          onExpired={onPassExpired}
        />

        {activePass.qrCode ? (
          <Image
            source={{ uri: activePass.qrCode }}
            style={compact ? styles.qrCompact : styles.qr}
            resizeMode="contain"
          />
        ) : null}

        {activePass.activatedAt ? (
          <View style={styles.activeBadge}>
            <Text style={styles.activeBadgeText}>✓ Entry scanned — timer running</Text>
          </View>
        ) : (
          <View style={styles.waitingBadge}>
            <Ionicons name="shield-checkmark-outline" size={18} color={NEO.ink} />
            <Text style={styles.waitingBadgeText}>Waiting for admin scan at entry</Text>
          </View>
        )}

        {compact ? (
          <TouchableOpacity style={styles.viewPassBtn} onPress={() => setStep('active')}>
            <Text style={styles.viewPassBtnText}>View full pass</Text>
            <Ionicons name="chevron-forward" size={18} color={NEO.ink} />
          </TouchableOpacity>
        ) : null}
      </BrutalCard>
    );
  };

  const headerTitle = {
    browse: 'Parking',
    details: 'Parking Details',
    pick: 'Pick Parking Spot',
    book: 'Book Parking',
    active: 'Active Pass',
  }[step];

  const areasWithCoords = areas.filter((a) => a.coordinates?.lat != null && a.coordinates?.lng != null);

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.topBar}>
        {step !== 'browse' ? (
          <TouchableOpacity style={styles.iconBtn} onPress={goBack}>
            <Ionicons name="arrow-back" size={22} color={NEO.ink} />
          </TouchableOpacity>
        ) : (
          <View style={styles.iconBtnPlaceholder} />
        )}
        <Text style={styles.topTitle}>{headerTitle}</Text>
        <View style={styles.iconBtnPlaceholder} />
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={() => setError(null)}>
              <Text style={styles.errorDismiss}>Dismiss</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {step === 'browse' && (
          <>
            {activePass ? (
              <View style={styles.pinnedWrap}>
                <Text style={styles.pinnedLabel}>Your active parking pass</Text>
                {renderPassCard(true)}
              </View>
            ) : null}

            {areasWithCoords.length > 0 && (
              <View style={styles.mapWrap}>
                <MapView style={styles.map} initialRegion={DEFAULT_REGION} showsUserLocation>
                  {areasWithCoords.map((area) => (
                    <Marker
                      key={area._id}
                      coordinate={{
                        latitude: area.coordinates!.lat,
                        longitude: area.coordinates!.lng,
                      }}
                      title={area.name}
                      onPress={() => {
                        setSelectedArea(area);
                        setStep('details');
                      }}
                    />
                  ))}
                </MapView>
              </View>
            )}

            {loadingAreas && areas.length === 0 ? (
              <ActivityIndicator color={NEO.ink} style={{ marginVertical: 24 }} />
            ) : null}

            {areas.map((area) => (
              <TouchableOpacity
                key={area._id}
                style={styles.areaCard}
                onPress={() => {
                  setSelectedArea(area);
                  setStep('details');
                }}
                activeOpacity={touchOpacity}
              >
                <View style={[styles.areaImagePlaceholder, { backgroundColor: NEO.bgAlt }]}>
                  <Text style={styles.areaImageEmoji}>🅿️</Text>
                </View>
                <View style={styles.areaCardBody}>
                  <Text style={styles.areaName}>{area.name}</Text>
                  <Text style={styles.areaLoc}>{area.location}</Text>
                  <View style={styles.tagRow}>
                    <View style={styles.tag}>
                      <Text style={styles.tagText}>
                        {area.availableSlots}/{area.totalSlots} free
                      </Text>
                    </View>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={22} color={NEO.ink} />
              </TouchableOpacity>
            ))}
          </>
        )}

        {step === 'details' && selectedArea && (
          <>
            <View style={styles.heroImage}>
              <Text style={styles.heroEmoji}>🅿️</Text>
            </View>
            <View style={styles.detailHeader}>
              <Text style={styles.detailTitle}>{selectedArea.name}</Text>
              <Text style={styles.detailAddress}>{selectedArea.location}</Text>
              <View style={styles.tagRow}>
                <View style={styles.tag}>
                  <Ionicons name="location-outline" size={14} color={NEO.ink} />
                  <Text style={styles.tagText}>On route</Text>
                </View>
                <View style={styles.tag}>
                  <Ionicons name="time-outline" size={14} color={NEO.ink} />
                  <Text style={styles.tagText}>24h access</Text>
                </View>
              </View>
              <Text style={styles.desc}>
                Secure parking for pilgrims. Book a slot, then show your digital pass QR at the entry —
                staff will scan it to start your parking timer.
              </Text>
            </View>
            <View style={styles.priceStrip}>
              <Text style={styles.priceLabel}>From</Text>
              <Text style={styles.priceValue}>₹/day per slot</Text>
            </View>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => loadSlots(selectedArea)}
              disabled={loadingSlots}
            >
              {loadingSlots ? (
                <ActivityIndicator color={NEO.ink} />
              ) : (
                <Text style={styles.primaryBtnText}>Pick parking spot</Text>
              )}
            </TouchableOpacity>
          </>
        )}

        {step === 'pick' && selectedArea && (
          <>
            <View style={styles.floorTabs}>
              {['1st Floor', '2nd Floor'].map((label, i) => (
                <TouchableOpacity
                  key={label}
                  style={[styles.floorTab, floorTab === i && styles.floorTabOn]}
                  onPress={() => setFloorTab(i)}
                >
                  <Text style={[styles.floorTabText, floorTab === i && styles.floorTabTextOn]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.lotMap}>
              <View style={styles.lane}>
                <Text style={styles.laneText}>ENTRY ↓</Text>
              </View>
              <View style={styles.spotGrid}>
                {displayedSlots.map((slot) => {
                  const available = slot.status === 'available';
                  const selected = selectedSlot?.id === slot.id;
                  return (
                    <TouchableOpacity
                      key={slot.id}
                      style={[
                        styles.spot,
                        !available && styles.spotTaken,
                        selected && styles.spotSelected,
                      ]}
                      disabled={!available}
                      onPress={() => setSelectedSlot(slot)}
                    >
                      {available && !selected ? (
                        <Text style={styles.spotId}>{slot.slotNumber}</Text>
                      ) : selected ? (
                        <Ionicons name="checkmark-circle" size={28} color={NEO.bgAlt} />
                      ) : (
                        <Text style={styles.spotCar}>🚗</Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, !selectedSlot && styles.primaryBtnDisabled]}
              disabled={!selectedSlot}
              onPress={() => setStep('book')}
            >
              <Text style={styles.primaryBtnText}>
                {selectedSlot ? `Continue · Slot ${selectedSlot.slotNumber}` : 'Select a spot'}
              </Text>
            </TouchableOpacity>
          </>
        )}

        {step === 'book' && selectedSlot && selectedArea && (
          <>
            <Text style={styles.sectionLabel}>Select date</Text>
            <TouchableOpacity style={styles.field} onPress={() => setShowDatePicker(true)}>
              <Ionicons name="calendar-outline" size={20} color={NEO.ink} />
              <Text style={styles.fieldText}>{formatLocalDateKey(bookDate)}</Text>
            </TouchableOpacity>
            {showDatePicker ? (
              <DateTimePicker
                value={bookDate}
                mode="date"
                display="default"
                minimumDate={new Date()}
                onChange={(_, d) => {
                  setShowDatePicker(false);
                  if (d) {
                    const day = startOfLocalDay(d);
                    setBookDate(day);
                    const entry = combineLocalDateAndTime(day, startTime);
                    setEndTime(new Date(entry.getTime() + durationHours * 60 * 60 * 1000));
                  }
                }}
              />
            ) : null}

            <View style={styles.timeRow}>
              <View style={styles.timeCol}>
                <Text style={styles.sectionLabel}>Start hour</Text>
                <TouchableOpacity style={styles.field} onPress={() => setShowStartPicker(true)}>
                  <Ionicons name="time-outline" size={20} color={NEO.ink} />
                  <Text style={styles.fieldText}>{formatLocalTime(startTime)}</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.timeCol}>
                <Text style={styles.sectionLabel}>End hour</Text>
                <TouchableOpacity style={styles.field} onPress={() => setShowEndPicker(true)}>
                  <Ionicons name="time-outline" size={20} color={NEO.ink} />
                  <Text style={styles.fieldText}>{formatLocalTime(endTime)}</Text>
                </TouchableOpacity>
              </View>
            </View>
            {showStartPicker ? (
              <DateTimePicker
                value={startTime}
                mode="time"
                display="default"
                onChange={(_, d) => {
                  setShowStartPicker(false);
                  if (d) {
                    const entry = combineLocalDateAndTime(bookDate, d);
                    setStartTime(d);
                    const exit = new Date(entry.getTime() + durationHours * 60 * 60 * 1000);
                    setEndTime(exit);
                  }
                }}
              />
            ) : null}
            {showEndPicker ? (
              <DateTimePicker
                value={endTime}
                mode="time"
                display="default"
                onChange={(_, d) => {
                  setShowEndPicker(false);
                  if (d) {
                    const entry = combineLocalDateAndTime(bookDate, startTime);
                    const exit = normalizeEndAfterStart(entry, d);
                    setEndTime(exit);
                    const hrs = Math.max(
                      1,
                      Math.ceil((exit.getTime() - entry.getTime()) / (60 * 60 * 1000)),
                    );
                    setDurationHours(hrs);
                  }
                }}
              />
            ) : null}

            <Text style={styles.sectionLabel}>Duration · {durationHours} hours</Text>
            <Slider
              style={styles.slider}
              minimumValue={1}
              maximumValue={24}
              step={1}
              value={durationHours}
              onValueChange={(v) => {
                setDurationHours(v);
                const { exit } = buildParkingWindow(bookDate, startTime, v);
                setEndTime(exit);
              }}
              minimumTrackTintColor={NEO.ink}
              maximumTrackTintColor={NEO.lavender}
              thumbTintColor={NEO.bgAlt}
            />

            <Text style={styles.sectionLabel}>Vehicle number</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. UK 07 AB 1234"
              placeholderTextColor={TOKENS.colors.textHint}
              value={vehicleNumber}
              onChangeText={setVehicleNumber}
              autoCapitalize="characters"
            />

            <View style={styles.windowPreview}>
              <Text style={styles.windowPreviewLabel}>Your slot window (local time)</Text>
              <Text style={styles.windowPreviewValue}>
                {formatLocalDateTime(bookingWindow.entry)} →{' '}
                {formatLocalDateTime(bookingWindow.exit)}
              </Text>
            </View>

            <View style={styles.totalBox}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>
                ₹{priceEstimate.toLocaleString('en-IN')} / {durationHours}h
              </Text>
            </View>

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={submitBooking}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color={NEO.ink} />
              ) : (
                <Text style={styles.primaryBtnText}>Confirm booking</Text>
              )}
            </TouchableOpacity>
          </>
        )}

        {step === 'active' && activePass ? (
          <>
            {renderPassCard(false)}
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => setStep('browse')}>
              <Text style={styles.secondaryBtnText}>Back to parking areas</Text>
            </TouchableOpacity>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: NEO.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: TOKENS.spacing.md,
    paddingBottom: TOKENS.spacing.sm,
    backgroundColor: NEO.bgAlt,
    borderBottomWidth: NEO.borderWidth,
    borderBottomColor: NEO.ink,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: NEO.white,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    alignItems: 'center',
    justifyContent: 'center',
    ...brutalShadow(3),
  },
  iconBtnPlaceholder: { width: 44 },
  topTitle: { fontSize: TOKENS.font.lg, fontWeight: '900', color: NEO.ink },
  scroll: { flex: 1 },
  scrollContent: { padding: TOKENS.spacing.lg, paddingBottom: 100 },

  errorBanner: {
    backgroundColor: NEO.coral,
    padding: TOKENS.spacing.md,
    borderRadius: NEO.radiusSm,
    marginBottom: TOKENS.spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    ...brutalShadow(3),
  },
  errorText: { flex: 1, color: NEO.ink, fontSize: TOKENS.font.sm, fontWeight: '700' },
  errorDismiss: { color: NEO.ink, fontWeight: '900', fontSize: TOKENS.font.sm },

  mapWrap: {
    height: 160,
    borderRadius: NEO.radius,
    overflow: 'hidden',
    marginBottom: TOKENS.spacing.lg,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    ...brutalShadow(4),
  },
  map: { width: '100%', height: '100%' },

  pinnedWrap: { marginBottom: TOKENS.spacing.lg },
  pinnedLabel: {
    fontSize: TOKENS.font.sm,
    fontWeight: '900',
    letterSpacing: 0.6,
    color: NEO.ink,
    marginBottom: TOKENS.spacing.sm,
  },
  pinnedPass: { marginBottom: TOKENS.spacing.md },
  passGlass: { marginBottom: TOKENS.spacing.lg },
  passHeaderRow: { flexDirection: 'row', alignItems: 'flex-start', gap: TOKENS.spacing.sm },
  passTitle: { fontSize: TOKENS.font.xl, fontWeight: '900', color: NEO.ink, textAlign: 'center' },
  passMeta: { fontSize: TOKENS.font.sm, fontWeight: '600', color: NEO.textSub, marginTop: 4, textAlign: 'center' },
  qrCompact: { width: '100%', height: 140, marginTop: TOKENS.spacing.sm },
  qr: { width: '100%', height: 220, marginTop: TOKENS.spacing.lg },
  viewPassBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: TOKENS.spacing.md,
    paddingVertical: TOKENS.spacing.sm,
    backgroundColor: NEO.bgAlt,
    borderRadius: 10,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    ...brutalShadow(3),
  },
  viewPassBtnText: { fontWeight: '900', color: NEO.ink, fontSize: TOKENS.font.sm },
  waitingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.md,
    backgroundColor: NEO.white,
    paddingHorizontal: TOKENS.spacing.lg,
    paddingVertical: TOKENS.spacing.sm,
    borderRadius: 10,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
  },
  waitingBadgeText: { color: NEO.ink, fontWeight: '800', fontSize: TOKENS.font.sm, flex: 1 },
  activeBadge: {
    marginTop: TOKENS.spacing.lg,
    backgroundColor: NEO.lime,
    paddingHorizontal: TOKENS.spacing.lg,
    paddingVertical: TOKENS.spacing.sm,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: NEO.ink,
  },
  activeBadgeText: { color: NEO.ink, fontWeight: '900', textAlign: 'center' },

  areaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: NEO.white,
    borderRadius: NEO.radius,
    padding: TOKENS.spacing.md,
    marginBottom: TOKENS.spacing.md,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    gap: TOKENS.spacing.md,
    ...brutalShadow(4),
  },
  areaImagePlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: NEO.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  areaImageEmoji: { fontSize: 28 },
  areaCardBody: { flex: 1 },
  areaName: { fontSize: TOKENS.font.md, fontWeight: '900', color: NEO.ink },
  areaLoc: { fontSize: TOKENS.font.xs, fontWeight: '600', color: NEO.textSub, marginTop: 2 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.sm },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: NEO.mint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: NEO.ink,
  },
  tagText: { fontSize: 11, fontWeight: '800', color: NEO.ink },

  heroImage: {
    height: 180,
    borderRadius: NEO.radius,
    backgroundColor: NEO.sky,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: TOKENS.spacing.lg,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    ...brutalShadow(5),
  },
  heroEmoji: { fontSize: 64 },
  detailHeader: { marginBottom: TOKENS.spacing.lg },
  detailTitle: { fontSize: TOKENS.font.xl, fontWeight: '900', color: NEO.ink },
  detailAddress: { fontSize: TOKENS.font.sm, fontWeight: '600', color: NEO.textSub, marginTop: 4 },
  desc: { fontSize: TOKENS.font.sm, fontWeight: '600', color: NEO.textSub, lineHeight: 20, marginTop: TOKENS.spacing.md },
  priceStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: NEO.bgAlt,
    padding: TOKENS.spacing.lg,
    borderRadius: NEO.radius,
    marginBottom: TOKENS.spacing.lg,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    ...brutalShadow(4),
  },
  priceLabel: { fontSize: TOKENS.font.sm, color: NEO.ink, fontWeight: '800' },
  priceValue: { fontSize: TOKENS.font.lg, fontWeight: '900', color: NEO.ink },

  primaryBtn: {
    backgroundColor: NEO.bgAlt,
    height: 54,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: TOKENS.spacing.md,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    ...brutalShadow(4),
  },
  primaryBtnDisabled: { opacity: 0.45 },
  primaryBtnText: { fontSize: TOKENS.font.md, fontWeight: '900', color: NEO.ink },
  secondaryBtn: {
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: TOKENS.spacing.md,
    backgroundColor: NEO.white,
    ...brutalShadow(3),
  },
  secondaryBtnText: { fontWeight: '900', color: NEO.ink },

  floorTabs: { flexDirection: 'row', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.lg },
  floorTab: {
    flex: 1,
    paddingVertical: TOKENS.spacing.sm,
    borderRadius: 10,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    alignItems: 'center',
    backgroundColor: NEO.white,
  },
  floorTabOn: { backgroundColor: NEO.ink },
  floorTabText: { fontWeight: '800', color: NEO.ink, fontSize: TOKENS.font.sm },
  floorTabTextOn: { color: NEO.white },

  lotMap: {
    backgroundColor: NEO.white,
    borderRadius: NEO.radius,
    padding: TOKENS.spacing.md,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    marginBottom: TOKENS.spacing.lg,
    ...brutalShadow(4),
  },
  lane: {
    alignSelf: 'center',
    paddingVertical: TOKENS.spacing.sm,
    marginBottom: TOKENS.spacing.md,
    borderLeftWidth: 3,
    borderRightWidth: 3,
    borderStyle: 'dashed',
    borderColor: NEO.ink,
    paddingHorizontal: TOKENS.spacing.lg,
  },
  laneText: { fontSize: 10, fontWeight: '900', color: NEO.textSub, letterSpacing: 1 },
  spotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, justifyContent: 'center' },
  spot: {
    width: '22%',
    minWidth: 64,
    aspectRatio: 0.85,
    borderRadius: 10,
    backgroundColor: NEO.mint,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spotTaken: { backgroundColor: NEO.lavender, opacity: 0.65 },
  spotSelected: { backgroundColor: NEO.ink, borderColor: NEO.bgAlt },
  spotId: { fontSize: 11, fontWeight: '900', color: NEO.ink },
  spotCar: { fontSize: 20 },

  sectionLabel: {
    fontSize: TOKENS.font.sm,
    fontWeight: '900',
    letterSpacing: 0.5,
    color: NEO.ink,
    marginBottom: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.md,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    backgroundColor: NEO.white,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    borderRadius: 10,
    padding: TOKENS.spacing.md,
    ...brutalShadow(2),
  },
  fieldText: { fontSize: TOKENS.font.md, color: NEO.ink, fontWeight: '800' },
  timeRow: { flexDirection: 'row', gap: TOKENS.spacing.md },
  timeCol: { flex: 1 },
  slider: { width: '100%', height: 40 },
  input: {
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    borderRadius: 10,
    padding: TOKENS.spacing.md,
    fontSize: TOKENS.font.md,
    fontWeight: '700',
    backgroundColor: NEO.white,
    color: NEO.ink,
    ...brutalShadow(2),
  },
  windowPreview: {
    marginTop: TOKENS.spacing.lg,
    padding: TOKENS.spacing.md,
    borderRadius: 10,
    backgroundColor: NEO.sky,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
  },
  windowPreviewLabel: {
    fontSize: TOKENS.font.xs,
    fontWeight: '900',
    color: NEO.ink,
    marginBottom: 4,
  },
  windowPreviewValue: {
    fontSize: TOKENS.font.sm,
    color: NEO.ink,
    fontWeight: '800',
  },
  totalBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: NEO.lavender,
    padding: TOKENS.spacing.lg,
    borderRadius: NEO.radius,
    marginTop: TOKENS.spacing.lg,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    ...brutalShadow(3),
  },
  totalLabel: { fontSize: TOKENS.font.md, fontWeight: '800', color: NEO.ink },
  totalValue: { fontSize: TOKENS.font.lg, fontWeight: '900', color: NEO.ink },
});
