import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { itineraryAPI, GenerateItineraryPayload } from '../../services/itineraryAPI';
import { TOKENS } from '../../theme/tokens';
import { DayCard, DayCardData } from './DayCard';
import { NearbyPlacesCard } from './NearbyPlacesCard';
import { ExploreNearbyScroll, NearbyPoi } from './ExploreNearbyScroll';
import { ITINERARY_THEME as IT } from './itineraryTheme';
import { saveItineraryOffline } from '../../utils/itineraryOfflineStorage';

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
  const [regenerating, setRegenerating] = useState(false);
  const [tab, setTab] = useState(0);
  const [addedPois, setAddedPois] = useState<string[]>([]);

  useEffect(() => {
    const days = (raw as { days?: unknown[] } | undefined)?.days;
    if (!days?.length) return;
    void saveItineraryOffline({
      savedAt: new Date().toISOString(),
      result: raw as Record<string, unknown>,
      inputParams: inputParams as GenerateItineraryPayload | undefined,
      itineraryId,
    });
  }, [raw, itineraryId, inputParams]);

  const result = raw as {
    pilgrimName?: string;
    totalDays?: number;
    totalCostPerPerson?: number;
    summary?: string;
    alerts?: string[];
    healthWarnings?: string[];
    weatherSummary?: string;
    crowdSummary?: string;
    totalBudget?: {
      total?: number;
      perPerson?: number;
      breakdown?: { transport?: number; accommodation?: number; food?: number; totalKm?: number };
    };
    days?: (DayCardData & { nearbyExplore?: NearbyPoi[]; dhamKey?: string })[];
    facilitiesPerDham?: Facilities;
    nearbyByDham?: Record<string, NearbyPoi[]>;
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
      await saveItineraryOffline({
        savedAt: new Date().toISOString(),
        result: raw as Record<string, unknown>,
        inputParams: inputParams as GenerateItineraryPayload | undefined,
        itineraryId,
      });
      Alert.alert('Saved', 'Itinerary stored on this device for offline viewing.');
    } catch (e: unknown) {
      const err = e as { message?: string };
      Alert.alert('Save failed', err?.message || 'Could not write to device storage.');
    } finally {
      setSaving(false);
    }
  }, [raw, itineraryId, inputParams]);

  const handleShare = async () => {
    const b = result.totalBudget?.breakdown;
    const dayLines = (result.days || []).map(
      (d) =>
        `Day ${d.day} (${d.date}) — ${d.title}\n  ${d.location} · ₹${d.estimatedCost}/person · crowd ${d.crowdLevel || '—'}`,
    );
    const lines = [
      `Char Dham Yatra — ${result.pilgrimName || 'Pilgrim'}`,
      result.summary || '',
      `Total days: ${result.totalDays} · Est. ₹${result.totalCostPerPerson?.toLocaleString('en-IN')}/person`,
      b
        ? `Budget: transport ₹${b.transport} · stay ₹${b.accommodation} · food ₹${b.food} · ~${b.totalKm} km`
        : '',
      result.weatherSummary || '',
      result.crowdSummary || '',
      '',
      ...dayLines,
      '',
      ...(result.alerts || []).map((a) => `• ${a}`),
    ].filter(Boolean);
    try {
      await Share.share({
        message: lines.join('\n'),
        title: 'Char Dham Itinerary',
      });
    } catch {
      /* ignore */
    }
  };

  const handleRegenerate = useCallback(async () => {
    setRegenerating(true);
    try {
      const seed = Math.floor(Math.random() * 100000);
      const data = await itineraryAPI.regenerate(seed);
      await saveItineraryOffline({
        savedAt: new Date().toISOString(),
        result: data as Record<string, unknown>,
        inputParams: inputParams as GenerateItineraryPayload | undefined,
        itineraryId: data.itineraryId as string | undefined,
      });
      navigation.setParams({
        result: data,
        itineraryId: data.itineraryId as string | undefined,
        inputParams,
      });
      Alert.alert('Updated', 'Itinerary reshuffled with fresh POI suggestions.');
    } catch (e: unknown) {
      const err = e as { message?: string };
      Alert.alert('Regenerate failed', err?.message || 'Try again');
    } finally {
      setRegenerating(false);
    }
  }, [navigation, inputParams]);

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

  const renderSummaryCard = () => {
    const b = result.totalBudget;
    const br = b?.breakdown;
    return (
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Trip summary</Text>
        <View style={styles.dhamBadges}>
          {(result.selectedDhams || []).map((k) => (
            <View key={k} style={styles.dhamPill}>
              <Text style={styles.dhamPillText}>
                {k.charAt(0).toUpperCase() + k.slice(1)}
              </Text>
            </View>
          ))}
        </View>
        <Text style={styles.summaryStat}>
          {result.totalDays} days
          {br?.totalKm != null ? ` · ~${br.totalKm} km` : ''} · ₹
          {(b?.total ?? (result.totalCostPerPerson || 0) * 1).toLocaleString('en-IN')} total
        </Text>
        {br ? (
          <View style={styles.budgetGrid}>
            <Text style={styles.budgetItem}>🚗 Transport ₹{br.transport?.toLocaleString('en-IN')}</Text>
            <Text style={styles.budgetItem}>🏨 Stay ₹{br.accommodation?.toLocaleString('en-IN')}</Text>
            <Text style={styles.budgetItem}>🍽️ Food ₹{br.food?.toLocaleString('en-IN')}</Text>
          </View>
        ) : null}
        {result.weatherSummary ? (
          <Text style={styles.summaryCardLine}>🌤️ {result.weatherSummary}</Text>
        ) : null}
        {result.crowdSummary ? (
          <Text style={styles.summaryCardLine}>👥 {result.crowdSummary}</Text>
        ) : null}
      </View>
    );
  };

  const renderItinerary = () => (
    <ScrollView style={styles.tabScroll} contentContainerStyle={styles.tabContent}>
      {renderSummaryCard()}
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
          <View key={idx} style={styles.dayWrap}>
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
            <ExploreNearbyScroll
              dham={d.dham || ''}
              items={
                (d.nearbyExplore?.length
                  ? d.nearbyExplore
                  : dk
                    ? (result.nearbyByDham?.[dk] as NearbyPoi[] | undefined) ||
                      (fac?.nearbyAttractions as NearbyPoi[] | undefined)
                    : []) || []
              }
              onAdd={(poi) => {
                const id = poi.xid || poi.name;
                if (!addedPois.includes(id)) {
                  setAddedPois((prev) => [...prev, id]);
                  Alert.alert('Added', `${poi.name} noted for your plan.`);
                }
              }}
            />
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
    return TOKENS.colors.danger;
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
        <TouchableOpacity
          style={styles.outline}
          onPress={handleRegenerate}
          disabled={regenerating}
        >
          {regenerating ? (
            <ActivityIndicator color={IT.green} />
          ) : (
            <Text style={styles.outlineText}>↻ Regenerate</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity style={styles.outline} onPress={handleShare}>
          <Text style={styles.outlineText}>Share / Export</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.primary} onPress={handleSaveOffline} disabled={saving}>
          {saving ? (
            <ActivityIndicator color={TOKENS.colors.white} />
          ) : (
            <Text style={styles.primaryText}>Save offline</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  summaryCard: {
    backgroundColor: IT.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: IT.border,
  },
  summaryTitle: { fontSize: 18, fontWeight: '800', color: IT.greenDark, marginBottom: 10 },
  dhamBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  dhamPill: {
    backgroundColor: IT.saffronLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  dhamPillText: { fontSize: 11, fontWeight: '700', color: IT.saffronDark },
  summaryStat: { fontSize: 14, fontWeight: '600', color: IT.text, marginBottom: 8 },
  budgetGrid: { gap: 4, marginBottom: 8 },
  budgetItem: { fontSize: 12, color: IT.textMuted },
  summaryCardLine: { fontSize: 12, color: IT.textMuted, marginTop: 4 },
  wrap: { flex: 1, backgroundColor: TOKENS.colors.bg },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: TOKENS.spacing.xl },
  btn: { marginTop: TOKENS.spacing.md, padding: TOKENS.spacing.md, backgroundColor: TOKENS.colors.teal, borderRadius: TOKENS.radius.full },
  btnText: { color: TOKENS.colors.white, fontWeight: '600' },
  header: {
    padding: TOKENS.spacing.lg,
    paddingBottom: TOKENS.spacing.md,
    backgroundColor: TOKENS.colors.forest,
    borderBottomLeftRadius: TOKENS.radius.xl,
    borderBottomRightRadius: TOKENS.radius.xl,
  },
  h1: { fontSize: TOKENS.font.xl, fontWeight: '600', color: TOKENS.colors.white },
  h2: { fontSize: TOKENS.font.sm, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  badges: { flexDirection: 'row', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.md },
  badgePill: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: TOKENS.spacing.md,
    paddingVertical: 6,
    borderRadius: TOKENS.radius.full,
  },
  badgeCost: { backgroundColor: 'rgba(255,255,255,0.18)' },
  badgePillText: { fontWeight: '600', fontSize: TOKENS.font.xs, color: TOKENS.colors.white },
  weatherLine: { marginTop: TOKENS.spacing.sm, fontSize: TOKENS.font.sm, color: 'rgba(255,255,255,0.85)' },
  summaryLine: { marginTop: TOKENS.spacing.sm, fontSize: TOKENS.font.xs, color: 'rgba(255,255,255,0.75)' },
  dayWrap: { marginBottom: TOKENS.spacing.md },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderColor: TOKENS.colors.borderMid,
    paddingHorizontal: TOKENS.spacing.xs,
    backgroundColor: TOKENS.colors.card,
  },
  tabBtn: { flex: 1, paddingVertical: TOKENS.spacing.sm, alignItems: 'center' },
  tabBtnOn: { borderBottomWidth: 2, borderColor: TOKENS.colors.teal },
  tabTxt: { fontSize: 10, fontWeight: '600', color: TOKENS.colors.textSub },
  tabTxtOn: { color: TOKENS.colors.teal },
  tabScroll: { flex: 1 },
  tabContent: { padding: TOKENS.spacing.lg, paddingBottom: 100 },
  alertBanner: {
    backgroundColor: TOKENS.colors.amberLight,
    borderRadius: TOKENS.radius.md,
    padding: TOKENS.spacing.sm,
    marginBottom: TOKENS.spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: TOKENS.colors.amber,
  },
  alertText: { fontSize: TOKENS.font.xs, color: TOKENS.colors.amber },
  healthBanner: {
    backgroundColor: TOKENS.colors.tealLight,
    borderRadius: TOKENS.radius.md,
    padding: TOKENS.spacing.sm,
    marginBottom: TOKENS.spacing.sm,
  },
  healthText: { fontSize: TOKENS.font.xs, color: TOKENS.colors.forest },
  section: { marginBottom: TOKENS.spacing.xl },
  sectionTitle: { fontSize: TOKENS.font.lg, fontWeight: '600', marginBottom: TOKENS.spacing.sm, color: TOKENS.colors.text },
  empty: { fontSize: TOKENS.font.sm, color: TOKENS.colors.textSub },
  hotelCard: {
    borderWidth: 0.5,
    borderColor: TOKENS.colors.border,
    borderRadius: TOKENS.radius.lg,
    padding: TOKENS.spacing.md,
    marginBottom: TOKENS.spacing.md,
    backgroundColor: TOKENS.colors.card,
  },
  hotelName: { fontSize: TOKENS.font.md, fontWeight: '600', color: TOKENS.colors.text },
  row: { flexDirection: 'row', gap: 6, marginTop: 4 },
  badge: {
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: TOKENS.colors.bgSecondary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  badgeG: { fontSize: 10, fontWeight: '800', color: '#185FA5', backgroundColor: TOKENS.colors.tileBlue, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  price: { marginTop: 6, fontSize: TOKENS.font.sm, fontWeight: '600', color: TOKENS.colors.text },
  rating: { fontSize: TOKENS.font.xs, color: TOKENS.colors.textSub, marginTop: 2 },
  amen: { fontSize: TOKENS.font.xs, color: TOKENS.colors.textSub, marginTop: 4 },
  phone: { marginTop: 6, color: TOKENS.colors.teal, fontWeight: '700' },
  bookBtn: {
    marginTop: TOKENS.spacing.md,
    backgroundColor: TOKENS.colors.teal,
    height: 48,
    borderRadius: TOKENS.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookBtnText: { color: TOKENS.colors.white, fontWeight: '600' },
  banner: {
    fontSize: TOKENS.font.xs,
    backgroundColor: TOKENS.colors.tileBlue,
    padding: TOKENS.spacing.md,
    borderRadius: TOKENS.radius.md,
    marginBottom: TOKENS.spacing.md,
    borderWidth: 0.5,
    borderColor: TOKENS.colors.border,
  },
  kedBanner: {
    fontSize: TOKENS.font.xs,
    backgroundColor: TOKENS.colors.amberLight,
    padding: TOKENS.spacing.sm,
    borderRadius: TOKENS.radius.md,
    marginBottom: TOKENS.spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: TOKENS.colors.amber,
  },
  parkCard: {
    borderWidth: 0.5,
    borderColor: TOKENS.colors.border,
    borderRadius: TOKENS.radius.lg,
    padding: TOKENS.spacing.md,
    marginBottom: TOKENS.spacing.md,
    backgroundColor: TOKENS.colors.card,
  },
  parkTitle: { fontSize: TOKENS.font.md, fontWeight: '600', color: TOKENS.colors.text },
  parkSub: { fontSize: TOKENS.font.xs, color: TOKENS.colors.textSub, marginTop: 2 },
  parkMeta: { fontSize: TOKENS.font.xs, color: TOKENS.colors.textSub, marginTop: 4 },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.sm },
  slotCell: { borderWidth: 0.5, borderColor: TOKENS.colors.border, borderRadius: TOKENS.radius.md, padding: TOKENS.spacing.sm, minWidth: '22%' },
  slotCellHi: { borderColor: TOKENS.colors.teal, backgroundColor: TOKENS.colors.tealLight, borderWidth: 1 },
  slotLabel: { fontSize: 9, fontWeight: '700', color: TOKENS.colors.textSub },
  slotNums: { fontSize: 12, fontWeight: '800', marginTop: 2 },
  hours: { fontSize: TOKENS.font.xs, marginTop: 4, color: TOKENS.colors.textSub },
  cpCard: {
    borderWidth: 0.5,
    borderColor: TOKENS.colors.border,
    borderRadius: TOKENS.radius.lg,
    padding: TOKENS.spacing.md,
    marginBottom: TOKENS.spacing.md,
    backgroundColor: TOKENS.colors.card,
  },
  cpName: { fontSize: TOKENS.font.md, fontWeight: '600', color: TOKENS.colors.text },
  desc: { fontSize: TOKENS.font.xs, color: TOKENS.colors.textSub, marginTop: 4 },
  coords: { fontSize: 10, color: TOKENS.colors.textHint, marginTop: 4 },
  mapBtn: { marginTop: TOKENS.spacing.sm, alignSelf: 'flex-start', paddingHorizontal: TOKENS.spacing.md, paddingVertical: 6, borderRadius: TOKENS.radius.full, borderWidth: 1, borderColor: TOKENS.colors.teal },
  mapBtnText: { color: TOKENS.colors.teal, fontWeight: '700', fontSize: TOKENS.font.xs },
  footer: {
    flexDirection: 'row',
    gap: TOKENS.spacing.sm,
    padding: TOKENS.spacing.md,
    borderTopWidth: 0.5,
    borderColor: TOKENS.colors.borderMid,
    backgroundColor: TOKENS.colors.card,
  },
  outline: {
    flex: 1,
    borderWidth: 0.5,
    borderColor: TOKENS.colors.border,
    height: 48,
    borderRadius: TOKENS.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineText: { fontWeight: '600', color: TOKENS.colors.text },
  primary: {
    flex: 1,
    backgroundColor: TOKENS.colors.teal,
    height: 48,
    borderRadius: TOKENS.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: TOKENS.colors.white, fontWeight: '600' },
  subHead: { fontSize: TOKENS.font.sm, fontWeight: '600', marginTop: TOKENS.spacing.md, marginBottom: TOKENS.spacing.xs, color: TOKENS.colors.text },
  taxiRow: { paddingVertical: TOKENS.spacing.xs, borderBottomWidth: 0.5, borderColor: TOKENS.colors.border },
  taxiName: { fontSize: TOKENS.font.sm, fontWeight: '600', color: TOKENS.colors.text },
  taxiMeta: { fontSize: TOKENS.font.xs, color: TOKENS.colors.textSub },
});
