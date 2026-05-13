import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, { Marker, Polyline, UrlTile } from 'react-native-maps';
import NetInfo from '@react-native-community/netinfo';
import * as Location from 'expo-location';
import {
  checkOfflineMapReady,
  getOfflineTileUrl,
} from '../../services/mapDownloadService';
import {
  DHAM_COORDINATES,
  TREK_ROUTES,
  getDifficultyColor,
  getRoutesForDham,
} from '../../data/trekRoutes';

const C = {
  forest: '#0F6E56',
  teal: '#1D9E75',
  tealLight: '#E1F5EE',
  amber: '#BA7517',
  amberLight: '#FAEEDA',
  danger: '#E24B4A',
  dangerLight: '#FCEBEB',
  border: '#E8E6DF',
  text: '#1A1A18',
  textSub: '#6B6B67',
};

const OSM_TILE_URL = 'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png';

export const MapScreen = ({ route: navRoute, navigation }) => {
  const params = navRoute?.params ?? {};
  const mapRef = useRef(null);
  const locationSub = useRef(null);
  const netUnsubRef = useRef(null);

  const [mapReady, setMapReady] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [offlineReady, setOfflineReady] = useState(false);
  const [tilesDir, setTilesDir] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [selectedDham, setSelectedDham] = useState(params.initialDham ?? 'kedarnath');
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [routeSheetVisible, setRouteSheetVisible] = useState(false);
  const [altitudeWarning, setAltitudeWarning] = useState(null);

  const flyToDham = (dhamName) => {
    const c = DHAM_COORDINATES[dhamName];
    if (!c || !mapRef.current) return;
    setSelectedDham(dhamName);
    const dhamRoutes = getRoutesForDham(dhamName);
    if (dhamRoutes.length) {
      setSelectedRoute(dhamRoutes[0]);
    }
    mapRef.current.animateToRegion(
      {
        latitude: c.lat,
        longitude: c.lng,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      },
      900,
    );
  };

  useEffect(() => {
    (async () => {
      const net = await NetInfo.fetch();
      setIsOnline(!!net.isConnected);
      netUnsubRef.current = NetInfo.addEventListener((state) => {
        setIsOnline(!!state.isConnected);
      });

      const offlineStatus = await checkOfflineMapReady();
      if (offlineStatus.ready) {
        setOfflineReady(true);
        setTilesDir(offlineStatus.tilesDir);
      }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        locationSub.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 5000,
            distanceInterval: 10,
          },
          (loc) => {
            const { latitude, longitude, altitude } = loc.coords;
            const current = {
              latitude,
              longitude,
              altitude: altitude ?? 0,
            };
            setUserLocation(current);

            if ((altitude ?? 0) > 3500) {
              setAltitudeWarning({
                level: 'danger',
                msg: 'Above 3,500m — high altitude sickness risk. Rest and acclimatise.',
              });
            } else if ((altitude ?? 0) > 3000) {
              setAltitudeWarning({
                level: 'warning',
                msg: 'Above 3,000m. Walk slowly and stay hydrated.',
              });
            } else {
              setAltitudeWarning(null);
            }
          },
        );
      }

      if (params.initialDham) flyToDham(params.initialDham);
      if (params.autoSelectRoute) {
        const r = TREK_ROUTES.find((entry) => entry.id === params.autoSelectRoute);
        if (r) setSelectedRoute(r);
      } else {
        const first = getRoutesForDham(params.initialDham ?? 'kedarnath')[0];
        if (first) setSelectedRoute(first);
      }

      if (params.focusCoords) {
        setTimeout(() => {
          mapRef.current?.animateToRegion(
            {
              latitude: params.focusCoords.lat,
              longitude: params.focusCoords.lng,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            },
            800,
          );
        }, 500);
      }
    })();

    return () => {
      locationSub.current?.remove();
      netUnsubRef.current?.();
    };
  }, []);

  const offlineTileUrl = getOfflineTileUrl(tilesDir);
  const tileUrl = offlineReady && offlineTileUrl ? offlineTileUrl : OSM_TILE_URL;

  return (
    <View style={styles.screen}>
      {altitudeWarning ? (
        <View
          style={[
            styles.altBanner,
            {
              backgroundColor:
                altitudeWarning.level === 'danger' ? C.dangerLight : C.amberLight,
              borderColor: altitudeWarning.level === 'danger' ? C.danger : C.amber,
            },
          ]}
        >
          <Text
            style={{
              color: altitudeWarning.level === 'danger' ? C.danger : C.amber,
              fontSize: 13,
            }}
          >
            {`⚠  ${altitudeWarning.msg}`}
          </Text>
        </View>
      ) : null}

      <MapView
        ref={mapRef}
        style={styles.map}
        mapType="none"
        initialRegion={{
          latitude: DHAM_COORDINATES[selectedDham]?.lat ?? 30.75,
          longitude: DHAM_COORDINATES[selectedDham]?.lng ?? 79.0,
          latitudeDelta: 0.5,
          longitudeDelta: 0.5,
        }}
        onMapReady={() => setMapReady(true)}
        showsUserLocation={false}
        showsMyLocationButton={false}
        rotateEnabled={false}
        toolbarEnabled={false}
      >
        {mapReady ? (
          <UrlTile
            urlTemplate={tileUrl}
            maximumZ={16}
            minimumZ={8}
            flipY={false}
            tileSize={256}
            shouldReplaceMapContent
            zIndex={1}
          />
        ) : null}

        {userLocation ? (
          <Marker
            coordinate={userLocation}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={false}
          >
            <View style={styles.userDotOuter}>
              <View style={styles.userDotInner} />
            </View>
          </Marker>
        ) : null}

        {selectedRoute ? (
          <>
            <Polyline
              coordinates={selectedRoute.coordinates.map((p) => ({
                latitude: p.lat,
                longitude: p.lng,
              }))}
              strokeColor={selectedRoute.color}
              strokeWidth={4}
              zIndex={20}
            />
            {selectedRoute.coordinates.map((pt, i) => (
              <Marker
                key={`wp-${i}`}
                coordinate={{ latitude: pt.lat, longitude: pt.lng }}
                anchor={{ x: 0.5, y: 0.5 }}
                tracksViewChanges={false}
                title={pt.name}
                description={pt.note ?? ''}
              >
                <View
                  style={[
                    styles.waypoint,
                    {
                      backgroundColor:
                        pt.type === 'destination'
                          ? C.danger
                          : pt.type === 'start'
                            ? C.forest
                            : pt.type === 'shelter'
                              ? C.amber
                              : C.teal,
                      width: pt.type === 'destination' ? 18 : 12,
                      height: pt.type === 'destination' ? 18 : 12,
                      borderRadius: pt.type === 'destination' ? 9 : 6,
                    },
                  ]}
                />
              </Marker>
            ))}
          </>
        ) : null}

        {Object.entries(DHAM_COORDINATES).map(([name, coords]) => (
          <Marker
            key={name}
            coordinate={{ latitude: coords.lat, longitude: coords.lng }}
            onPress={() => flyToDham(name)}
            tracksViewChanges={false}
            title={coords.displayName}
          >
            <View
              style={[
                styles.dhamMarker,
                {
                  borderColor: selectedDham === name ? '#fff' : coords.color,
                  backgroundColor: coords.color,
                },
              ]}
            >
              <Text style={styles.dhamMarkerText}>{coords.displayName[0]}</Text>
            </View>
          </Marker>
        ))}
      </MapView>

      <View
        style={[
          styles.badge,
          { backgroundColor: offlineReady ? C.tealLight : C.amberLight },
        ]}
      >
        <Text
          style={{
            fontSize: 11,
            fontWeight: '600',
            color: offlineReady ? C.forest : C.amber,
          }}
        >
          {offlineReady ? '● Offline map active' : '● Online — download for offline'}
        </Text>
      </View>

      <View style={styles.attribution}>
        <Text style={styles.attributionText}>© OpenStreetMap contributors, © CARTO</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.dhamScroll}
        contentContainerStyle={{ paddingHorizontal: 12, gap: 8 }}
      >
        {Object.entries(DHAM_COORDINATES).map(([name, coords]) => (
          <TouchableOpacity
            key={name}
            style={[
              styles.chip,
              selectedDham === name && {
                backgroundColor: coords.color,
                borderColor: coords.color,
              },
            ]}
            onPress={() => flyToDham(name)}
          >
            <Text style={[styles.chipTxt, selectedDham === name && { color: '#fff' }]}>
              {coords.displayName}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.fabs}>
        <TouchableOpacity
          style={styles.fab}
          onPress={() => {
            if (!userLocation) {
              Alert.alert('Location unavailable', 'Waiting for GPS signal.');
              return;
            }
            mapRef.current?.animateToRegion(
              {
                latitude: userLocation.latitude,
                longitude: userLocation.longitude,
                latitudeDelta: 0.02,
                longitudeDelta: 0.02,
              },
              600,
            );
          }}
        >
          <Text style={styles.fabTxt}>◎</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.fab} onPress={() => setRouteSheetVisible(true)}>
          <Text style={styles.fabTxt}>↗</Text>
        </TouchableOpacity>

        {!offlineReady ? (
          <TouchableOpacity
            style={[styles.fab, { backgroundColor: C.teal }]}
            onPress={() => navigation.navigate('MapDownload')}
          >
            <Text style={[styles.fabTxt, { color: '#fff' }]}>↓</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {userLocation?.altitude ? (
        <View style={styles.altChip}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: C.text }}>
            {`${Math.round(userLocation.altitude)}m`}
          </Text>
        </View>
      ) : null}

      <Modal
        visible={routeSheetVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setRouteSheetVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {`Trek routes — ${DHAM_COORDINATES[selectedDham]?.displayName}`}
              </Text>
              <TouchableOpacity onPress={() => setRouteSheetVisible(false)}>
                <Text style={{ fontSize: 22, color: C.textSub }}>×</Text>
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {getRoutesForDham(selectedDham).map((r) => (
                <TouchableOpacity
                  key={r.id}
                  style={[
                    styles.routeCard,
                    selectedRoute?.id === r.id && {
                      borderColor: r.color,
                      borderWidth: 1.5,
                    },
                  ]}
                  onPress={() => {
                    setSelectedRoute(selectedRoute?.id === r.id ? null : r);
                    setRouteSheetVisible(false);
                    if (r.coordinates?.[0]) {
                      mapRef.current?.animateToRegion(
                        {
                          latitude: r.coordinates[0].lat,
                          longitude: r.coordinates[0].lng,
                          latitudeDelta: 0.06,
                          longitudeDelta: 0.06,
                        },
                        800,
                      );
                    }
                  }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      marginBottom: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '600',
                        color: C.text,
                        flex: 1,
                      }}
                    >
                      {r.name}
                    </Text>
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '600',
                        color: getDifficultyColor(r.difficulty),
                      }}
                    >
                      {r.difficulty}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 12, color: C.textSub }}>
                    {`${r.distance}km · ${r.durationOneWay || r.duration}`}
                  </Text>
                  <Text style={{ fontSize: 12, color: C.textSub, marginTop: 2 }}>
                    {r.description}
                  </Text>
                  {r.permitRequired ? (
                    <Text style={{ fontSize: 11, color: C.amber, marginTop: 4 }}>
                      ⚠ Permit required
                    </Text>
                  ) : null}
                </TouchableOpacity>
              ))}
              {selectedRoute ? (
                <TouchableOpacity
                  style={[styles.routeCard, { borderColor: C.danger }]}
                  onPress={() => {
                    setSelectedRoute(null);
                    setRouteSheetVisible(false);
                  }}
                >
                  <Text style={{ color: C.danger, textAlign: 'center', fontSize: 14 }}>
                    Clear selected route
                  </Text>
                </TouchableOpacity>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default MapScreen;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f0ede8' },
  map: { flex: 1 },
  altBanner: {
    position: 'absolute',
    top: 52,
    left: 12,
    right: 12,
    zIndex: 20,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
  },
  badge: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  attribution: {
    position: 'absolute',
    bottom: 130,
    right: 8,
    zIndex: 10,
    backgroundColor: 'rgba(255,255,255,0.75)',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
  },
  attributionText: { fontSize: 9, color: '#444' },
  dhamScroll: { position: 'absolute', top: 52, left: 0, right: 0, zIndex: 10 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 0.5,
    borderColor: '#E8E6DF',
  },
  chipTxt: { fontSize: 12, fontWeight: '500', color: '#1A1A18' },
  fabs: { position: 'absolute', right: 14, bottom: 180, gap: 10, zIndex: 10 },
  fab: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.5,
    borderColor: '#E8E6DF',
  },
  fabTxt: { fontSize: 18, color: '#1A1A18' },
  altChip: {
    position: 'absolute',
    bottom: 130,
    left: 14,
    zIndex: 10,
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 0.5,
    borderColor: '#E8E6DF',
  },
  userDotOuter: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(29,158,117,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#1D9E75',
  },
  userDotInner: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#1D9E75' },
  dhamMarker: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  dhamMarkerText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  waypoint: { borderWidth: 2, borderColor: '#fff' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '75%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: { fontSize: 16, fontWeight: '600', color: '#1A1A18' },
  routeCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: '#E8E6DF',
    marginBottom: 10,
    backgroundColor: '#fff',
  },
});

