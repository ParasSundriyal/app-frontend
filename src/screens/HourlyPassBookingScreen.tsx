import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { colors, radius, shadows, spacing, touchOpacity, typography } from '../theme';

interface Slot {
  hour: number;
  start: string;
  end: string;
  capacity: number;
  available: number;
  price: number;
  isActive: boolean;
  isPast: boolean;
}

interface Checkpoint {
  _id: string;
  name: string;
  location: string;
}

const DRIVING_ETIQUETTE_VIDEO_URL =
  'https://www.youtube.com/results?search_query=mountain+driving+etiquette';

function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const HourlyPassBookingScreen: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [checkpoints, setCheckpoints] = useState<Checkpoint[]>([]);
  const [selectedCheckpoint, setSelectedCheckpoint] = useState<Checkpoint | null>(null);
  const [date, setDate] = useState<string>('');
  const [dateObj, setDateObj] = useState(() => new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingCheckpoints, setLoadingCheckpoints] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [bookingVisible, setBookingVisible] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [form, setForm] = useState({
    ownerName: '',
    ownerPhone: '',
    vehicleNumber: '',
    people: '1',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasWatchedVideo, setHasWatchedVideo] = useState(false);

  const loadCheckpoints = useCallback(async () => {
    setLoadingCheckpoints(true);
    setError(null);
    try {
      const res = await api.checkpoints.getAll();
      setCheckpoints(res.checkpoints ?? []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load checkpoints');
    } finally {
      setLoadingCheckpoints(false);
    }
  }, []);

  useEffect(() => {
    const today = new Date();
    setDateObj(today);
    setDate(formatDate(today));
    loadCheckpoints();
  }, [loadCheckpoints]);

  const onDateChange = (_: any, selected?: Date) => {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (selected) {
      setDateObj(selected);
      setDate(formatDate(selected));
      if (selectedCheckpoint) loadSlots(selectedCheckpoint, formatDate(selected));
    }
  };

  const loadSlots = async (cp: Checkpoint, selectedDate: string) => {
    setSelectedCheckpoint(cp);
    setLoadingSlots(true);
    setSlots([]);
    try {
      const res = await api.hourlyPasses.getSlots(cp._id, selectedDate);
      setSlots(res.slots ?? []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load slots');
    } finally {
      setLoadingSlots(false);
    }
  };

  const openBooking = (slot: Slot) => {
    if (!selectedCheckpoint || !date) return;
    if (!slot.isActive || slot.available <= 0 || slot.isPast) return;
    setSelectedSlot(slot);
    setForm({
      ownerName: user?.name ?? '',
      ownerPhone: user?.phone ?? '',
      vehicleNumber: '',
      people: '1',
    });
    setError(null);
    setHasWatchedVideo(false);
    setBookingVisible(true);
  };

  const openDrivingEtiquetteVideo = async () => {
    try {
      await Linking.openURL(DRIVING_ETIQUETTE_VIDEO_URL);
    } catch (e) {
      setError('Unable to open driving etiquette video.');
    }
  };

  const submitBooking = async () => {
    if (!selectedCheckpoint || !selectedSlot || !date) return;
    if (!form.ownerName.trim()) {
      setError('Owner name is required.');
      return;
    }
    if (!form.ownerPhone.trim()) {
      setError('Owner phone is required.');
      return;
    }
    if (!form.vehicleNumber.trim()) {
      setError('Vehicle number is required.');
      return;
    }
    if (!hasWatchedVideo) {
      setError('Please watch the driving etiquette video and confirm before booking.');
      return;
    }
    const people = Number(form.people) || 1;
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.hourlyPasses.book({
        checkpointId: selectedCheckpoint._id,
        date,
        hour: selectedSlot.hour,
        vehicleOwnerName: form.ownerName.trim(),
        vehicleOwnerPhone: form.ownerPhone.trim(),
        vehicleNumber: form.vehicleNumber.trim().toUpperCase(),
        numberOfPeople: people,
      });
      if (res.success) {
        setBookingVisible(false);
        showToast('Hourly pass booked successfully!');
        await loadSlots(selectedCheckpoint, date);
      } else {
        setError(res.message || 'Failed to book pass.');
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to book pass.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        ListHeaderComponent={
          <>
            <Text style={styles.title}>Hourly pass booking</Text>
            <Text style={styles.subtitle}>
              Book hourly passes for checkpoints. Available for all pilgrims.
            </Text>
            {error ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{error}</Text>
                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={() =>
                    checkpoints.length === 0
                      ? loadCheckpoints()
                      : selectedCheckpoint && date
                        ? loadSlots(selectedCheckpoint, date)
                        : loadCheckpoints()
                  }
                >
                  <Text style={styles.retryButtonText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            <Text style={styles.sectionTitle}>Checkpoint and date</Text>
            {loadingCheckpoints && checkpoints.length === 0 ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator />
              </View>
            ) : null}

            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.label}>Checkpoint</Text>
                <FlatList
                  data={checkpoints}
                  keyExtractor={(item) => item._id}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={[
                        styles.chip,
                        selectedCheckpoint?._id === item._id && styles.chipSelected,
                      ]}
                      onPress={() => loadSlots(item, date)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selectedCheckpoint?._id === item._id && styles.chipTextSelected,
                        ]}
                      >
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  )}
                />
              </View>
            </View>

            <View style={{ marginTop: 8 }}>
              <Text style={styles.label}>Date</Text>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowDatePicker(true)}
                activeOpacity={touchOpacity}
              >
                <Text style={styles.dateButtonText}>{date || 'Select date'}</Text>
              </TouchableOpacity>
              {showDatePicker && (
                <DateTimePicker
                  value={dateObj}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={onDateChange}
                  minimumDate={new Date()}
                />
              )}
              {Platform.OS === 'ios' && showDatePicker && (
                <TouchableOpacity
                  style={styles.dateDoneButton}
                  onPress={() => setShowDatePicker(false)}
                >
                  <Text style={styles.dateDoneText}>Done</Text>
                </TouchableOpacity>
              )}
            </View>

            {selectedCheckpoint && (
              <Text style={styles.sectionTitle}>
                Slots for {selectedCheckpoint.name} on {date}
              </Text>
            )}
            {loadingSlots && (
              <View style={styles.loadingRow}>
                <ActivityIndicator />
              </View>
            )}
            {!loadingSlots && selectedCheckpoint && slots.length === 0 && (
              <Text style={styles.emptyText}>
                No slots available for this date.
              </Text>
            )}
          </>
        }
        data={slots}
        keyExtractor={(item) => String(item.hour)}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.slotCard,
              (!item.isActive || item.available <= 0 || item.isPast) &&
                styles.slotCardDisabled,
            ]}
            disabled={!item.isActive || item.available <= 0 || item.isPast}
            onPress={() => openBooking(item)}
          >
            <View style={styles.slotHeader}>
              <Text style={styles.slotTitle}>
                {item.start} - {item.end}
              </Text>
              <Text style={styles.badge}>
                {item.available} / {item.capacity} left
              </Text>
            </View>
            <Text style={styles.slotMeta}>₹{item.price}</Text>
            {item.isPast && <Text style={styles.slotMeta}>Past slot</Text>}
          </TouchableOpacity>
        )}
      />

      <Modal
        visible={bookingVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setBookingVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScrollContent}
            >
            <Text style={styles.modalTitle}>Book hourly pass</Text>
            {selectedCheckpoint && selectedSlot && (
              <Text style={styles.modalSubtitle}>
                {selectedCheckpoint.name} • {date} • {selectedSlot.start}–
                {selectedSlot.end}
              </Text>
            )}
            <View style={styles.videoSection}>
              <Text style={styles.videoTitle}>Driving etiquette in the mountains</Text>
              <Text style={styles.videoDescription}>
                To keep pilgrims safe on mountain roads, please watch the driving etiquette
                video and confirm that you understand the guidance before booking.
              </Text>
              <TouchableOpacity
                style={styles.videoButton}
                onPress={openDrivingEtiquetteVideo}
                activeOpacity={0.8}
              >
                <Text style={styles.videoButtonText}>Watch safety video</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setHasWatchedVideo((v) => !v)}
                activeOpacity={0.8}
              >
                <View style={[styles.checkbox, hasWatchedVideo && styles.checkboxChecked]}>
                  {hasWatchedVideo && <Text style={styles.checkboxTick}>✓</Text>}
                </View>
                <Text style={styles.checkboxLabel}>
                  I have watched the driving etiquette video and agree to follow it.
                </Text>
              </TouchableOpacity>
            </View>
            <TextInput
              placeholder="Owner name"
              style={styles.input}
              value={form.ownerName}
              onChangeText={(ownerName) => setForm((f) => ({ ...f, ownerName }))}
            />
            <TextInput
              placeholder="Owner phone"
              style={styles.input}
              keyboardType="phone-pad"
              value={form.ownerPhone}
              onChangeText={(ownerPhone) =>
                setForm((f) => ({ ...f, ownerPhone }))
              }
            />
            <TextInput
              placeholder="Vehicle number"
              style={styles.input}
              autoCapitalize="characters"
              value={form.vehicleNumber}
              onChangeText={(vehicleNumber) =>
                setForm((f) => ({ ...f, vehicleNumber }))
              }
            />
            <TextInput
              placeholder="Number of people"
              style={styles.input}
              keyboardType="number-pad"
              value={form.people}
              onChangeText={(people) => setForm((f) => ({ ...f, people }))}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.button, styles.buttonSecondary]}
                onPress={() => setBookingVisible(false)}
              >
                <Text style={styles.buttonSecondaryText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.button,
                  styles.buttonPrimary,
                  (!hasWatchedVideo || submitting) && styles.buttonDisabled,
                ]}
                onPress={submitBooking}
                disabled={submitting || !hasWatchedVideo}
              >
                {submitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonPrimaryText}>Confirm</Text>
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
  container: {
    flex: 1,
    backgroundColor: '#F5F7FB',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1F3A5F',
  },
  subtitle: {
    fontSize: 13,
    color: '#5F6C7B',
    marginTop: 4,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F3A5F',
    marginTop: 16,
    marginBottom: 8,
  },
  loadingRow: {
    paddingVertical: 8,
  },
  error: {
    color: '#B91C1C',
    fontSize: 13,
    marginTop: 4,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  errorBannerText: {
    flex: 1,
    color: '#B91C1C',
    fontSize: 13,
  },
  retryButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  dateButton: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
  },
  dateButtonText: {
    fontSize: 14,
    color: '#111827',
  },
  dateDoneButton: {
    marginTop: 8,
    alignSelf: 'flex-end',
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  dateDoneText: {
    color: '#1D4ED8',
    fontSize: 14,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  label: {
    fontSize: 13,
    color: '#4B5563',
    marginBottom: 4,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#E5E7EB',
    marginRight: 8,
  },
  chipSelected: {
    backgroundColor: '#1D4ED8',
  },
  chipText: {
    fontSize: 12,
    color: '#111827',
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 13,
    color: '#6B7280',
    marginVertical: 8,
  },
  slotCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    marginBottom: 8,
  },
  slotCardDisabled: {
    opacity: 0.5,
  },
  slotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  slotTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  slotMeta: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#1D4ED8',
    color: '#FFFFFF',
    fontSize: 11,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxHeight: '90%',
    borderRadius: 16,
    padding: 16,
    backgroundColor: '#FFFFFF',
  },
  modalScrollContent: {
    paddingBottom: 24,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
    marginBottom: 12,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 16,
  },
  videoSection: {
    marginTop: 12,
    marginBottom: 8,
  },
  videoTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  videoDescription: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 8,
  },
  videoButton: {
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: '#0EA5E9',
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  videoButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    backgroundColor: '#FFFFFF',
  },
  checkboxChecked: {
    backgroundColor: '#16A34A',
    borderColor: '#16A34A',
  },
  checkboxTick: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 12,
    color: '#374151',
  },
  button: {
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 18,
    marginLeft: 8,
  },
  buttonSecondary: {
    backgroundColor: '#E5E7EB',
  },
  buttonSecondaryText: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '500',
  },
  buttonPrimary: {
    backgroundColor: '#1D4ED8',
  },
  buttonPrimaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});

