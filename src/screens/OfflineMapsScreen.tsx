import React from 'react';
import { Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { UrlTile, type Region } from 'react-native-maps';
import { colors, radius, spacing, typography } from '../theme';

/**
 * OSM-style raster tiles (Carto Voyager) — no Mapbox/Google fees for this layer.
 * @see https://wiki.openstreetmap.org/wiki/Tile_servers
 */
const OSM_TILE_TEMPLATE =
  'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png';

const INITIAL_REGION: Region = {
  latitude: 30.9,
  longitude: 79.2,
  latitudeDelta: 2.6,
  longitudeDelta: 2.6,
};

export const OfflineMapsScreen: React.FC = () => {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <Text style={styles.title}>Trail map</Text>
      <Text style={styles.body}>
        OpenStreetMap data via Carto basemaps (online). Pan and zoom around the Char Dham region. True
        offline caching can be added later (e.g. tile store or MapLibre).
      </Text>

      <View style={styles.mapWrap}>
        <MapView
          style={styles.map}
          initialRegion={INITIAL_REGION}
          mapType={Platform.OS === 'android' ? 'none' : 'standard'}
          rotateEnabled={false}
          pitchEnabled={false}
          showsPointsOfInterest={false}
          showsBuildings={false}
        >
          <UrlTile
            urlTemplate={OSM_TILE_TEMPLATE}
            maximumZ={19}
            flipY={false}
            shouldReplaceMapContent={Platform.OS === 'ios'}
          />
        </MapView>
      </View>

      <PressableAttribution />
    </ScrollView>
  );
};

function PressableAttribution() {
  return (
    <View style={styles.note}>
      <Text style={styles.noteTitle}>Map data</Text>
      <Text style={styles.body}>
        ©{' '}
        <Text style={styles.link} onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')}>
          OpenStreetMap
        </Text>{' '}
        contributors, © CARTO. Host your own tile server or use a commercial CDN for very high traffic.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['2xl'] },
  title: { fontSize: typography['2xl'], fontWeight: '700', marginBottom: spacing.md },
  body: { fontSize: typography.base, color: colors.neutral[600], lineHeight: 24, marginBottom: spacing.md },
  mapWrap: {
    height: 280,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.lg,
  },
  map: { flex: 1 },
  note: {
    backgroundColor: colors.primarySubtle,
    padding: spacing.lg,
    borderRadius: radius.lg,
  },
  noteTitle: { fontWeight: '600', marginBottom: spacing.sm, color: colors.primaryDark },
  link: { color: colors.primary, fontWeight: '600' },
});
