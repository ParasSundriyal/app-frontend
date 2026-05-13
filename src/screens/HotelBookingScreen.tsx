import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation, useRoute } from '@react-navigation/native';
import { api } from '../api/client';
import { useToast } from '../components/Toast';
import { colors, radius, shadows, spacing, touchOpacity, typography } from '../theme';

function formatDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatDateDisplay(d: Date): string {
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

type HotelParam = {
  id: string;
  name: string;
  location: string;
  pricePerNight: number;
  availableRooms: number;
};

export const HotelBookingScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { hotel } = route.params as { hotel: HotelParam };
  const { showToast } = useToast();

  const today = new Date();
  const [checkInDate, setCheckInDate] = useState(() => today);
  const [checkOutDate, setCheckOutDate] = useState(() => {
    const d = new Date(today);
    d.setDate(d.getDate() + 2);
    return d;
  });
  const [showCheckInPicker, setShowCheckInPicker] = useState(false);
  const [showCheckOutPicker, setShowCheckOutPicker] = useState(false);
  const [guests, setGuests] = useState('1');
  const [rooms, setRooms] = useState('1');
  const [submitting, setSubmitting] = useState(false);

  const nights = Math.max(
    1,
    Math.round((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24)),
  );
  const totalCost = nights * hotel.pricePerNight * Number(rooms || 1);

  const handleSubmit = async () => {
    const checkIn = formatDate(checkInDate);
    const checkOut = formatDate(checkOutDate);
    if (!guests || !rooms) {
      Alert.alert('Missing details', 'Please fill all required fields.');
      return;
    }

    const guestsNum = Number(guests);
    const roomsNum = Number(rooms);

    if (!Number.isFinite(guestsNum) || guestsNum <= 0) {
      Alert.alert('Invalid guests', 'Guests must be a positive number.');
      return;
    }
    if (!Number.isFinite(roomsNum) || roomsNum <= 0 || roomsNum > hotel.availableRooms) {
      Alert.alert('Invalid rooms', `Rooms must be between 1 and ${hotel.availableRooms}.`);
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.hotels.book({
        hotelId: hotel.id,
        checkIn,
        checkOut,
        guests: guestsNum,
        rooms: roomsNum,
      });

      if (res.success) {
        showToast('Hotel booked successfully!');
        navigation.goBack();
      } else {
        Alert.alert('Booking failed', res.message || 'Please try again in a moment.');
      }
    } catch (e: any) {
      Alert.alert('Booking failed', e?.message || 'Unexpected error occurred.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Hotel Header Card */}
        <View style={styles.headerCard}>
          <View style={styles.headerIconRow}>
            <Text style={styles.headerIcon}>🏨</Text>
            <View style={styles.headerBadge}>
              <Text style={styles.headerBadgeText}>{hotel.availableRooms} rooms left</Text>
            </View>
          </View>
          <Text style={styles.hotelName}>{hotel.name}</Text>
          <Text style={styles.hotelLocation}>📍 {hotel.location}</Text>
          <View style={styles.priceRow}>
            <Text style={styles.priceAmount}>₹{hotel.pricePerNight.toLocaleString()}</Text>
            <Text style={styles.priceUnit}>/night</Text>
          </View>
        </View>

        {/* Cost Summary */}
        {guests && rooms && (
          <View style={styles.costCard}>
            <Text style={styles.costLabel}>Estimated total</Text>
            <Text style={styles.costValue}>₹{isNaN(totalCost) ? '–' : totalCost.toLocaleString()}</Text>
            <Text style={styles.costMeta}>{nights} night{nights > 1 ? 's' : ''} · {rooms} room{Number(rooms) > 1 ? 's' : ''}</Text>
          </View>
        )}

        {/* Form */}
        <View style={styles.formCard}>
          <View style={styles.formSectionHeader}>
            <View style={styles.sectionDot} />
            <Text style={styles.formSectionTitle}>Booking details</Text>
          </View>

          <Text style={styles.label}>Check-in date</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowCheckInPicker(true)}
            activeOpacity={touchOpacity}
          >
            <Text style={styles.dateButtonIcon}>📅</Text>
            <Text style={styles.dateButtonText}>{formatDateDisplay(checkInDate)}</Text>
          </TouchableOpacity>
          {showCheckInPicker && (
            <DateTimePicker
              value={checkInDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(_, d) => {
                if (Platform.OS === 'android') setShowCheckInPicker(false);
                if (d) setCheckInDate(d);
              }}
              minimumDate={today}
            />
          )}
          {Platform.OS === 'ios' && showCheckInPicker && (
            <TouchableOpacity style={styles.dateDone} onPress={() => setShowCheckInPicker(false)}>
              <Text style={styles.dateDoneText}>Done</Text>
            </TouchableOpacity>
          )}

          <Text style={[styles.label, styles.labelSpaced]}>Check-out date</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowCheckOutPicker(true)}
            activeOpacity={touchOpacity}
          >
            <Text style={styles.dateButtonIcon}>📅</Text>
            <Text style={styles.dateButtonText}>{formatDateDisplay(checkOutDate)}</Text>
          </TouchableOpacity>
          {showCheckOutPicker && (
            <DateTimePicker
              value={checkOutDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(_, d) => {
                if (Platform.OS === 'android') setShowCheckOutPicker(false);
                if (d) setCheckOutDate(d);
              }}
              minimumDate={checkInDate}
            />
          )}
          {Platform.OS === 'ios' && showCheckOutPicker && (
            <TouchableOpacity style={styles.dateDone} onPress={() => setShowCheckOutPicker(false)}>
              <Text style={styles.dateDoneText}>Done</Text>
            </TouchableOpacity>
          )}

          <View style={styles.rowInputs}>
            <View style={styles.rowInputItem}>
              <Text style={[styles.label, styles.labelSpaced]}>Guests</Text>
              <TextInput
                value={guests}
                onChangeText={setGuests}
                keyboardType="number-pad"
                style={styles.input}
                placeholderTextColor={colors.neutral[400]}
              />
            </View>
            <View style={styles.rowInputItem}>
              <Text style={[styles.label, styles.labelSpaced]}>Rooms</Text>
              <TextInput
                value={rooms}
                onChangeText={setRooms}
                keyboardType="number-pad"
                style={styles.input}
                placeholderTextColor={colors.neutral[400]}
              />
            </View>
          </View>

          <TouchableOpacity
            style={[styles.button, submitting && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={touchOpacity}
          >
            <Text style={styles.buttonText}>
              {submitting ? 'Booking…' : '✓ Confirm booking'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing['4xl'] },

  // Header Card
  headerCard: {
    backgroundColor: colors.primaryDark,
    borderRadius: radius['2xl'],
    padding: spacing['2xl'],
    marginBottom: spacing.lg,
    ...shadows.lg,
  },
  headerIconRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md },
  headerIcon: { fontSize: 36 },
  headerBadge: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  headerBadgeText: { fontSize: typography.xs, color: '#fff', fontWeight: typography.semibold },
  hotelName: { fontSize: typography.xl, fontWeight: typography.extrabold, color: '#FFFFFF', marginBottom: spacing.xs },
  hotelLocation: { fontSize: typography.sm, color: 'rgba(255,255,255,0.75)', marginBottom: spacing.lg },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs },
  priceAmount: { fontSize: typography['2xl'], fontWeight: typography.extrabold, color: colors.saffronLight },
  priceUnit: { fontSize: typography.sm, color: 'rgba(255,255,255,0.65)' },

  // Cost summary
  costCard: {
    backgroundColor: colors.saffronSubtle,
    borderRadius: radius.xl,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing['2xl'],
    marginBottom: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.saffronMuted,
  },
  costLabel: { fontSize: typography.sm, color: colors.saffron, fontWeight: typography.semibold },
  costValue: { fontSize: typography['2xl'], fontWeight: typography.extrabold, color: colors.saffron, marginLeft: 'auto' },
  costMeta: { fontSize: typography.xs, color: colors.saffron + 'CC' },

  // Form Card
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: radius['2xl'],
    padding: spacing['2xl'],
    ...shadows.md,
  },
  formSectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xl },
  sectionDot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors.primary },
  formSectionTitle: { fontSize: typography.base, fontWeight: typography.bold, color: colors.neutral[800] },
  label: {
    fontSize: typography.sm,
    color: colors.neutral[600],
    fontWeight: typography.semibold,
    marginBottom: spacing.sm,
  },
  labelSpaced: { marginTop: spacing.lg },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: typography.base,
    backgroundColor: colors.neutral[50],
    color: colors.neutral[900],
  },
  rowInputs: { flexDirection: 'row', gap: spacing.md },
  rowInputItem: { flex: 1 },
  dateButton: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.neutral[50],
    marginBottom: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dateButtonIcon: { fontSize: 18 },
  dateButtonText: { fontSize: typography.base, color: colors.neutral[800] },
  dateDone: { alignSelf: 'flex-end', paddingVertical: spacing.sm, paddingHorizontal: spacing.md, marginBottom: spacing.sm },
  dateDoneText: { color: colors.primary, fontSize: typography.sm, fontWeight: typography.semibold },
  button: {
    marginTop: spacing['2xl'],
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    ...shadows.md,
  },
  buttonText: { color: '#FFFFFF', fontSize: typography.base, fontWeight: typography.bold },
});
