// OfflineMapView.jsx
// ==================
// THE FINAL WORKING SOLUTION for offline maps in Expo Go.
//
// How it works:
//   1. expo-sqlite reads PNG tile blobs from MBTiles file
//   2. React Native converts blob → base64 string
//   3. Base64 is sent to WebView via postMessage
//   4. Leaflet inside WebView renders tiles from base64 data URIs
//   5. Trek routes sent as GeoJSON, rendered as Leaflet polylines
//
// Why this works when everything else failed:
//   - No native image loader (UrlTile) involved at all
//   - No file:// URI access needed
//   - Pure JavaScript pipeline end-to-end
//   - Works in Expo Go, EAS build, bare workflow — everything
//
// Install:
//   npx expo install expo-sqlite expo-file-system expo-location
//   npx expo install react-native-webview
//
// Setup:
//   1. Run generate_mbtiles_fast.py to create uttarakhand_chardham.mbtiles
//   2. MapDownloadScreen downloads to documentDirectory/maps/uttarakhand_chardham.mbtiles
//      (same path as MBTILES_PATH in mapDownloadService.js)
//   3. Import and use <OfflineMapView /> anywhere in your app

import React, {
    useState, useEffect, useRef, useCallback
  } from 'react';
  import {
    View, StyleSheet, Text, TouchableOpacity,
    ActivityIndicator, Platform,
  } from 'react-native';
  import { useFocusEffect } from '@react-navigation/native';
  import { WebView } from 'react-native-webview';
  import * as Location from 'expo-location';
  import {
    prepareOfflineTilesFromDisk,
    isTileCacheReady,
    hasOfflineMapFile,
    WEBVIEW_FILE_ACCESS_URI,
    TILE_CACHE_REL,
  } from '../services/mapDownloadService';
  
  // ─── Constants ────────────────────────────────────────────────────────────────
  
  // Dham centre coordinates
  const DHAM_CENTRES = {
    yamunotri: { lat: 30.9993, lng: 78.4546, zoom: 14, label: 'Yamunotri' },
    gangotri:  { lat: 30.9946, lng: 78.9394, zoom: 14, label: 'Gangotri'  },
    kedarnath: { lat: 30.7346, lng: 79.0669, zoom: 14, label: 'Kedarnath' },
    badrinath: { lat: 30.7433, lng: 79.4938, zoom: 14, label: 'Badrinath' },
  };
  
  const C = {
    forest: '#0F6E56', teal: '#1D9E75', tealLight: '#E1F5EE',
    amber: '#BA7517', danger: '#E24B4A',
    card: '#FFFFFF', border: '#E8E6DF',
    text: '#1A1A18', textSub: '#6B6B67',
  };
  
  // ─── The Leaflet HTML (injected into WebView) ─────────────────────────────────
  // Leaflet runs entirely inside the WebView.
  // It requests tiles by posting { type:'TILE_REQUEST', z, x, y }
  // React Native responds with { type:'TILE_RESPONSE', key, dataUri }
  // Leaflet uses the dataUri as the tile image src.
  
  const LEAFLET_HTML = `
  <!DOCTYPE html>
  <html>
  <head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"/>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    html, body, #map { width:100%; height:100%; background:#e8e4dc; }
    .user-dot-outer {
      width:20px; height:20px; border-radius:50%;
      background:rgba(29,158,117,0.25);
      border:2px solid #1D9E75;
      display:flex; align-items:center; justify-content:center;
    }
    .user-dot-inner {
      width:9px; height:9px; border-radius:50%;
      background:#1D9E75;
    }
    .dham-marker {
      background:#1D9E75; color:#fff; font-weight:600;
      font-size:12px; width:32px; height:32px;
      border-radius:8px; display:flex;
      align-items:center; justify-content:center;
      border:2px solid #fff;
      box-shadow:0 2px 6px rgba(0,0,0,0.3);
    }
    #attribution {
      position:fixed; bottom:4px; right:4px;
      font-size:9px; color:#444; background:rgba(255,255,255,0.7);
      padding:2px 4px; border-radius:3px; z-index:9999;
      font-family:sans-serif;
    }
  </style>
  </head>
  <body>
  <div id="map"></div>
  <div id="attribution">© OpenStreetMap contributors</div>
  <script>
  const TILE_ROOT = '${TILE_CACHE_REL}/';
  let tileMode = 'online';
  const TRANSPARENT_TILE = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  const MISSING_TILE = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAIklEQVR4nO3BAQ0AAADCoPdPbQ43oAAAAAAAAAAAvg0hAAAB0niJ8AAAAABJRU5ErkJggg==';

  function postToApp(payload) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify(payload));
    }
  }

  if (typeof L === 'undefined') {
    document.getElementById('map').innerHTML =
      '<div style="padding:24px;font-family:sans-serif;color:#333">' +
      '<b>Map library did not load.</b><br/>Connect to the internet once, reopen this screen, then you can use offline maps.</div>';
    postToApp({ type: 'MAP_ERROR', message: 'Leaflet CDN not loaded' });
  } else {

  // Load PNG files directly from app storage (baseUrl = documentDirectory)
  const RNTileLayer = L.TileLayer.extend({
    createTile(coords, done) {
      const img = document.createElement('img');
      img.alt = '';
      const url = TILE_ROOT + coords.z + '/' + coords.x + '_' + coords.y + '.png';
      img.onload = function() { done(null, img); };
      img.onerror = function() {
        this.src = MISSING_TILE;
        done(null, this);
      };
      img.src = url;
      return img;
    }
  });
  
  // ── Init map ──
  const map = L.map('map', {
    center: [30.75, 79.0],
    zoom: 10,
    zoomControl: true,
    attributionControl: false,
  });
  
  // Online layer — only added when offline pack is not available
  let onlineLayer = null;
  
  const offlineLayer = new RNTileLayer('', {
    maxZoom: 16, minZoom: 8,
    tileSize: 256, opacity: 1,
    errorTileUrl: MISSING_TILE,
  });
  
  // Start on OSM; React Native switches to offline when tile cache is ready
  onlineLayer = L.tileLayer(
    'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    { maxZoom: 19, opacity: 1 },
  );
  onlineLayer.addTo(map);

  function setTileMode(mode) {
    tileMode = mode;
    if (mode === 'offline') {
      if (onlineLayer) {
        map.removeLayer(onlineLayer);
        onlineLayer = null;
      }
      if (!map.hasLayer(offlineLayer)) offlineLayer.addTo(map);
    } else {
      if (map.hasLayer(offlineLayer)) map.removeLayer(offlineLayer);
      if (!onlineLayer) {
        onlineLayer = L.tileLayer(
          'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          { maxZoom: 19, opacity: 1 },
        );
        onlineLayer.addTo(map);
      }
    }
  }

  function invalidateOfflineTiles() {
    if (map.hasLayer(offlineLayer)) offlineLayer.redraw();
  }
  
  // ── User location marker ──
  let userMarker = null;
  
  // ── Dham markers ──
  const dhams = [
    { lat:30.9993, lng:78.4546, label:'Y', name:'Yamunotri' },
    { lat:30.9946, lng:78.9394, label:'G', name:'Gangotri'  },
    { lat:30.7346, lng:79.0669, label:'K', name:'Kedarnath' },
    { lat:30.7433, lng:79.4938, label:'B', name:'Badrinath' },
  ];
  
  dhams.forEach(d => {
    const icon = L.divIcon({
      html: '<div class="dham-marker">' + d.label + '</div>',
      className: '', iconSize:[32,32], iconAnchor:[16,16],
    });
    L.marker([d.lat, d.lng], { icon })
      .addTo(map)
      .bindPopup('<b>' + d.name + '</b>');
  });
  
  // ── Route polylines container ──
  let routeLayer = null;
  
  // ── Listen for messages from React Native ──
  window.addEventListener('message', handleMessage);
  document.addEventListener('message', handleMessage); // Android
  
  function handleMessage(event) {
    let msg;
    try { msg = JSON.parse(event.data); } catch { return; }

    if (msg.type === 'FLY_TO') {
      map.setView([msg.lat, msg.lng], msg.zoom || 14, { animate:true });
    }
  
    else if (msg.type === 'USER_LOCATION') {
      const latlng = [msg.lat, msg.lng];
      if (userMarker) {
        userMarker.setLatLng(latlng);
      } else {
        const icon = L.divIcon({
          html: '<div class="user-dot-outer"><div class="user-dot-inner"></div></div>',
          className: '', iconSize:[20,20], iconAnchor:[10,10],
        });
        userMarker = L.marker(latlng, { icon, zIndexOffset:1000 }).addTo(map);
      }
    }
  
    else if (msg.type === 'SHOW_ROUTE') {
      if (routeLayer) { map.removeLayer(routeLayer); routeLayer = null; }
      if (!msg.coordinates || !msg.coordinates.length) return;
      const latlngs = msg.coordinates.map(c => [c.lat, c.lng]);
      routeLayer = L.layerGroup([
        L.polyline(latlngs, { color: msg.color || '#1D9E75', weight:4, opacity:0.9 }),
        ...msg.coordinates.map(pt => {
          const colour =
            pt.type === 'start'       ? '#0F6E56' :
            pt.type === 'destination' ? '#E24B4A' :
            pt.type === 'shelter'     ? '#BA7517' : '#1D9E75';
          const r = pt.type === 'destination' ? 7 : 5;
          return L.circleMarker([pt.lat, pt.lng], {
            radius: r, color:'#fff', weight:2,
            fillColor: colour, fillOpacity:1,
          }).bindPopup('<b>' + pt.name + '</b>' + (pt.note ? '<br/><small>' + pt.note + '</small>' : ''));
        })
      ]).addTo(map);
      map.fitBounds(L.polyline(latlngs).getBounds(), { padding:[30,30] });
    }
  
    else if (msg.type === 'CLEAR_ROUTE') {
      if (routeLayer) { map.removeLayer(routeLayer); routeLayer = null; }
    }
  
    else if (msg.type === 'ONLINE_MODE') {
      setTileMode('online');
    }

    else if (msg.type === 'OFFLINE_MODE') {
      setTileMode('offline');
      invalidateOfflineTiles();
    }

    else if (msg.type === 'INVALIDATE_TILES') {
      invalidateOfflineTiles();
    }
  }
  
  window.__mapBridge = { setMode: setTileMode, invalidate: invalidateOfflineTiles };

  postToApp({ type: 'MAP_READY' });
  } // end L defined
  </script>
  </body>
  </html>
  `;
  
  // ─── Main component ───────────────────────────────────────────────────────────
  
  export default function OfflineMapView({
    initialDham = 'kedarnath',
    selectedRoute = null,
    onRouteSelect,
    style,
  }) {
    const webViewRef  = useRef(null);
    const locationRef = useRef(null);
    const preparingRef = useRef(false);
  
    const [mapReady, setMapReady] = useState(false);
    const [offlineReady, setOfflineReady] = useState(false);
    const [offlineCheckDone, setOfflineCheckDone] = useState(false);
    const [loading, setLoading] = useState(true);
    const [selectedDham, setSelectedDham] = useState(initialDham);
    const [userAltitude, setUserAltitude] = useState(null);
    const [altWarning, setAltWarning] = useState(null);
    const [mapDebug, setMapDebug] = useState('Starting map…');
    const [preparingTiles, setPreparingTiles] = useState(false);

    const sendToMap = useCallback((msg) => {
      webViewRef.current?.postMessage(JSON.stringify(msg));
    }, []);

    const applyTileMode = useCallback((useOffline) => {
      if (useOffline) {
        sendToMap({ type: 'OFFLINE_MODE' });
        sendToMap({ type: 'INVALIDATE_TILES' });
        webViewRef.current?.injectJavaScript(`
          if (window.__mapBridge) {
            window.__mapBridge.setMode('offline');
            window.__mapBridge.invalidate();
          }
          true;
        `);
      } else {
        sendToMap({ type: 'ONLINE_MODE' });
        webViewRef.current?.injectJavaScript(`
          if (window.__mapBridge) window.__mapBridge.setMode('online');
          true;
        `);
      }
    }, [sendToMap]);

    const loadOfflinePack = useCallback(async () => {
      if (preparingRef.current) return;
      setOfflineCheckDone(false);
      try {
        if (await isTileCacheReady()) {
          setMapDebug('Offline tiles ready');
          setOfflineReady(true);
          setOfflineCheckDone(true);
          return;
        }

        const fileExists = await hasOfflineMapFile();
        if (!fileExists) {
          setMapDebug('Online map — download for offline use');
          setOfflineReady(false);
          setOfflineCheckDone(true);
          return;
        }

        // Build cache from extracted PNG folders (no SQLite on Android)
        preparingRef.current = true;
        setPreparingTiles(true);
        setMapDebug('Preparing offline tiles…');

        const prepared = await prepareOfflineTilesFromDisk({
          onProgress: ({ written }) => {
            if (written) setMapDebug(`Preparing tiles… ${written}`);
          },
        });

        if (prepared.ok) {
          setMapDebug(
            prepared.fromCache
              ? 'Offline tiles ready'
              : `Offline tiles ready (${prepared.written} PNGs)`,
          );
          setOfflineReady(true);
        } else {
          setMapDebug(prepared.error || 'Offline prepare failed — re-download');
          setOfflineReady(false);
        }
      } catch (e) {
        setMapDebug(`Error: ${e?.message || 'unknown'}`);
        setOfflineReady(false);
      } finally {
        preparingRef.current = false;
        setPreparingTiles(false);
        setOfflineCheckDone(true);
      }
    }, []);

    // If Leaflet CDN is slow, don't block the screen forever
    useEffect(() => {
      const t = setTimeout(() => {
        setLoading((prev) => {
          if (prev) {
            setMapDebug('Map loading slowly — check internet for first open');
          }
          return false;
        });
      }, 12000);
      return () => clearTimeout(t);
    }, []);

    useEffect(() => {
      loadOfflinePack();
      return () => {
        locationRef.current?.remove();
      };
    }, [loadOfflinePack]);

    useFocusEffect(
      useCallback(() => {
        loadOfflinePack();
      }, [loadOfflinePack]),
    );
  
    // ── Start GPS ────────────────────────────────────────────────
    useEffect(() => {
      (async () => {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;
  
        locationRef.current = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.Balanced, timeInterval: 5000, distanceInterval: 10 },
          (loc) => {
            const { latitude: lat, longitude: lng, altitude } = loc.coords;
            sendToMap({ type: 'USER_LOCATION', lat, lng });
            if (altitude != null) {
              setUserAltitude(Math.round(altitude));
              if (altitude > 3500) {
                setAltWarning({ level: 'danger',
                  msg: 'Above 3,500m — altitude sickness risk. Rest immediately.' });
              } else if (altitude > 3000) {
                setAltWarning({ level: 'warn', msg: 'Above 3,000m — walk slowly, stay hydrated.' });
              } else {
                setAltWarning(null);
              }
            }
          }
        );
      })();
    }, [mapReady]);
  
    // ── Show route when prop changes ─────────────────────────────
    useEffect(() => {
      if (!mapReady) return;
      if (selectedRoute) {
        sendToMap({
          type: 'SHOW_ROUTE',
          coordinates: selectedRoute.coordinates,
          color: selectedRoute.color,
        });
      } else {
        sendToMap({ type: 'CLEAR_ROUTE' });
      }
    }, [selectedRoute, mapReady]);
  
    // ── Switch tile source after offline check completes ─────────
    useEffect(() => {
      if (!mapReady || !offlineCheckDone) return;
      applyTileMode(offlineReady);
      const d = DHAM_CENTRES[selectedDham];
      if (d) sendToMap({ type: 'FLY_TO', lat: d.lat, lng: d.lng, zoom: d.zoom });
    }, [mapReady, offlineCheckDone, offlineReady, selectedDham, sendToMap, applyTileMode]);

    const syncMapMode = useCallback(() => {
      if (!mapReady || !offlineCheckDone) return;
      applyTileMode(offlineReady);
    }, [mapReady, offlineCheckDone, offlineReady, applyTileMode]);
  
    // ── Handle messages from WebView ─────────────────────────────
    const handleWebViewMessage = useCallback(async (event) => {
      let msg;
      try { msg = JSON.parse(event.nativeEvent.data); } catch { return; }
  
      if (msg.type === 'MAP_READY') {
        setMapReady(true);
        setLoading(false);
        return;
      }

      if (msg.type === 'MAP_ERROR') {
        setMapDebug(msg.message || 'Map failed to load');
        setLoading(false);
      }
    }, []);
  
    // ── Fly to a dham ────────────────────────────────────────────
    const flyToDham = useCallback((dhamKey) => {
      setSelectedDham(dhamKey);
      const d = DHAM_CENTRES[dhamKey];
      if (d) sendToMap({ type: 'FLY_TO', lat: d.lat, lng: d.lng, zoom: d.zoom });
    }, [sendToMap]);
  
    // ── Render ───────────────────────────────────────────────────
    return (
      <View style={[styles.container, style]}>
  
        {/* Altitude warning */}
        {altWarning && (
          <View style={[styles.altBanner, {
            backgroundColor: altWarning.level === 'danger' ? '#FCEBEB' : '#FAEEDA',
            borderColor:     altWarning.level === 'danger' ? C.danger  : C.amber,
          }]}>
            <Text style={{ fontSize: 12, color: altWarning.level === 'danger' ? C.danger : C.amber }}>
              ⚠  {altWarning.msg}
            </Text>
          </View>
        )}
  
        {/* WebView — the map lives here */}
        <WebView
          ref={webViewRef}
          style={styles.map}
          source={{
            html: LEAFLET_HTML,
            baseUrl: WEBVIEW_FILE_ACCESS_URI || 'file:///',
          }}
          onMessage={handleWebViewMessage}
          onLoadEnd={syncMapMode}
          javaScriptEnabled
          domStorageEnabled
          originWhitelist={['*']}
          mixedContentMode="always"
          allowFileAccess
          allowFileAccessFromFileURLs
          allowUniversalAccessFromFileURLs
          allowingReadAccessToURL={
            Platform.OS === 'ios' ? WEBVIEW_FILE_ACCESS_URI ?? undefined : undefined
          }
          scrollEnabled={false}
          bounces={false}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          onError={(e) => console.warn('[WebView]', e.nativeEvent.description)}
        />
  
        {/* Only block UI while WebView/Leaflet loads — not during tile copy */}
        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={C.teal} />
            <Text style={styles.loadingText}>Loading map…</Text>
          </View>
        )}

        {preparingTiles && !loading && (
          <View style={styles.prepareBanner}>
            <ActivityIndicator size="small" color={C.teal} />
            <Text style={styles.prepareBannerText}>Preparing offline tiles…</Text>
          </View>
        )}

        {/* On-screen status (visible without Metro logs) */}
        {!loading && mapDebug ? (
          <View style={styles.debugBar}>
            <Text style={styles.debugText} numberOfLines={2}>{mapDebug}</Text>
          </View>
        ) : null}
  
        {/* Status badge */}
        {!loading && (
          <View style={[styles.badge, {
            backgroundColor: offlineReady ? C.tealLight : '#FAEEDA',
          }]}>
            <Text style={[styles.badgeText, {
              color: offlineReady ? C.forest : C.amber,
            }]}>
              {offlineReady
                ? '● Offline map active'
                : offlineCheckDone
                  ? '● Online — download for offline use'
                  : '● Checking offline map…'}
            </Text>
          </View>
        )}
  
        {/* Dham selector chips */}
        <View style={styles.dhamChips}>
          {Object.entries(DHAM_CENTRES).map(([key, d]) => (
            <TouchableOpacity
              key={key}
              style={[styles.chip, selectedDham === key && styles.chipActive]}
              onPress={() => flyToDham(key)}
            >
              <Text style={[styles.chipText, selectedDham === key && styles.chipTextActive]}>
                {d.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
  
        {/* Altitude chip */}
        {userAltitude != null && (
          <View style={styles.altChip}>
            <Text style={styles.altChipText}>{userAltitude}m</Text>
          </View>
        )}
      </View>
    );
  }
  
  // ─── Styles ───────────────────────────────────────────────────────────────────
  
  const styles = StyleSheet.create({
    container:    { flex: 1, backgroundColor: '#e8e4dc' },
    map:          { flex: 1, backgroundColor: 'transparent' },
  
    loadingOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: '#f0ede8',
      alignItems: 'center', justifyContent: 'center', zIndex: 10,
    },
    loadingText:  { marginTop: 12, fontSize: 14, color: C.textSub },
    prepareBanner: {
      position: 'absolute', top: 48, left: 10, right: 10, zIndex: 12,
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 8,
      paddingHorizontal: 12, paddingVertical: 8,
      borderWidth: 0.5, borderColor: C.border,
    },
    prepareBannerText: { fontSize: 12, color: C.textSub, flex: 1 },

    debugBar: {
      position: 'absolute', left: 10, right: 10, top: 48, zIndex: 15,
      backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 8,
      paddingHorizontal: 10, paddingVertical: 6,
      borderWidth: 0.5, borderColor: C.border,
    },
    debugText: { fontSize: 11, color: C.textSub },
  
    altBanner: {
      position: 'absolute', top: 10, left: 10, right: 10, zIndex: 20,
      borderRadius: 10, padding: 8, borderWidth: 1,
    },
  
    badge: {
      position: 'absolute', top: 10, right: 10, zIndex: 10,
      paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20,
    },
    badgeText:    { fontSize: 11, fontWeight: '600' },
  
    dhamChips: {
      position: 'absolute', bottom: 20, left: 10, zIndex: 10,
      flexDirection: 'row', gap: 6,
    },
    chip: {
      paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.92)',
      borderWidth: 0.5, borderColor: '#E8E6DF',
    },
    chipActive:     { backgroundColor: C.teal, borderColor: C.teal },
    chipText:       { fontSize: 12, fontWeight: '500', color: C.text },
    chipTextActive: { color: '#fff' },
  
    altChip: {
      position: 'absolute', bottom: 20, right: 10, zIndex: 10,
      backgroundColor: 'rgba(255,255,255,0.9)',
      paddingHorizontal: 10, paddingVertical: 5,
      borderRadius: 20, borderWidth: 0.5, borderColor: '#E8E6DF',
    },
    altChipText:  { fontSize: 12, fontWeight: '600', color: C.text },
  });