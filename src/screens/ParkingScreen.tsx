import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { colors, radius, shadows, spacing, touchOpacity, typography } from '../theme';

const DEFAULT_REGION = {
  latitude: 30.85,
  longitude: 79,
  latitudeDelta: 0.5,
  longitudeDelta: 1,
};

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

function getAvailabilityColor(available: number, total: number): string {
  if (available === 0) return colors.error;
  const ratio = available / total;
  if (ratio < 0.3) return colors.warning;
  return colors.success;
}

export const ParkingScreen: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [areas, setAreas] = useState<ParkingArea[]>([]);
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [selectedArea, setSelectedArea] = useState<ParkingArea | null>(null);
  const [loadingAreas, setLoadingAreas] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [bookingVisible, setBookingVisible] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<ParkingSlot | null>(null);
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoadingAreas(true);
      try {
        const res = await api.parking.getAreas();
        setAreas(res.areas ?? []);
      } catch (e: any) {
        setError(e?.message || 'Failed to load parking areas');
      } finally {
        setLoadingAreas(false);
      }
    };
    load();
  }, []);

  const loadSlots = async (area: ParkingArea) => {
    setSelectedArea(area);
    setLoadingSlots(true);
    setSlots([]);
    try {
      const res = await api.parking.getSlots(area._id, {});
      setSlots(res.slots ?? []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load slots');
    } finally {
      setLoadingSlots(false);
    }
  };

  const openBooking = (slot: ParkingSlot) => {
    if (!isAuthenticated) {
      setError('Please sign in to book a parking slot.');
      return;
    }
    if (slot.status !== 'available') return;
    setSelectedSlot(slot);
    setVehicleNumber('');
    setError(null);
    setBookingVisible(true);
  };

  const submitBooking = async () => {
    if (!selectedArea || !selectedSlot) return;
    if (!vehicleNumber.trim()) {
      setError('Vehicle number is required.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.parking.bookSlot({
        areaId: selectedArea._id,
        slotId: selectedSlot.id,
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
      });
      if (res.success) {
        setBookingVisible(false);
        showToast('Parking slot booked successfully!');
        await loadSlots(selectedArea);
      } else {
        setError(res.message || 'Failed to book parking slot.');
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to book parking slot.');
    } finally {
      setSubmitting(false);
    }
  };

  const areasWithCoords = areas.filter((a) => a.coordinates?.lat != null && a.coordinates?.lng != null);

  return (
    <View style={styles.container}>
      <FlatList
        ListHeaderComponent={
          <>
            {/* Page Header */}
            <View style={styles.pageHeader}>
              <Text style={styles.title}>Parking Booking</Text>
              <Text style={styles.subtitle}>
                Tap a marker or choose an area to reserve a slot
              </Text>
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{error}</Text>
                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={async () => {
                    setError(null);
                    if (selectedArea) {
                      await loadSlots(selectedArea);
                    } else {
                      setLoadingAreas(true);
                      try {
                        const res = await api.parking.getAreas();
                        setAreas(res.areas ?? []);
                      } catch (e: any) {
                        setError(e?.message || 'Failed to load parking areas');
                      } finally {
                        setLoadingAreas(false);
                      }
                    }
                  }}
                >
                  <Text style={styles.retryButtonText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {areasWithCoords.length > 0 && (
              <View style={styles.mapWrap}>
                <MapView
                  style={styles.map}
                  initialRegion={DEFAULT_REGION}
                  showsUserLocation
                >
                  {areasWithCoords.map((area) => (
                    <Marker
                      key={area._id}
                      coordinate={{ latitude: area.coordinates!.lat, longitude: area.coordinates!.lng }}
                      title={area.name}
                      description={`${area.availableSlots} / ${area.totalSlots} slots`}
                      onPress={() => loadSlots(area)}
                    />
                  ))}
                </MapView>
              </View>
            )}

            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionAccent} />
              <Text style={styles.sectionTitle}>Parking areas</Text>
            </View>

            {loadingAreas && areas.length === 0 ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : null}
          </>
        }
        data={areas}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const availColor = getAvailabilityColor(item.availableSlots, item.totalSlots);
          return (
            <TouchableOpacity
              style={[styles.areaCard, selectedArea?._id === item._id && styles.areaCardSelected]}
              onPress={() => loadSlots(item)}
              activeOpacity={touchOpacity}
            >
              <View style={[styles.areaAccent, { backgroundColor: availColor }]} />
              <View style={styles.areaBody}>
                <View style={styles.areaRow}>
                  <Text style={styles.areaName}>{item.name}</Text>
                  <View style={[styles.availBadge, { backgroundColor: availColor + '22' }]}>
                    <Text style={[styles.availBadgeText, { color: availColor }]}>
                      {item.availableSlots}/{item.totalSlots}
                    </Text>
                  </View>
                </View>
                <Text style={styles.areaLocation}>📍 {item.location}</Text>
                <Text style={[styles.areaStats, { color: availColor }]}>
                  {item.availableSlots} slots available
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
        ListFooterComponent={
          <>
            {selectedArea && (
              <>
                <View style={styles.sectionHeaderRow}>
                  <View style={[styles.sectionAccent, { backgroundColor: colors.saffron }]} />
                  <Text style={styles.sectionTitle}>Slots — {selectedArea.name}</Text>
                </View>
                {loadingSlots && (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator color={colors.primary} />
                  </View>
                )}
                {!loadingSlots && slots.length === 0 && (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyIcon}>🅿️</Text>
                    <Text style={styles.emptyText}>No slots available right now</Text>
                  </View>
                )}
                {slots.map((slot) => (
                  <TouchableOpacity
                    key={slot.id}
                    style={[
                      styles.slotCard,
                      slot.status === 'available' ? styles.slotCardAvailable : styles.slotCardDisabled,
                    ]}
                    onPress={() => openBooking(slot)}
                    disabled={slot.status !== 'available'}
                    activeOpacity={touchOpacity}
                  >
                    <View style={styles.slotHeader}>
                      <View>
                        <Text style={styles.slotTitle}>Slot {slot.slotNumber}</Text>
                        <Text style={styles.slotMeta}>{slot.size} · ₹{slot.pricePerDay}/day</Text>
                      </View>
                      <View style={[
                        styles.slotBadge,
                        slot.status === 'available' ? styles.slotBadgeGreen : styles.slotBadgeRed,
                      ]}>
                        <Text style={[
                          styles.slotBadgeText,
                          { color: slot.status === 'available' ? colors.success : colors.error },
                        ]}>
                          {slot.status === 'available' ? '✓ Free' : '✗ Taken'}
                        </Text>
                      </View>
                    </View>
                    {slot.location ? <Text style={styles.slotLocation}>📍 {slot.location}</Text> : null}
                  </TouchableOpacity>
                ))}
              </>
            )}
          </>
        }
      />

      {/* Booking Modal */}
      <Modal
        visible={bookingVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setBookingVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScrollContent}
            >
              <Text style={styles.modalTitle}>🅿️ Book parking slot</Text>
              {selectedSlot && (
                <Text style={styles.modalSubtitle}>
                  {selectedArea?.name} · Slot {selectedSlot.slotNumber} · ₹{selectedSlot.pricePerDay}/day
                </Text>
              )}
              <TextInput
                placeholder="Vehicle number (e.g. DL 01 AB 1234)"
                placeholderTextColor={colors.neutral[400]}
                value={vehicleNumber}
                onChangeText={setVehicleNumber}
                autoCapitalize="characters"
                style={styles.input}
              />
              {error ? <Text style={styles.errorText}>{error}</Text> : null}
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => setBookingVisible(false)}
                  activeOpacity={touchOpacity}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.confirmButton}
                  onPress={submitBooking}
                  disabled={submitting}
                  activeOpacity={touchOpacity}
                >
                  {submitting ? (
                    <ActivityIndicator color={colors.surface} size="small" />
                  ) : (
                    <Text style={styles.confirmButtonText}>Confirm</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  listContent: { paddingBottom: spacing['3xl'] },

  pageHeader: {
    backgroundColor: colors.primaryDark,
    paddingHorizontal: spacing['2xl'],
    paddingTop: spacing['2xl'],
    paddingBottom: spacing['3xl'],
    marginBottom: spacing.lg,
    borderBottomLeftRadius: radius['2xl'],
    borderBottomRightRadius: radius['2xl'],
  },
  title: { fontSize: typography['2xl'], fontWeight: typography.extrabold, color: '#FFFFFF', marginBottom: spacing.xs },
  subtitle: { fontSize: typography.sm, color: 'rgba(255,255,255,0.65)' },

  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.errorMuted,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    marginHorizontal: spacing.lg,
  },
  errorBannerText: { flex: 1, color: colors.error, fontSize: typography.sm },
  retryButton: { backgroundColor: colors.error, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md },
  retryButtonText: { color: colors.surface, fontSize: typography.sm, fontWeight: typography.semibold },

  mapWrap: { height: 200, borderRadius: radius.xl, overflow: 'hidden', marginHorizontal: spacing.lg, marginBottom: spacing.lg },
  map: { width: '100%', height: '100%' },

  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginHorizontal: spacing.lg, marginBottom: spacing.md },
  sectionAccent: { width: 4, height: 20, borderRadius: radius.full, backgroundColor: colors.primary },
  sectionTitle: { fontSize: typography.lg, fontWeight: typography.bold, color: colors.neutral[900] },
  loadingRow: { paddingVertical: spacing.md, paddingHorizontal: spacing.lg },

  // Area cards
  areaCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    flexDirection: 'row',
    overflow: 'hidden',
    ...shadows.sm,
  },
  areaCardSelected: { borderWidth: 2, borderColor: colors.primary },
  areaAccent: { width: 5 },
  areaBody: { flex: 1, padding: spacing.md },
  areaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
  areaName: { fontSize: typography.base, fontWeight: typography.bold, color: colors.neutral[900] },
  availBadge: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.full },
  availBadgeText: { fontSize: typography.xs, fontWeight: typography.bold },
  areaLocation: { fontSize: typography.sm, color: colors.neutral[500], marginBottom: spacing.xs },
  areaStats: { fontSize: typography.xs, fontWeight: typography.semibold },

  // Slot cards
  slotCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    ...shadows.xs,
  },
  slotCardAvailable: { borderWidth: 1.5, borderColor: colors.success + '50' },
  slotCardDisabled: { opacity: 0.5 },
  slotHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  slotTitle: { fontSize: typography.base, fontWeight: typography.bold, color: colors.neutral[900] },
  slotMeta: { fontSize: typography.xs, color: colors.neutral[500], marginTop: spacing.xs },
  slotLocation: { fontSize: typography.xs, color: colors.neutral[400], marginTop: spacing.sm },
  slotBadge: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.full },
  slotBadgeGreen: { backgroundColor: colors.successMuted },
  slotBadgeRed: { backgroundColor: colors.errorMuted },
  slotBadgeText: { fontSize: typography.xs, fontWeight: typography.bold },

  // Empty states
  emptyState: { alignItems: 'center', paddingVertical: spacing['2xl'], marginHorizontal: spacing.lg },
  emptyIcon: { fontSize: 40, marginBottom: spacing.md },
  emptyText: { fontSize: typography.base, color: colors.neutral[500], fontWeight: typography.medium },

  // Modal
  modalBackdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius['3xl'],
    borderTopRightRadius: radius['3xl'],
    padding: spacing['2xl'],
    paddingTop: spacing.lg,
    ...shadows.xl,
  },
  modalHandle: { width: 40, height: 4, backgroundColor: colors.neutral[200], borderRadius: radius.full, alignSelf: 'center', marginBottom: spacing.xl },
  modalScrollContent: { paddingBottom: spacing['2xl'] },
  modalTitle: { fontSize: typography.xl, fontWeight: typography.bold, color: colors.neutral[900], marginBottom: spacing.sm },
  modalSubtitle: { fontSize: typography.sm, color: colors.neutral[500], marginBottom: spacing.xl },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: typography.base,
    marginTop: spacing.xs,
    backgroundColor: colors.neutral[50],
    color: colors.neutral[900],
  },
  errorText: { color: colors.error, marginTop: spacing.sm, fontSize: typography.sm },
  modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: spacing.xl, gap: spacing.md },
  cancelButton: { borderRadius: radius.lg, paddingVertical: spacing.md, paddingHorizontal: spacing.xl, backgroundColor: colors.neutral[100] },
  cancelButtonText: { color: colors.neutral[700], fontSize: typography.base, fontWeight: typography.semibold },
  confirmButton: { borderRadius: radius.lg, paddingVertical: spacing.md, paddingHorizontal: spacing.xl, backgroundColor: colors.primary },
  confirmButtonText: { color: colors.surface, fontSize: typography.base, fontWeight: typography.bold },
});
