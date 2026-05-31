import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { BrutalCard } from '../components/BrutalCard';
import { DHAM_IMAGE_CROP, DHAM_IMAGES } from '../constants/dhamImages';
import { useI18n } from '../i18n/I18nContext';
import { NEO, brutalShadow } from '../theme/neoBrutal';
import { touchOpacity } from '../theme';
import { TOKENS } from '../theme/tokens';

interface Hotel {
  _id: string;
  name: string;
  location: string;
  dham?: string;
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

const DHAMS = [
  { key: 'yamunotri' as const, label: 'Yamunotri', color: NEO.sky },
  { key: 'gangotri' as const, label: 'Gangotri', color: NEO.mint },
  { key: 'kedarnath' as const, label: 'Kedarnath', color: NEO.lavender },
  { key: 'badrinath' as const, label: 'Badrinath', color: NEO.saffron },
];

type DhamKey = (typeof DHAMS)[number]['key'];

const CORE_FEATURES = [
  {
    key: 'it',
  
    emoji: '🗺️',
    titleKey: 'nav.itinerary',
    nav: 'ItineraryPlanner',
    color: NEO.mint,
  },
  {
    key: 'live',
   
    emoji: '📡',
    titleKey: 'nav.live',
    nav: 'LiveDhamDashboard',
    color: NEO.coral,
  },
  {
    key: 'maps',
   
    emoji: '🧭',
    titleKey: 'nav.maps',
    nav: 'OfflineMaps',
    color: NEO.sky,
  },
  {
    key: 'pass',
  
    emoji: '🎫',
    titleKey: 'nav.passes',
    nav: 'DhamPass',
    color: NEO.bgAlt,
  },
];

function normalize(s: string) {
  return s.trim().toLowerCase();
}

function itemMatchesDham(
  item: { location?: string; dham?: string },
  dhamKey: DhamKey,
): boolean {
  const loc = normalize(item.location || '');
  const field = normalize(item.dham || '');
  const label = DHAMS.find((d) => d.key === dhamKey)?.label.toLowerCase() || '';
  return (
    field === dhamKey ||
    field.includes(dhamKey) ||
    loc.includes(dhamKey) ||
    loc.includes(label)
  );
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
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDham, setSelectedDham] = useState<DhamKey | null>(null);

  const load = async () => {
    try {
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

  const searchSuggestions = useMemo(() => {
    const q = normalize(searchQuery);
    if (!q) return DHAMS;
    return DHAMS.filter(
      (d) => d.label.toLowerCase().includes(q) || d.key.includes(q),
    );
  }, [searchQuery]);

  const activeDham = selectedDham;
  const activeDhamLabel = DHAMS.find((d) => d.key === activeDham)?.label;

  const filteredHotels = useMemo(() => {
    if (!activeDham) return [];
    return hotels.filter((h) => itemMatchesDham(h, activeDham));
  }, [hotels, activeDham]);

  const filteredTaxis = useMemo(() => {
    if (!activeDham) return [];
    return taxis.filter((taxi) => itemMatchesDham(taxi, activeDham));
  }, [taxis, activeDham]);

  const quickStats = [
    {
      label: 'Active bookings',
      value: String(bookings.filter((b) => b.status === 'confirmed' || b.status === 'active').length),
      icon: '🎫',
      color: NEO.mint,
    },
    {
      label: selectedDham ? `${activeDhamLabel} stays` : 'Pick a dham',
      value: selectedDham ? String(filteredHotels.length) : '—',
      icon: '🏨',
      color: NEO.sky,
    },
    {
      label: selectedDham ? `${activeDhamLabel} rides` : 'Road status',
      value: selectedDham
        ? String(filteredTaxis.filter((x) => x.isAvailable).length)
        : taxis.some((x) => !x.isAvailable)
          ? 'Watch'
          : 'OK',
      icon: selectedDham ? '🚗' : '🌤️',
      color: NEO.bgAlt,
    },
  ];

  const selectDham = (key: DhamKey) => {
    const d = DHAMS.find((x) => x.key === key);
    setSelectedDham(key);
    setSearchQuery(d?.label ?? key);
  };

  const clearDham = () => {
    setSelectedDham(null);
    setSearchQuery('');
  };

  const renderHotelCard = (item: Hotel) => (
    <TouchableOpacity
      key={item._id}
      activeOpacity={touchOpacity}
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
    >
      <BrutalCard style={styles.listCard} color={NEO.white}>
        <View style={styles.listCardRow}>
          <View style={[styles.listIconWrap, { backgroundColor: NEO.mint }]}>
            <Text style={styles.listEmoji}>🏨</Text>
          </View>
          <View style={styles.listBody}>
            <Text style={styles.listTitle}>{item.name}</Text>
            <Text style={styles.listSub}>📍 {item.location}</Text>
            <View style={styles.badgeRow}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>⭐ {item.rating.toFixed(1)}</Text>
              </View>
              <View style={[styles.badge, { backgroundColor: NEO.bgAlt }]}>
                <Text style={styles.badgeText}>₹{item.pricePerNight}/night</Text>
              </View>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={22} color={NEO.ink} />
        </View>
      </BrutalCard>
    </TouchableOpacity>
  );

  const renderTaxiCard = (taxi: Taxi) => (
    <TouchableOpacity
      key={taxi._id}
      activeOpacity={touchOpacity}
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
    >
      <BrutalCard style={styles.listCard} color={NEO.white}>
        <View style={styles.listCardRow}>
          <View style={[styles.listIconWrap, { backgroundColor: NEO.sky }]}>
            <Text style={styles.listEmoji}>🚗</Text>
          </View>
          <View style={styles.listBody}>
            <Text style={styles.listTitle}>{taxi.driverName}</Text>
            <Text style={styles.listSub}>
              {taxi.vehicleType} · {taxi.vehicleNumber}
            </Text>
            <View style={styles.badgeRow}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>⭐ {taxi.rating.toFixed(1)}</Text>
              </View>
              <View style={[styles.badge, { backgroundColor: NEO.peach }]}>
                <Text style={styles.badgeText}>₹{taxi.ratePerKm}/km</Text>
              </View>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={22} color={NEO.ink} />
        </View>
      </BrutalCard>
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={[NEO.ink]}
          tintColor={NEO.ink}
        />
      }
    >
      <BrutalCard color={NEO.bgAlt} style={styles.heroCard}>
        <View style={styles.heroRow}>
          <View style={styles.heroText}>
            <Text style={styles.heroGreeting}>
              Namaste, {user?.name?.split(' ')[0] || 'Pilgrim'}!
            </Text>
            <Text style={styles.heroSub}>Char Dham · Smart Yatra</Text>
          </View>
          <View style={styles.omBadge}>
            <Text style={styles.omText}>ॐ</Text>
          </View>
        </View>
      </BrutalCard>

      {error ? (
        <BrutalCard color={NEO.coral} style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={load}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </BrutalCard>
      ) : null}

      <Text style={styles.sectionLabel}>WHERE ARE YOU HEADED?</Text>

      <BrutalCard style={styles.searchCard}>
        <View style={styles.searchRow}>
          <Ionicons name="search" size={24} color={NEO.ink} />
          <TextInput
            style={styles.searchInput}
            placeholder="Which dham to proceed?"
            placeholderTextColor={NEO.textHint}
            value={searchQuery}
            onChangeText={(text) => {
              setSearchQuery(text);
              if (selectedDham) {
                const match = DHAMS.find(
                  (d) => d.label.toLowerCase() === text.trim().toLowerCase(),
                );
                if (!match) setSelectedDham(null);
              }
            }}
            returnKeyType="search"
            autoCorrect={false}
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity onPress={clearDham} hitSlop={12}>
              <Ionicons name="close-circle" size={24} color={NEO.ink} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.dhamGrid}>
          {(selectedDham ? DHAMS.filter((d) => d.key === selectedDham) : searchSuggestions).map(
            (d) => {
              const selected = selectedDham === d.key;
              return (
                <TouchableOpacity
                  key={d.key}
                  style={[
                    styles.dhamTile,
                    { backgroundColor: d.color },
                    selected && styles.dhamTileSelected,
                  ]}
                  onPress={() => selectDham(d.key)}
                  activeOpacity={touchOpacity}
                >
                  <View style={styles.dhamImageWrap}>
                    <Image
                      source={DHAM_IMAGES[d.key]}
                      style={[styles.dhamImage, DHAM_IMAGE_CROP[d.key]]}
                      resizeMode="cover"
                    />
                  </View>
                  <Text style={styles.dhamLabel}>{d.label}</Text>
                </TouchableOpacity>
              );
            },
          )}
        </View>

        {!selectedDham ? (
          <Text style={styles.dhamHint}>Tap a shrine photo to see stays & taxis</Text>
        ) : (
          <TouchableOpacity style={styles.clearBtn} onPress={clearDham}>
            <Text style={styles.clearBtnText}>✕ Change dham</Text>
          </TouchableOpacity>
        )}
      </BrutalCard>

      {selectedDham ? (
        <View style={styles.resultsBlock}>
          {loading ? (
            <ActivityIndicator color={NEO.ink} style={styles.loader} />
          ) : (
            <>
              <Text style={styles.sectionLabel}>HOTELS · {activeDhamLabel?.toUpperCase()}</Text>
              {filteredHotels.length === 0 ? (
                <BrutalCard color={NEO.lavender}>
                  <Text style={styles.emptyText}>No hotels listed for {activeDhamLabel} yet.</Text>
                </BrutalCard>
              ) : (
                filteredHotels.map(renderHotelCard)
              )}

              <Text style={[styles.sectionLabel, styles.sectionSpaced]}>
                TAXIS · {activeDhamLabel?.toUpperCase()}
              </Text>
              {filteredTaxis.length === 0 ? (
                <BrutalCard color={NEO.lavender}>
                  <Text style={styles.emptyText}>No taxis listed for {activeDhamLabel} yet.</Text>
                </BrutalCard>
              ) : (
                filteredTaxis.map(renderTaxiCard)
              )}
            </>
          )}
        </View>
      ) : null}

      <Text style={styles.sectionLabel}>QUICK STATS</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.statsRow}
      >
        {quickStats.map((s) => (
          <BrutalCard key={s.label} style={styles.statCard} color={s.color}>
            <Text style={styles.statIcon}>{s.icon}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
            <Text style={styles.statValue}>{s.value}</Text>
          </BrutalCard>
        ))}
      </ScrollView>

      <Text style={styles.sectionLabel}>{t('dashboard.smart').toUpperCase()}</Text>

      <View style={styles.featureGrid}>
        {CORE_FEATURES.map((item) => {
          const title = t(item.titleKey);
          return (
            <TouchableOpacity
              key={item.key}
              style={styles.featureBox}
              onPress={() => navigation.navigate(item.nav)}
              activeOpacity={touchOpacity}
            >
              <BrutalCard color={item.color} style={styles.featureCardInner} shadowSm>
                <Ionicons name={item.icon} size={32} color={NEO.ink} />
                <Text style={styles.featureEmoji}>{item.emoji}</Text>
                <Text style={styles.featureTitle} numberOfLines={2}>
                  {title}
                </Text>
              </BrutalCard>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        style={styles.sosWrap}
        onPress={() => navigation.navigate('SOS')}
        activeOpacity={touchOpacity}
      >
        <View style={[styles.sosCard, brutalShadow(6)]}>
          <View style={styles.sosLeft}>
            
            <View>
              <Text style={styles.sosTitle}>EMERGENCY SOS</Text>
              <Text style={styles.sosSub}>
                One-tap help · share location · helpline numbers
              </Text>
            </View>
          </View>
          <Ionicons name="arrow-forward-circle" size={40} color={NEO.white} />
        </View>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: NEO.bg },
  content: {
    paddingHorizontal: TOKENS.spacing.lg,
    paddingTop: TOKENS.spacing.md,
    paddingBottom: TOKENS.spacing.xxl,
  },
  heroCard: { marginBottom: TOKENS.spacing.lg },
  heroRow: { flexDirection: 'row', alignItems: 'center' },
  heroText: { flex: 1 },
  heroGreeting: {
    fontSize: TOKENS.font.xl,
    fontWeight: '900',
    color: NEO.ink,
  },
  heroSub: {
    fontSize: TOKENS.font.sm,
    fontWeight: '700',
    color: NEO.textSub,
    marginTop: 4,
  },
  omBadge: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: NEO.white,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    alignItems: 'center',
    justifyContent: 'center',
    ...brutalShadow(3),
  },
  omText: { fontSize: 22, fontWeight: '900', color: NEO.ink },

  errorCard: { marginBottom: TOKENS.spacing.md, flexDirection: 'row', alignItems: 'center', gap: 12 },
  errorText: { flex: 1, color: NEO.ink, fontSize: TOKENS.font.sm, fontWeight: '700' },
  retryBtn: {
    backgroundColor: NEO.ink,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: NEO.ink,
  },
  retryText: { color: NEO.white, fontWeight: '800', fontSize: TOKENS.font.sm },

  sectionLabel: {
    fontSize: TOKENS.font.sm,
    fontWeight: '900',
    color: NEO.ink,
    letterSpacing: 0.8,
    marginBottom: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.md,
  },
  sectionSpaced: { marginTop: TOKENS.spacing.lg },

  searchCard: { marginBottom: TOKENS.spacing.sm },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    marginBottom: TOKENS.spacing.md,
  },
  searchInput: {
    flex: 1,
    fontSize: TOKENS.font.md,
    fontWeight: '600',
    color: NEO.ink,
    paddingVertical: 4,
  },
  dhamGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
  },
  dhamTile: {
    width: '48%',
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    borderRadius: NEO.radius,
    overflow: 'hidden',
    ...brutalShadow(4),
  },
  dhamTileSelected: {
    borderWidth: 4,
    transform: [{ scale: 0.98 }],
  },
  dhamImage: {
    width: '100%',
    height: 88,
    backgroundColor: NEO.lavender,
  },
  dhamLabel: {
    fontSize: TOKENS.font.sm,
    fontWeight: '900',
    color: NEO.ink,
    textAlign: 'center',
    paddingVertical: 8,
    backgroundColor: NEO.white,
    borderTopWidth: NEO.borderWidth,
    borderTopColor: NEO.ink,
  },
  dhamHint: {
    marginTop: TOKENS.spacing.sm,
    fontSize: TOKENS.font.xs,
    fontWeight: '600',
    color: NEO.textSub,
    textAlign: 'center',
  },
  clearBtn: {
    marginTop: TOKENS.spacing.md,
    alignSelf: 'center',
    backgroundColor: NEO.ink,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  clearBtnText: { color: NEO.white, fontWeight: '800', fontSize: TOKENS.font.sm },

  hintCard: { marginBottom: TOKENS.spacing.sm },
  hintText: { fontSize: TOKENS.font.sm, fontWeight: '700', color: NEO.ink, lineHeight: 20 },

  resultsBlock: { marginBottom: TOKENS.spacing.sm },
  loader: { marginVertical: TOKENS.spacing.lg },
  emptyText: { fontSize: TOKENS.font.sm, fontWeight: '700', color: NEO.ink, textAlign: 'center' },

  listCard: { marginBottom: TOKENS.spacing.sm },
  listCardRow: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.md },
  listIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: NEO.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listEmoji: { fontSize: 26 },
  listBody: { flex: 1 },
  listTitle: { fontSize: TOKENS.font.md, fontWeight: '800', color: NEO.ink },
  listSub: { fontSize: TOKENS.font.sm, fontWeight: '600', color: NEO.textSub, marginTop: 2 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  badge: {
    backgroundColor: NEO.white,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: NEO.ink,
  },
  badgeText: { fontSize: 11, fontWeight: '800', color: NEO.ink },

  statsRow: { gap: TOKENS.spacing.sm, paddingBottom: TOKENS.spacing.xs },
  statCard: { width: 140, marginRight: 4 },
  statIcon: { fontSize: 24, marginBottom: 4 },
  statLabel: { fontSize: TOKENS.font.xs, fontWeight: '700', color: NEO.textSub },
  statValue: { fontSize: TOKENS.font.lg, fontWeight: '900', color: NEO.ink, marginTop: 4 },

  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  featureBox: {
    width: '48%',
  },
  featureCardInner: {
    minHeight: 120,
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  featureEmoji: { fontSize: 28, marginVertical: 4 },
  featureTitle: {
    fontSize: TOKENS.font.sm,
    fontWeight: '900',
    color: NEO.ink,
  },

  sosWrap: { marginTop: 12, marginBottom: 8 },
  sosCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: NEO.coral,
    borderWidth: NEO.borderWidth,
    borderColor: NEO.ink,
    borderRadius: NEO.radius,
    padding: TOKENS.spacing.lg,
    minHeight: 100,
  },
  sosLeft: { flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 },
  sosEmoji: { fontSize: 44 },
  sosTitle: {
    fontSize: TOKENS.font.lg,
    fontWeight: '900',
    color: NEO.white,
    letterSpacing: 0.5,
  },
  sosSub: {
    fontSize: TOKENS.font.xs,
    fontWeight: '700',
    color: NEO.white,
    marginTop: 4,
    opacity: 0.95,
    maxWidth: 220,
  },
});
