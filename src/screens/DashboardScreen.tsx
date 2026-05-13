import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { colors, radius, shadows, spacing, touchOpacity, typography } from '../theme';

interface Hotel {
  _id: string;
  name: string;
  location: string;
  rating: number;
  pricePerNight: number;
  availableRooms: number;
}

interface Taxi {
  _id: string;
  driverName: string;
  vehicleType: string;
  vehicleNumber: string;
  seats: number;
  rating: number;
  ratePerKm: number;
  location: string;
  isAvailable: boolean;
}

interface Booking {
  _id: string;
  bookingType: string;
  status: string;
  amount: number;
}

export const DashboardScreen: React.FC = () => {
  const { user } = useAuth();
  const { t } = useI18n();
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [taxis, setTaxis] = useState<Taxi[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const [hotelsRes, taxisRes, bookingsRes] = await Promise.all([
        api.hotels.getAll({ available: true }),
        api.taxis.getAll({}),
        api.bookings.getAll({}),
      ]);
      setHotels(hotelsRes.hotels ?? hotelsRes.data ?? []);
      setTaxis(taxisRes.taxis ?? taxisRes.data ?? []);
      setBookings(bookingsRes.bookings ?? bookingsRes.data ?? []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load. Please check your connection.');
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

  const summaryCards = [
    { label: 'Hotels', value: hotels.filter((h) => h.availableRooms > 0).length, icon: '🏨', color: colors.primary, bg: colors.primarySubtle },
    { label: 'Taxis', value: taxis.filter((t) => t.isAvailable).length, icon: '🚗', color: colors.saffron, bg: colors.saffronSubtle },
    { label: 'Bookings', value: bookings.length, icon: '📋', color: colors.info, bg: colors.infoMuted },
  ];

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <>
          {/* Hero Banner */}
          <View style={styles.heroBanner}>
            <View style={styles.heroInner}>
              <Text style={styles.heroGreeting}>Namaste, {user?.name?.split(' ')[0] || 'Pilgrim'} 🙏</Text>
              <Text style={styles.heroSub}>Your Char Dham journey snapshot</Text>
            </View>
            <View style={styles.heroDecor}>
              <Text style={styles.heroDecorText}>ॐ</Text>
            </View>
          </View>

          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={load}>
                <Text style={styles.retryButtonText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Summary Cards */}
          <View style={styles.summaryRow}>
            {summaryCards.map((card) => (
              <View key={card.label} style={[styles.summaryCard, { backgroundColor: card.bg }]}>
                <Text style={styles.summaryIcon}>{card.icon}</Text>
                <Text style={[styles.summaryValue, { color: card.color }]}>{card.value}</Text>
                <Text style={styles.summaryLabel}>{card.label}</Text>
              </View>
            ))}
          </View>

          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>{t('dashboard.smart')}</Text>
          </View>
          <View style={styles.smartGrid}>
            {[
              { key: 'it', icon: '🗺️', titleKey: 'nav.itinerary', nav: 'ItineraryPlanner' },
              { key: 'live', icon: '📡', titleKey: 'nav.live', nav: 'LiveDhamDashboard' },
              { key: 'maps', icon: '🧭', titleKey: 'nav.maps', nav: 'OfflineMaps' },
              { key: 'pass', icon: '🎫', titleKey: 'nav.passes', nav: 'DhamPass' },
              { key: 'sos', icon: '🆘', titleKey: 'SOS', nav: 'SOS' },
              { key: 'eas', icon: '📱', titleKey: 'nav.eas', nav: 'EasBuildInfo' },
            ].map((item) => (
              <TouchableOpacity
                key={item.key}
                style={styles.smartTile}
                onPress={() => navigation.navigate(item.nav)}
                activeOpacity={touchOpacity}
              >
                <Text style={styles.smartTileIcon}>{item.icon}</Text>
                <Text style={styles.smartTileTitle} numberOfLines={2}>
                  {item.titleKey.includes('nav.') ? t(item.titleKey) : item.titleKey}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Featured Hotels Header */}
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>Featured hotels</Text>
          </View>

          {loading && hotels.length === 0 ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : hotels.length === 0 ? (
            <Text style={styles.emptyText}>No hotels available right now.</Text>
          ) : null}
        </>
      }
      data={hotels.slice(0, 5)}
      keyExtractor={(item) => item._id}
      renderItem={({ item }) => (
        <TouchableOpacity
          style={styles.card}
          onPress={() =>
            navigation.navigate('HotelBooking', {
              hotel: {
                id: item._id,
                name: item.name,
                location: item.location,
                pricePerNight: item.pricePerNight,
                availableRooms: item.availableRooms,
              },
            })
          }
          activeOpacity={touchOpacity}
        >
          <View style={styles.cardAccentBar} />
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>{item.name}</Text>
            <Text style={styles.cardSubtitle}>📍 {item.location}</Text>
            <View style={styles.cardRow}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>⭐ {item.rating.toFixed(1)}</Text>
              </View>
              <View style={[styles.badge, styles.badgeSaffron]}>
                <Text style={styles.badgeSaffronText}>₹{item.pricePerNight}/night</Text>
              </View>
              <View style={[styles.badge, styles.badgeMuted]}>
                <Text style={styles.badgeTextMuted}>{item.availableRooms} rooms</Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      )}
      ListFooterComponent={
        <>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionAccent, styles.sectionAccentSaffron]} />
            <Text style={styles.sectionTitle}>Taxis around you</Text>
          </View>

          {loading && taxis.length === 0 ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : taxis.length === 0 ? (
            <Text style={styles.emptyText}>No taxis available right now.</Text>
          ) : null}

          {taxis.slice(0, 5).map((taxi) => (
            <TouchableOpacity
              key={taxi._id}
              style={styles.card}
              onPress={() =>
                navigation.navigate('TaxiBooking', {
                  taxi: {
                    id: taxi._id,
                    driverName: taxi.driverName,
                    vehicleType: taxi.vehicleType,
                    vehicleNumber: taxi.vehicleNumber,
                    seats: taxi.seats,
                    rating: taxi.rating,
                    ratePerKm: taxi.ratePerKm,
                    location: taxi.location,
                  },
                })
              }
              activeOpacity={touchOpacity}
            >
              <View style={[styles.cardAccentBar, styles.cardAccentBarSaffron]} />
              <View style={styles.cardBody}>
                <Text style={styles.cardTitle}>{taxi.driverName}</Text>
                <Text style={styles.cardSubtitle}>
                  🚗 {taxi.vehicleType} · {taxi.vehicleNumber}
                </Text>
                <View style={styles.cardRow}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>⭐ {taxi.rating.toFixed(1)}</Text>
                  </View>
                  <View style={[styles.badge, styles.badgeMuted]}>
                    <Text style={styles.badgeTextMuted}>{taxi.seats} seats</Text>
                  </View>
                  <View style={[styles.badge, styles.badgeSaffron]}>
                    <Text style={styles.badgeSaffronText}>₹{taxi.ratePerKm}/km</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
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

  // Hero Banner
  heroBanner: {
    backgroundColor: colors.primaryDark,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing['2xl'],
    paddingVertical: spacing['2xl'],
    marginBottom: spacing.lg,
  },
  heroInner: { flex: 1 },
  heroGreeting: {
    fontSize: typography['2xl'],
    fontWeight: typography.extrabold,
    color: '#FFFFFF',
    marginBottom: spacing.xs,
  },
  heroSub: {
    fontSize: typography.sm,
    color: 'rgba(255,255,255,0.65)',
  },
  heroDecor: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.saffron,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.lg,
  },
  heroDecorText: {
    fontSize: 26,
    color: '#fff',
    fontWeight: typography.bold,
  },

  // Summary
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing['2xl'],
  },
  summaryCard: {
    flex: 1,
    borderRadius: radius.xl,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    ...shadows.sm,
  },
  summaryIcon: { fontSize: 22, marginBottom: spacing.xs },
  summaryValue: {
    fontSize: typography['2xl'],
    fontWeight: typography.extrabold,
  },
  summaryLabel: {
    fontSize: typography.xs,
    color: colors.neutral[500],
    marginTop: spacing.xs,
    fontWeight: typography.medium,
  },

  smartGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing['2xl'],
  },
  smartTile: {
    width: '31%',
    minWidth: 100,
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  smartTileIcon: { fontSize: 22, marginBottom: spacing.xs },
  smartTileTitle: {
    fontSize: typography.xs,
    fontWeight: typography.semibold,
    color: colors.neutral[800],
    textAlign: 'center',
  },

  // Error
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
  retryButton: {
    backgroundColor: colors.error,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  retryButtonText: { color: colors.surface, fontSize: typography.sm, fontWeight: typography.semibold },

  // Section headers
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  sectionAccent: { width: 4, height: 20, borderRadius: radius.full, backgroundColor: colors.primary },
  sectionAccentSaffron: { backgroundColor: colors.saffron },
  sectionTitle: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.neutral[900],
  },

  loadingRow: { paddingVertical: spacing.sm, paddingHorizontal: spacing.lg },
  emptyText: { fontSize: typography.sm, color: colors.neutral[500], marginBottom: spacing.sm, paddingHorizontal: spacing.lg },

  // Cards
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    marginBottom: spacing.md,
    marginHorizontal: spacing.lg,
    flexDirection: 'row',
    overflow: 'hidden',
    ...shadows.md,
  },
  cardAccentBar: { width: 4, backgroundColor: colors.primary },
  cardAccentBarSaffron: { backgroundColor: colors.saffron },
  cardBody: { flex: 1, padding: spacing.lg },
  cardTitle: {
    fontSize: typography.base,
    fontWeight: typography.bold,
    color: colors.neutral[900],
  },
  cardSubtitle: {
    fontSize: typography.sm,
    color: colors.neutral[500],
    marginTop: spacing.xs,
  },
  cardRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  badge: {
    backgroundColor: colors.primarySubtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  badgeSaffron: { backgroundColor: colors.saffronMuted },
  badgeMuted: { backgroundColor: colors.neutral[100] },
  badgeText: { fontSize: typography.xs, color: colors.primary, fontWeight: typography.semibold },
  badgeSaffronText: { fontSize: typography.xs, color: colors.saffron, fontWeight: typography.semibold },
  badgeTextMuted: { fontSize: typography.xs, color: colors.neutral[600], fontWeight: typography.medium },
});
