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

function formatDateTime(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day}T${h}:${min}`;
}

type TaxiParam = {
  id: string;
  driverName: string;
  vehicleType: string;
  vehicleNumber: string;
  seats: number;
  rating: number;
  ratePerKm: number;
  location: string;
};

export const TaxiBookingScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { taxi } = route.params as { taxi: TaxiParam };
  const { showToast } = useToast();

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(8, 30, 0, 0);
  const [pickupDateTime, setPickupDateTime] = useState(() => tomorrow);
  const [showPickupPicker, setShowPickupPicker] = useState(false);
  const [pickupLocation, setPickupLocation] = useState('');
  const [dropoffLocation, setDropoffLocation] = useState('');
  const [distance, setDistance] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    const pickupTime = formatDateTime(pickupDateTime);
    if (!pickupLocation || !dropoffLocation || !distance) {
      Alert.alert('Missing details', 'Please fill all required fields.');
      return;
    }

    const distanceNum = Number(distance);
    if (!Number.isFinite(distanceNum) || distanceNum <= 0) {
      Alert.alert('Invalid distance', 'Distance must be a positive number in kilometers.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.taxis.book({
        taxiId: taxi.id,
        pickupLocation,
        dropoffLocation,
        pickupTime,
        distance: distanceNum,
      });

      if (res.success) {
        showToast('Ride booked successfully!');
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

  const estimatedFare =
    distance && Number(distance) > 0
      ? (Number(distance) * taxi.ratePerKm).toFixed(0)
      : '';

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
        {/* Driver Header Card */}
        <View style={styles.headerCard}>
          <View style={styles.headerTop}>
            <Text style={styles.headerIcon}>🚗</Text>
            <View style={styles.ratingBadge}>
              <Text style={styles.ratingText}>⭐ {taxi.rating.toFixed(1)}</Text>
            </View>
          </View>
          <Text style={styles.driverName}>{taxi.driverName}</Text>
          <Text style={styles.vehicleMeta}>
            {taxi.vehicleType} · {taxi.vehicleNumber} · {taxi.seats} seats
          </Text>
          <Text style={styles.vehicleLocation}>📍 {taxi.location}</Text>
          <View style={styles.rateRow}>
            <Text style={styles.rateAmount}>₹{taxi.ratePerKm}</Text>
            <Text style={styles.rateUnit}>/km</Text>
          </View>
        </View>

        {/* Fare Estimate */}
        {estimatedFare ? (
          <View style={styles.fareCard}>
            <Text style={styles.fareLabel}>Estimated fare</Text>
            <Text style={styles.fareValue}>₹{estimatedFare}</Text>
            <Text style={styles.fareMeta}>for {distance} km at ₹{taxi.ratePerKm}/km</Text>
          </View>
        ) : null}

        {/* Form */}
        <View style={styles.formCard}>
          <View style={styles.formSectionHeader}>
            <View style={styles.sectionDot} />
            <Text style={styles.formSectionTitle}>Ride details</Text>
          </View>

          <Text style={styles.label}>Pickup location</Text>
          <TextInput
            value={pickupLocation}
            onChangeText={setPickupLocation}
            placeholder="Hotel / landmark name"
            placeholderTextColor={colors.neutral[400]}
            style={styles.input}
          />

          <Text style={[styles.label, styles.labelSpaced]}>Drop-off location</Text>
          <TextInput
            value={dropoffLocation}
            onChangeText={setDropoffLocation}
            placeholder="Temple / town / landmark"
            placeholderTextColor={colors.neutral[400]}
            style={styles.input}
          />

          <Text style={[styles.label, styles.labelSpaced]}>Pickup date & time</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowPickupPicker(true)}
            activeOpacity={touchOpacity}
          >
            <Text style={styles.dateButtonIcon}>🕐</Text>
            <Text style={styles.dateButtonText}>
              {pickupDateTime.toLocaleString(undefined, {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </Text>
          </TouchableOpacity>
          {showPickupPicker && (
            <DateTimePicker
              value={pickupDateTime}
              mode="datetime"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(_, d) => {
                if (Platform.OS === 'android') setShowPickupPicker(false);
                if (d) setPickupDateTime(d);
              }}
              minimumDate={new Date()}
            />
          )}
          {Platform.OS === 'ios' && showPickupPicker && (
            <TouchableOpacity style={styles.dateDone} onPress={() => setShowPickupPicker(false)}>
              <Text style={styles.dateDoneText}>Done</Text>
            </TouchableOpacity>
          )}

          <Text style={[styles.label, styles.labelSpaced]}>Distance (km)</Text>
          <TextInput
            value={distance}
            onChangeText={setDistance}
            keyboardType="decimal-pad"
            placeholder="e.g. 16"
            placeholderTextColor={colors.neutral[400]}
            style={styles.input}
          />

          <TouchableOpacity
            style={[styles.button, submitting && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={touchOpacity}
          >
            <Text style={styles.buttonText}>
              {submitting ? 'Booking…' : '✓ Confirm ride'}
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
    backgroundColor: colors.neutral[800],
    borderRadius: radius['2xl'],
    padding: spacing['2xl'],
    marginBottom: spacing.lg,
    ...shadows.lg,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md },
  headerIcon: { fontSize: 36 },
  ratingBadge: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  ratingText: { fontSize: typography.sm, color: '#fff', fontWeight: typography.semibold },
  driverName: { fontSize: typography.xl, fontWeight: typography.extrabold, color: '#FFFFFF', marginBottom: spacing.xs },
  vehicleMeta: { fontSize: typography.sm, color: 'rgba(255,255,255,0.65)', marginBottom: spacing.xs },
  vehicleLocation: { fontSize: typography.sm, color: 'rgba(255,255,255,0.65)', marginBottom: spacing.lg },
  rateRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs },
  rateAmount: { fontSize: typography['2xl'], fontWeight: typography.extrabold, color: colors.saffronLight },
  rateUnit: { fontSize: typography.sm, color: 'rgba(255,255,255,0.65)' },

  // Fare estimate
  fareCard: {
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
  fareLabel: { fontSize: typography.sm, color: colors.saffron, fontWeight: typography.semibold },
  fareValue: { fontSize: typography['2xl'], fontWeight: typography.extrabold, color: colors.saffron, marginLeft: 'auto' },
  fareMeta: { fontSize: typography.xs, color: colors.saffron + 'BB', textAlign: 'right' },

  // Form
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: radius['2xl'],
    padding: spacing['2xl'],
    ...shadows.md,
  },
  formSectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xl },
  sectionDot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors.saffron },
  formSectionTitle: { fontSize: typography.base, fontWeight: typography.bold, color: colors.neutral[800] },
  label: { fontSize: typography.sm, color: colors.neutral[600], fontWeight: typography.semibold, marginBottom: spacing.sm },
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
    backgroundColor: colors.saffron,
    borderRadius: radius.xl,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    ...shadows.md,
  },
  buttonText: { color: '#FFFFFF', fontSize: typography.base, fontWeight: typography.bold },
});
