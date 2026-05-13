import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { itineraryAPI } from '../../services/itineraryAPI';
import { colors, radius, spacing, typography } from '../../theme';
import { DayCard, DayCardData } from './DayCard';
import { NearbyPlacesCard } from './NearbyPlacesCard';

const OFFLINE_KEY = 'chardham_itinerary_offline';

const DISPLAY_TO_KEY: Record<string, string> = {
  Yamunotri: 'yamunotri',
  Gangotri: 'gangotri',
  Kedarnath: 'kedarnath',
  Badrinath: 'badrinath',
};

type Facilities = Record<
  string,
  {
    hotels: Array<Record<string, unknown>>;
    parking: Array<Record<string, unknown>>;
    checkpoints: Array<Record<string, unknown>>;
    taxis?: Array<Record<string, unknown>>;
    nearbyAttractions?: Array<{ name: string; distance?: number; type?: string; description?: string }>;
    alternatives?: Array<{ name: string; distance?: number; description?: string }>;
    crowdLevel?: string;
  }
>;

type RootStackParamList = {
  ItineraryPlanner: { prefill?: Record<string, unknown> } | undefined;
  ItineraryResult: {
    result: Record<string, unknown>;
    itineraryId?: string;
    inputParams?: Record<string, unknown>;
  };
  HotelBooking: { hotel: { id: string; name: string; location: string; pricePerNight: number; availableRooms: number } };
  Parking: undefined;
  OfflineMaps:
    | {
        initialDham?: string;
        autoSelectRoute?: string;
        focusCoords?: { lat: number; lng: number };
        zoom?: number;
      }
    | undefined;
};

const TABS = ['Itinerary', 'Hotels', 'Parking', 'Entry Points'] as const;

export const ItineraryResultScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ItineraryResult'>>();
  const { result: raw, itineraryId, inputParams } = route.params || {};
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState(0);

  const result = raw as {
    pilgrimName?: string;
    totalDays?: number;
    totalCostPerPerson?: number;
    summary?: string;
    alerts?: string[];
    healthWarnings?: string[];
    weatherSummary?: string;
    days?: DayCardData[];
    facilitiesPerDham?: Facilities;
    selectedDhams?: string[];
    closedDhamWarnings?: string[];
  };

  const facilities = result.facilitiesPerDham || {};
  const dhamKeys = useMemo(() => {
    const s = new Set<string>();
    (result.selectedDhams || []).forEach((d) => s.add(String(d).toLowerCase()));
    Object.keys(facilities).forEach((k) => s.add(k));
    return [...s].filter(Boolean);
  }, [result.selectedDhams, facilities]);

  const handleSaveOffline = useCallback(async () => {
    setSaving(true);
    try {
      const mine = await itineraryAPI.mine();
      await AsyncStorage.setItem(OFFLINE_KEY, JSON.stringify(mine));
      Alert.alert('Saved', 'Itinerary synced and stored on this device for offline viewing.');
    } catch (e: any) {
      await AsyncStorage.setItem(
        OFFLINE_KEY,
        JSON.stringify({ result: raw, itineraryId, offlineOnly: true }),
      );
      Alert.alert('Saved locally', e?.message || 'Could not reach server; saved on device only.');
    } finally {
      setSaving(false);
    }
  }, [raw, itineraryId]);

  const handleShare = async () => {
    const lines = [
      `Char Dham Yatra — ${result.pilgrimName || 'Pilgrim'}`,
      result.summary || '',
      `Total days: ${result.totalDays} · Est. ₹${result.totalCostPerPerson?.toLocaleString('en-IN')}/person`,
      ...(result.alerts || []).map((a) => `• ${a}`),
    ];
    try {
      await Share.share({ message: lines.join('\n\n') });
    } catch {
      /* ignore */
    }
  };

  if (!result?.days?.length) {
    return (
      <View style={styles.centered}>
        <Text>No itinerary data.</Text>
        <TouchableOpacity style={styles.btn} onPress={() => navigation.goBack()}>
          <Text style={styles.btnText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const vehicleType = (inputParams as { vehicleType?: string } | undefined)?.vehicleType || 'car';

  const renderItinerary = () => (
    <ScrollView style={styles.tabScroll} contentContainerStyle={styles.tabContent}>
      {(result.closedDhamWarnings || []).map((w, i) => (
        <View key={`c-${i}`} style={styles.alertBanner}>
          <Text style={styles.alertText}>ℹ️ {w}</Text>
        </View>
      ))}
      {(result.alerts || []).map((a, i) => (
        <View key={i} style={styles.alertBanner}>
          <Text style={styles.alertText}>⚠️ {a}</Text>
        </View>
      ))}
      {(result.healthWarnings || []).map((h, i) => (
        <View key={`h-${i}`} style={styles.healthBanner}>
          <Text style={styles.healthText}>🏥 {h}</Text>
        </View>
      ))}
      {result.days!.map((d, idx) => {
        const dk = d.dham ? DISPLAY_TO_KEY[d.dham] || String(d.dham).toLowerCase() : null;
        const fac = dk ? facilities[dk] : undefined;
        return (
          <View key={idx} style={{ marginBottom: spacing.md }}>
            <DayCard data={d} />
            {dk ? (
              <TouchableOpacity
                style={styles.mapBtn}
                onPress={() =>
                  navigation.navigate('OfflineMaps', {
                    initialDham: dk,
                    autoSelectRoute: `${dk}_main`,
                  })
                }
              >
                <Text style={styles.mapBtnText}>View on map</Text>
              </TouchableOpacity>
            ) : null}
            <NearbyPlacesCard
              dham={d.dham}
              crowdLevel={d.crowdLevel}
              nearbyAttractions={fac?.nearbyAttractions}
              alternatives={fac?.alternatives}
            />
          </View>
        );
      })}
    </ScrollView>
  );

  const renderHotels = () => (
    <ScrollView style={styles.tabScroll} contentContainerStyle={styles.tabContent}>
      {dhamKeys.map((dk) => {
        const list = facilities[dk]?.hotels || [];
        const title = dk.charAt(0).toUpperCase() + dk.slice(1);
        return (
          <View key={dk} style={styles.section}>
            <Text style={styles.sectionTitle}>{title}</Text>
            {list.length === 0 ? (
              <Text style={styles.empty}>No matching stays in database for this tier.</Text>
            ) : null}
            {list.map((h) => {
                const hotel = h as Record<string, any>;
                return (
                  <View key={String(hotel._id)} style={styles.hotelCard}>
                    <Text style={styles.hotelName}>{hotel.name}</Text>
                    <View style={styles.row}>
                      <Text style={styles.badge}>{hotel.type}</Text>
                      {hotel.isGMVN ? <Text style={styles.badgeG}>GMVN</Text> : null}
                    </View>
                    <Text style={styles.price}>
                      ₹{Number(hotel.pricePerNight).toLocaleString('en-IN')}/night ·{' '}
                      {hotel.distanceFromTemple} km from temple
                    </Text>
                    <Text style={styles.rating}>Rating: {Number(hotel.rating).toFixed(1)} ★</Text>
                    <Text style={styles.amen}>
                      {(hotel.amenities || []).slice(0, 3).join(' · ')}
                      {(hotel.amenities || []).length > 3
                        ? ` · +${(hotel.amenities || []).length - 3} more`
                        : ''}
                    </Text>
                    {hotel.contactPhone ? (
                      <TouchableOpacity onPress={() => Linking.openURL(`tel:${hotel.contactPhone}`)}>
                        <Text style={styles.phone}>📞 {hotel.contactPhone}</Text>
                      </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity
                      style={styles.bookBtn}
                      onPress={() =>
                        navigation.navigate('HotelBooking', {
                          hotel: {
                            id: String(hotel._id),
                            name: String(hotel.name),
                            location: hotel.locationName || title,
                            pricePerNight: Number(hotel.pricePerNight),
                            availableRooms: 20,
                          },
                        })
                      }
                    >
                      <Text style={styles.bookBtnText}>Book now</Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            {(facilities[dk]?.taxis || []).length ? (
              <Text style={styles.subHead}>Local taxis (sample)</Text>
            ) : null}
            {(facilities[dk]?.taxis || []).map((t) => {
              const tx = t as Record<string, any>;
              return (
                <View key={String(tx._id)} style={styles.taxiRow}>
                  <Text style={styles.taxiName}>
                    {tx.driverName} · {tx.vehicleType}
                  </Text>
                  <Text style={styles.taxiMeta}>
                    ₹{tx.ratePerKm}/km · ★{tx.rating} · {tx.driverPhone}
                  </Text>
                </View>
              );
            })}
          </View>
        );
      })}
    </ScrollView>
  );

  const slotPct = (avail: number, tot: number) => {
    if (!tot) return 0;
    return avail / tot;
  };

  const slotColor = (a: number, t: number) => {
    const p = slotPct(a, t);
    if (p > 0.5) return '#16a34a';
    if (p >= 0.2) return '#d97706';
    return colors.error;
  };

  const renderParking = () => (
    <ScrollView style={styles.tabScroll} contentContainerStyle={styles.tabContent}>
      <Text style={styles.banner}>
        Kedarnath: Sonprayag is the mandatory last parking point. No private vehicles beyond Sonprayag
        to Gaurikund — use government shared jeeps.
      </Text>
      {dhamKeys.map((dk) => {
        const list = facilities[dk]?.parking || [];
        const title = dk.charAt(0).toUpperCase() + dk.slice(1);
        return (
          <View key={dk} style={styles.section}>
            <Text style={styles.sectionTitle}>{title}</Text>
            {dk === 'kedarnath' ? (
              <Text style={styles.kedBanner}>
                Sonprayag is the mandatory last parking point for Kedarnath. No private vehicles beyond
                this point.
              </Text>
            ) : null}
            {list.length === 0 ? (
              <Text style={styles.empty}>
                {(inputParams as { vehicleType?: string })?.vehicleType === 'none'
                  ? 'Vehicle set to none — enable a vehicle type on the form to see slots.'
                  : 'No parking inventory for this dham / vehicle filter.'}
              </Text>
            ) : (
              list.map((p) => {
                const lot = p as Record<string, any>;
                const st = lot.slotTypes || {};
                const types = ['bike', 'car', 'suv', 'bus'] as const;
                return (
                  <View key={String(lot._id)} style={styles.parkCard}>
                    <Text style={styles.parkTitle}>{lot.locationName}</Text>
                    {lot.checkpointName ? (
                      <Text style={styles.parkSub}>{lot.checkpointName}</Text>
                    ) : null}
                    <Text style={styles.parkMeta}>{lot.distanceFromTemple} km from temple</Text>
                    <View style={styles.slotGrid}>
                      {types.map((t) => {
                        const cell = st[t] || { total: 0, available: 0 };
                        const hi = vehicleType === t;
                        return (
                          <View
                            key={t}
                            style={[styles.slotCell, hi && styles.slotCellHi]}
                          >
                            <Text style={styles.slotLabel}>{t.toUpperCase()}</Text>
                            <Text style={[styles.slotNums, { color: slotColor(cell.available, cell.total) }]}>
                              {cell.available}/{cell.total}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                    <Text style={styles.price}>From ₹{lot.pricePerDay}/day</Text>
                    <Text style={styles.amen}>{(lot.facilities || []).join(' · ')}</Text>
                    <Text style={styles.hours}>
                      {lot.openingTime} – {lot.closingTime}
                    </Text>
                    <TouchableOpacity style={styles.bookBtn} onPress={() => navigation.navigate('Parking')}>
                      <Text style={styles.bookBtnText}>Book slot</Text>
                    </TouchableOpacity>
                  </View>
                );
              })
            )}
          </View>
        );
      })}
    </ScrollView>
  );

  const renderCheckpoints = () => (
    <ScrollView style={styles.tabScroll} contentContainerStyle={styles.tabContent}>
      <Text style={styles.banner}>
        Carry your Dham Pass QR at all entry checkpoints — scanning is mandatory where indicated.
      </Text>
      {dhamKeys.map((dk) => {
        const list = facilities[dk]?.checkpoints || [];
        const title = dk.charAt(0).toUpperCase() + dk.slice(1);
        return (
          <View key={dk} style={styles.section}>
            <Text style={styles.sectionTitle}>{title}</Text>
            {list.length === 0 ? (
              <Text style={styles.empty}>No checkpoint records for this dham.</Text>
            ) : (
              list.map((c) => {
                const cp = c as Record<string, any>;
                const lat = cp.coordinates?.lat;
                const lng = cp.coordinates?.lng;
                return (
                  <View key={String(cp._id)} style={styles.cpCard}>
                    <Text style={styles.cpName}>{cp.name}</Text>
                    <Text style={styles.badge}>{cp.type}</Text>
                    <Text style={styles.parkMeta}>{cp.distanceFromTemple} km from temple</Text>
                    <Text style={styles.desc}>{cp.description}</Text>
                    <Text style={styles.coords}>
                      {lat != null && lng != null ? `${lat.toFixed(5)}, ${lng.toFixed(5)}` : ''}
                    </Text>
                    {lat != null && lng != null ? (
                      <TouchableOpacity
                        style={styles.mapBtn}
                        onPress={() =>
                          navigation.navigate('OfflineMaps', {
                            focusCoords: { lat, lng },
                            zoom: 15,
                          })
                        }
                      >
                        <Text style={styles.mapBtnText}>View on map</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                );
              })
            )}
          </View>
        );
      })}
    </ScrollView>
  );

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.h1}>{result.pilgrimName || 'Pilgrim'}</Text>
        <Text style={styles.h2}>Your Chardham plan</Text>
        <View style={styles.badges}>
          <View style={styles.badgePill}>
            <Text style={styles.badgePillText}>{result.totalDays} days</Text>
          </View>
          <View style={[styles.badgePill, styles.badgeCost]}>
            <Text style={styles.badgePillText}>
              ₹{result.totalCostPerPerson?.toLocaleString('en-IN')}/person
            </Text>
          </View>
        </View>
        {result.weatherSummary ? (
          <Text style={styles.weatherLine}>🌤️ {result.weatherSummary}</Text>
        ) : null}
        {result.summary ? <Text style={styles.summaryLine}>{result.summary}</Text> : null}
      </View>

      <View style={styles.tabBar}>
        {TABS.map((label, i) => (
          <TouchableOpacity
            key={label}
            style={[styles.tabBtn, tab === i && styles.tabBtnOn]}
            onPress={() => setTab(i)}
          >
            <Text style={[styles.tabTxt, tab === i && styles.tabTxtOn]} numberOfLines={1}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 0 ? renderItinerary() : null}
      {tab === 1 ? renderHotels() : null}
      {tab === 2 ? renderParking() : null}
      {tab === 3 ? renderCheckpoints() : null}

      <View style={styles.footer}>
        <TouchableOpacity style={styles.outline} onPress={handleShare}>
          <Text style={styles.outlineText}>Share</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.primary} onPress={handleSaveOffline} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Save offline</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  btn: { marginTop: spacing.md, padding: spacing.md, backgroundColor: colors.primary, borderRadius: radius.lg },
  btnText: { color: '#fff', fontWeight: '700' },
  header: { padding: spacing.lg, paddingBottom: spacing.sm },
  h1: { fontSize: typography['2xl'], fontWeight: '800' },
  h2: { fontSize: typography.sm, color: colors.neutral[600], marginTop: 4 },
  badges: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  badgePill: {
    backgroundColor: colors.neutral[100],
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  badgeCost: { backgroundColor: colors.primarySubtle },
  badgePillText: { fontWeight: '700', fontSize: 12 },
  weatherLine: { marginTop: spacing.sm, fontSize: typography.sm, color: colors.neutral[700] },
  summaryLine: { marginTop: spacing.sm, fontSize: typography.xs, color: colors.neutral[600] },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.xs,
  },
  tabBtn: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center' },
  tabBtnOn: { borderBottomWidth: 2, borderColor: colors.primary },
  tabTxt: { fontSize: 10, fontWeight: '600', color: colors.neutral[600] },
  tabTxtOn: { color: colors.primary },
  tabScroll: { flex: 1 },
  tabContent: { padding: spacing.lg, paddingBottom: 100 },
  alertBanner: {
    backgroundColor: '#fff7ed',
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: '#fed7aa',
  },
  alertText: { fontSize: typography.xs, color: '#9a3412' },
  healthBanner: {
    backgroundColor: '#eff6ff',
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  healthText: { fontSize: typography.xs, color: colors.neutral[800] },
  section: { marginBottom: spacing.xl },
  sectionTitle: { fontSize: typography.lg, fontWeight: '800', marginBottom: spacing.sm },
  empty: { fontSize: typography.sm, color: colors.neutral[600] },
  hotelCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
  },
  hotelName: { fontSize: typography.base, fontWeight: '800' },
  row: { flexDirection: 'row', gap: 6, marginTop: 4 },
  badge: {
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: colors.neutral[100],
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  badgeG: { fontSize: 10, fontWeight: '800', color: '#1e40af', backgroundColor: '#dbeafe', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  price: { marginTop: 6, fontSize: typography.sm, fontWeight: '600' },
  rating: { fontSize: typography.xs, color: colors.neutral[600], marginTop: 2 },
  amen: { fontSize: typography.xs, color: colors.neutral[700], marginTop: 4 },
  phone: { marginTop: 6, color: colors.primary, fontWeight: '700' },
  bookBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    padding: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  bookBtnText: { color: '#fff', fontWeight: '800' },
  banner: {
    fontSize: typography.xs,
    backgroundColor: '#eff6ff',
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  kedBanner: {
    fontSize: typography.xs,
    backgroundColor: '#fffbeb',
    padding: spacing.sm,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: '#fcd34d',
  },
  parkCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
  },
  parkTitle: { fontSize: typography.base, fontWeight: '800' },
  parkSub: { fontSize: typography.xs, color: colors.neutral[500], marginTop: 2 },
  parkMeta: { fontSize: typography.xs, color: colors.neutral[600], marginTop: 4 },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  slotCell: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.sm, minWidth: '22%' },
  slotCellHi: { borderColor: colors.primary, backgroundColor: colors.primarySubtle },
  slotLabel: { fontSize: 9, fontWeight: '700', color: colors.neutral[600] },
  slotNums: { fontSize: 12, fontWeight: '800', marginTop: 2 },
  hours: { fontSize: typography.xs, marginTop: 4 },
  cpCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
  },
  cpName: { fontSize: typography.base, fontWeight: '800' },
  desc: { fontSize: typography.xs, color: colors.neutral[700], marginTop: 4 },
  coords: { fontSize: 10, color: colors.neutral[500], marginTop: 4 },
  mapBtn: { marginTop: spacing.sm, alignSelf: 'flex-start', paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.full, borderWidth: 1, borderColor: colors.primary },
  mapBtnText: { color: colors.primary, fontWeight: '700', fontSize: typography.xs },
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderTopWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  outline: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    borderRadius: radius.lg,
    alignItems: 'center',
  },
  outlineText: { fontWeight: '700' },
  primary: {
    flex: 1,
    backgroundColor: colors.primary,
    padding: spacing.md,
    borderRadius: radius.lg,
    alignItems: 'center',
  },
  primaryText: { color: '#fff', fontWeight: '800' },
  subHead: { fontSize: typography.sm, fontWeight: '700', marginTop: spacing.md, marginBottom: spacing.xs },
  taxiRow: { paddingVertical: spacing.xs, borderBottomWidth: 1, borderColor: colors.border },
  taxiName: { fontSize: typography.sm, fontWeight: '700' },
  taxiMeta: { fontSize: typography.xs, color: colors.neutral[600] },
});
