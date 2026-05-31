// MapScreen.jsx
// Final version — wraps OfflineMapView with route selector sheet

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Modal, SafeAreaView
} from 'react-native';
import OfflineMapView from '../../components/OfflineMapView';
import { TREK_ROUTES, getRoutesForDham, getDifficultyColor } from '../../data/trekRoutes';
import { TOKENS } from '../../theme/tokens';

const C = {
  forest: TOKENS.colors.forest,
  teal: TOKENS.colors.teal,
  tealLight: TOKENS.colors.tealLight,
  amber: TOKENS.colors.amber,
  danger: TOKENS.colors.danger,
  card: TOKENS.colors.card,
  border: TOKENS.colors.border,
  text: TOKENS.colors.text,
  textSub: TOKENS.colors.textSub,
};

export default function MapScreen({ route: navRoute, navigation }) {
  const params = navRoute?.params ?? {};

  const [selectedRoute,  setSelectedRoute]  = useState(null);
  const [selectedDham,   setSelectedDham]   = useState(params.initialDham ?? 'kedarnath');
  const [sheetVisible,   setSheetVisible]   = useState(false);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: TOKENS.colors.bgSecondary }}>
      <View style={{ flex: 1 }}>

        {/* The map — takes all available space */}
        <OfflineMapView
          style={{ flex: 1 }}
          initialDham={selectedDham}
          selectedRoute={selectedRoute}
        />

        {/* Route selector FAB */}
        <TouchableOpacity
          style={styles.routeFab}
          onPress={() => setSheetVisible(true)}
        >
          <Text style={styles.routeFabText}>
            {selectedRoute ? '✕ ' + selectedRoute.name.split(' ')[0] : '↗ Routes'}
          </Text>
        </TouchableOpacity>

        {/* Download FAB */}
        <TouchableOpacity
          style={styles.downloadFab}
          onPress={() => navigation.navigate('MapDownload')}
        >
          <Text style={styles.downloadFabText}>↓</Text>
        </TouchableOpacity>

        {/* Route sheet modal */}
        <Modal
          visible={sheetVisible}
          animationType="slide"
          transparent
          onRequestClose={() => setSheetVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.sheet}>

              {/* Dham tabs */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.dhamTabs}
                contentContainerStyle={{ gap: 8 }}
              >
                {['yamunotri','gangotri','kedarnath','badrinath'].map(dham => (
                  <TouchableOpacity
                    key={dham}
                    style={[styles.dhamTab, selectedDham === dham && styles.dhamTabActive]}
                    onPress={() => setSelectedDham(dham)}
                  >
                    <Text style={[styles.dhamTabText,
                      selectedDham === dham && styles.dhamTabTextActive]}>
                      {dham.charAt(0).toUpperCase() + dham.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>
                  {selectedDham.charAt(0).toUpperCase() + selectedDham.slice(1)} routes
                </Text>
                <TouchableOpacity onPress={() => setSheetVisible(false)}>
                  <Text style={styles.closeBtn}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                style={{ maxHeight: 360 }}
                showsVerticalScrollIndicator={false}
              >
                {getRoutesForDham(selectedDham).map(route => (
                  <TouchableOpacity
                    key={route.id}
                    style={[styles.routeCard,
                      selectedRoute?.id === route.id && {
                        borderColor: route.color, borderWidth: 1.5
                      }
                    ]}
                    onPress={() => {
                      setSelectedRoute(
                        selectedRoute?.id === route.id ? null : route
                      );
                      setSheetVisible(false);
                    }}
                  >
                    <View style={styles.routeCardTop}>
                      <View style={[styles.routeDot, { backgroundColor: route.color }]}/>
                      <Text style={styles.routeName} numberOfLines={1}>
                        {route.name}
                      </Text>
                      <Text style={[styles.diffBadge,
                        { color: getDifficultyColor(route.difficulty) }]}>
                        {route.difficulty}
                      </Text>
                    </View>
                    <Text style={styles.routeMeta}>
                      {route.distance}km · {route.durationOneWay}
                    </Text>
                    <Text style={styles.routeDesc} numberOfLines={2}>
                      {route.description}
                    </Text>
                    {route.permitRequired && (
                      <Text style={styles.permitNote}>⚠ Permit required</Text>
                    )}
                  </TouchableOpacity>
                ))}

                {selectedRoute && (
                  <TouchableOpacity
                    style={styles.clearRouteBtn}
                    onPress={() => { setSelectedRoute(null); setSheetVisible(false); }}
                  >
                    <Text style={styles.clearRouteBtnText}>Clear selected route</Text>
                  </TouchableOpacity>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  routeFab: {
    position: 'absolute', right: 14, bottom: 70, zIndex: 10,
    backgroundColor: C.teal, borderRadius: TOKENS.radius.full,
    paddingHorizontal: 14, paddingVertical: 10,
  },
  routeFabText:    { color: '#fff', fontSize: 13, fontWeight: '600' },

  downloadFab: {
    position: 'absolute', right: 14, bottom: 120, zIndex: 10,
    backgroundColor: TOKENS.colors.card, borderRadius: TOKENS.radius.full,
    width: 44, height: 44, alignItems: 'center', justifyContent: 'center',
    borderWidth: 0.5, borderColor: C.border,
  },
  downloadFabText: { fontSize: 18, color: C.text },

  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: C.card,
    borderTopLeftRadius: TOKENS.radius.xl, borderTopRightRadius: TOKENS.radius.xl,
    padding: 16, paddingBottom: 32,
  },
  dhamTabs: { marginBottom: 12 },
  dhamTab: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: TOKENS.radius.full,
    borderWidth: 0.5, borderColor: C.border, backgroundColor: C.card,
  },
  dhamTabActive:     { backgroundColor: C.teal, borderColor: C.teal },
  dhamTabText:       { fontSize: 13, color: C.textSub },
  dhamTabTextActive: { color: '#fff', fontWeight: '600' },

  sheetHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 12,
  },
  sheetTitle:   { fontSize: 16, fontWeight: '600', color: C.text },
  closeBtn:     { fontSize: 20, color: C.textSub, padding: 4 },

  routeCard: {
    padding: 12, borderRadius: TOKENS.radius.md, borderWidth: 0.5,
    borderColor: C.border, marginBottom: 8, backgroundColor: C.card,
  },
  routeCardTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  routeDot:     { width: 8, height: 8, borderRadius: 4 },
  routeName:    { flex: 1, fontSize: 14, fontWeight: '600', color: C.text },
  diffBadge:    { fontSize: 11, fontWeight: '600' },
  routeMeta:    { fontSize: 12, color: C.textSub, marginBottom: 2 },
  routeDesc:    { fontSize: 12, color: C.textSub, lineHeight: 16 },
  permitNote:   { fontSize: 11, color: C.amber, marginTop: 4 },

  clearRouteBtn: {
    alignItems: 'center', padding: 12,
    borderTopWidth: 0.5, borderColor: C.border, marginTop: 4,
  },
  clearRouteBtnText: { fontSize: 14, color: C.danger },
});