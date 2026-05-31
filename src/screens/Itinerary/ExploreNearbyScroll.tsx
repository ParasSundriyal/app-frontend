import React from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ITINERARY_THEME as T } from './itineraryTheme';

export type NearbyPoi = {
  xid?: string;
  name: string;
  category?: string;
  description?: string;
  image?: string | null;
  distanceKm?: number | null;
};

export const ExploreNearbyScroll: React.FC<{
  dham: string;
  items: NearbyPoi[];
  onAdd?: (poi: NearbyPoi) => void;
}> = ({ dham, items, onAdd }) => {
  if (!items?.length) return null;
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Explore nearby · {dham}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {items.map((p, i) => (
          <View key={p.xid || i} style={styles.card}>
            {p.image ? (
              <Image source={{ uri: p.image }} style={styles.img} />
            ) : (
              <View style={styles.imgPlaceholder}>
                <Text>📍</Text>
              </View>
            )}
            <Text style={styles.name} numberOfLines={2}>
              {p.name}
            </Text>
            <Text style={styles.meta}>
              {p.category || 'place'}
              {p.distanceKm != null ? ` · ${p.distanceKm} km` : ''}
            </Text>
            {onAdd ? (
              <TouchableOpacity style={styles.addBtn} onPress={() => onAdd(p)}>
                <Text style={styles.addText}>➕ Add</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { marginTop: 8, marginBottom: 4 },
  title: { fontSize: 13, fontWeight: '700', color: T.green, marginBottom: 8 },
  card: {
    width: 140,
    marginRight: 10,
    backgroundColor: T.white,
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: T.border,
  },
  img: { width: '100%', height: 72, borderRadius: 8 },
  imgPlaceholder: {
    width: '100%',
    height: 72,
    borderRadius: 8,
    backgroundColor: T.greenLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 12, fontWeight: '700', marginTop: 6, color: T.text },
  meta: { fontSize: 10, color: T.textMuted, marginTop: 2 },
  addBtn: {
    marginTop: 6,
    backgroundColor: T.saffronLight,
    paddingVertical: 4,
    borderRadius: 6,
    alignItems: 'center',
  },
  addText: { fontSize: 11, fontWeight: '700', color: T.saffronDark },
});
