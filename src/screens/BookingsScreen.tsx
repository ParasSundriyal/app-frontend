import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../api/client';
import { colors, radius, shadows, spacing, typography } from '../theme';

function getStatusColor(status: string): string {
  switch (status) {
    case 'confirmed': return colors.success;
    case 'used': return colors.info;
    case 'expired': return colors.neutral[500];
    case 'cancelled': return colors.error;
    default: return colors.warning;
  }
}

function getStatusIcon(status: string): string {
  switch (status) {
    case 'confirmed': return '✅';
    case 'used': return '✔️';
    case 'expired': return '⏰';
    case 'cancelled': return '❌';
    default: return '⏳';
  }
}

function getBookingTypeIcon(type: string): string {
  switch (type.toLowerCase()) {
    case 'hotel': return '🏨';
    case 'taxi': return '🚗';
    case 'parking': return '🅿️';
    default: return '📋';
  }
}

interface Booking {
  _id: string;
  bookingType: string;
  status: string;
  amount: number;
  createdAt?: string;
  parking?: {
    qrCode?: string;
    slotNumber?: string;
    vehicleNumber?: string;
    areaId?: { name?: string };
  };
}

interface HourlyPass {
  id: string;
  passId: string;
  status: string;
  amount: number;
  createdAt: string;
  qrCode?: string;
  checkpoint?: { name: string; location?: string };
  vehicleOwnerName?: string;
  vehicleNumber?: string;
  timeSlot?: { start: string; end: string };
}

export const BookingsScreen: React.FC = () => {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [passes, setPasses] = useState<HourlyPass[]>([]);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const [bookingsRes, passesRes] = await Promise.all([
        api.bookings.getAll({}),
        api.hourlyPasses.getMyPasses({}),
      ]);
      setBookings(bookingsRes.bookings ?? bookingsRes.data ?? []);
      setPasses(passesRes.passes ?? passesRes.data ?? []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load bookings.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={bookings}
      keyExtractor={(item) => item._id}
      ListHeaderComponent={
        <>
          <View style={styles.pageHeader}>
            <SafeAreaView edges={['top']} style={styles.headerTop}>
              {navigation.canGoBack() ? (
                <TouchableOpacity
                  style={styles.backBtn}
                  onPress={() => navigation.goBack()}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                >
                  <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
                </TouchableOpacity>
              ) : (
                <View style={styles.backBtnPlaceholder} />
              )}
            </SafeAreaView>
            <Text style={styles.title}>My Bookings</Text>
            <Text style={styles.subtitle}>All your reservations in one place</Text>
          </View>

          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={load}>
                <Text style={styles.retryButtonText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {loading && bookings.length === 0 ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : bookings.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📋</Text>
              <Text style={styles.emptyText}>No bookings yet</Text>
              <Text style={styles.emptySubtext}>Your reservations will appear here</Text>
            </View>
          ) : null}
        </>
      }
      renderItem={({ item }) => {
        const isParking = item.bookingType === 'parking';
        const parkingQr = isParking && item.parking?.qrCode;

        if (isParking && parkingQr) {
          return (
            <View style={styles.qrCard}>
              <View style={styles.qrCardHeader}>
                <Text style={styles.qrCardIcon}>🅿️</Text>
                <View style={styles.qrCardHeaderText}>
                  <Text style={styles.qrCardLabel}>Parking pass</Text>
                  {item.parking?.slotNumber && (
                    <Text style={styles.qrCardMeta}>Slot {item.parking.slotNumber} · {item.parking?.vehicleNumber ?? ''}</Text>
                  )}
                </View>
                <View style={[styles.statusPill, { backgroundColor: (getStatusColor(item.status)) + '20' }]}>
                  <Text style={[styles.statusPillText, { color: getStatusColor(item.status) }]}>
                    {getStatusIcon(item.status)} {item.status}
                  </Text>
                </View>
              </View>
              <Image source={{ uri: parkingQr }} style={styles.qrImage} resizeMode="contain" />
            </View>
          );
        }

        return (
          <View style={styles.card}>
            <View style={styles.cardLeft}>
              <View style={[styles.cardIconWrap, { backgroundColor: colors.primarySubtle }]}>
                <Text style={styles.cardTypeIcon}>{getBookingTypeIcon(item.bookingType)}</Text>
              </View>
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.cardTitle}>
                {item.bookingType.charAt(0).toUpperCase() + item.bookingType.slice(1)} Booking
              </Text>
              {item.createdAt ? (
                <Text style={styles.cardSubtitle}>
                  📅 {new Date(item.createdAt).toLocaleDateString()}
                </Text>
              ) : null}
              <View style={styles.cardRow}>
                <View style={[styles.statusPill, { backgroundColor: getStatusColor(item.status) + '20' }]}>
                  <Text style={[styles.statusPillText, { color: getStatusColor(item.status) }]}>
                    {getStatusIcon(item.status)} {item.status}
                  </Text>
                </View>
                <View style={[styles.statusPill, { backgroundColor: colors.successMuted }]}>
                  <Text style={[styles.statusPillText, { color: colors.success }]}>₹{item.amount}</Text>
                </View>
              </View>
            </View>
          </View>
        );
      }}
      ListFooterComponent={
        <>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>Hourly Passes</Text>
            {loading && <ActivityIndicator size="small" color={colors.primary} style={{ marginLeft: spacing.sm }} />}
          </View>

          {loading && passes.length === 0 ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : passes.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🎫</Text>
              <Text style={styles.emptyText}>No passes yet</Text>
            </View>
          ) : null}

          {passes.map((p) => (
            <View key={p.id} style={styles.passCard}>
              <View style={styles.passCardTop}>
                <View style={styles.passCardHeader}>
                  <Text style={styles.passCardId}>{p.passId}</Text>
                  <View style={[styles.statusPill, { backgroundColor: getStatusColor(p.status) + '20' }]}>
                    <Text style={[styles.statusPillText, { color: getStatusColor(p.status) }]}>
                      {getStatusIcon(p.status)} {p.status}
                    </Text>
                  </View>
                </View>
                {p.checkpoint && (
                  <Text style={styles.passCheckpoint}>📍 {p.checkpoint.name}</Text>
                )}
              </View>
              {p.qrCode ? (
                <Image source={{ uri: p.qrCode }} style={styles.qrImage} resizeMode="contain" />
              ) : (
                <View style={styles.qrPlaceholder}>
                  <Text style={styles.qrPlaceholderText}>QR not available</Text>
                </View>
              )}
            </View>
          ))}
        </>
      }
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
      }
    />
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: spacing['3xl'] },

  pageHeader: {
    backgroundColor: colors.primaryDark,
    paddingHorizontal: spacing['2xl'],
    paddingBottom: spacing['3xl'],
    marginBottom: spacing.lg,
    borderBottomLeftRadius: radius['2xl'],
    borderBottomRightRadius: radius['2xl'],
  },
  headerTop: { marginBottom: spacing.sm },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnPlaceholder: { width: 40, height: 40 },
  title: {
    fontSize: typography['2xl'],
    fontWeight: typography.extrabold,
    color: '#FFFFFF',
    marginBottom: spacing.xs,
  },
  subtitle: { fontSize: typography.sm, color: 'rgba(255,255,255,0.65)' },

  // Errors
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

  // Empty states
  emptyState: { alignItems: 'center', paddingVertical: spacing['2xl'], paddingHorizontal: spacing.lg },
  emptyIcon: { fontSize: 40, marginBottom: spacing.md },
  emptyText: { fontSize: typography.base, fontWeight: typography.semibold, color: colors.neutral[700], marginBottom: spacing.xs },
  emptySubtext: { fontSize: typography.sm, color: colors.neutral[400] },

  loadingRow: { paddingVertical: spacing.md, paddingHorizontal: spacing.lg },

  // Section headers
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  sectionAccent: { width: 4, height: 20, borderRadius: radius.full, backgroundColor: colors.saffron },
  sectionTitle: { fontSize: typography.lg, fontWeight: typography.bold, color: colors.neutral[900], flex: 1 },

  // Booking cards
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
    marginHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    ...shadows.sm,
  },
  cardLeft: { paddingTop: spacing.xs },
  cardIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTypeIcon: { fontSize: 22 },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: typography.base, fontWeight: typography.bold, color: colors.neutral[900] },
  cardSubtitle: { fontSize: typography.sm, color: colors.neutral[500], marginTop: spacing.xs },
  cardRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' },

  // Status pills
  statusPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  statusPillText: { fontSize: typography.xs, fontWeight: typography.semibold, textTransform: 'capitalize' },

  // QR Cards
  qrCard: {
    backgroundColor: colors.surface,
    borderRadius: radius['2xl'],
    padding: spacing.xl,
    marginBottom: spacing.lg,
    marginHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.md,
  },
  qrCardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
  qrCardIcon: { fontSize: 28 },
  qrCardHeaderText: { flex: 1 },
  qrCardLabel: { fontSize: typography.base, fontWeight: typography.bold, color: colors.neutral[900] },
  qrCardMeta: { fontSize: typography.sm, color: colors.neutral[500], marginTop: spacing.xs },
  qrImage: { width: '100%', height: 200, alignSelf: 'center' },
  qrPlaceholder: {
    width: '100%',
    height: 180,
    backgroundColor: colors.neutral[100],
    borderRadius: radius.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrPlaceholderText: { fontSize: typography.xs, color: colors.neutral[400] },

  // Pass Cards
  passCard: {
    backgroundColor: colors.surface,
    borderRadius: radius['2xl'],
    padding: spacing.xl,
    marginBottom: spacing.lg,
    marginHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.md,
  },
  passCardTop: { marginBottom: spacing.lg },
  passCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  passCardId: {
    fontFamily: 'monospace',
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.neutral[900],
    letterSpacing: 1,
  },
  passCheckpoint: { fontSize: typography.sm, color: colors.neutral[500] },
});
