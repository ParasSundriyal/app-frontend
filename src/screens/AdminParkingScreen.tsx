import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { api } from '../api/client';

function extractBookingIdFromQR(data: string): string {
  const trimmed = data.trim();
  if (!trimmed) return '';
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed.bookingId) return String(parsed.bookingId);
  } catch {
    // not JSON
  }
  return trimmed;
}

interface ParkingArea {
  _id: string;
  name: string;
  location: string;
  coordinates?: { lat: number; lng: number };
  totalSlots: number;
  availableSlots: number;
}

interface ParkingSlot {
  id: string;
  slotNumber: string;
  status: string;
  size: string;
  pricePerDay: number;
  location: string;
}

export const AdminParkingScreen: React.FC = () => {
  const [areas, setAreas] = useState<ParkingArea[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedArea, setSelectedArea] = useState<ParkingArea | null>(null);
  const [editingArea, setEditingArea] = useState<ParkingArea | null>(null);
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [areaModal, setAreaModal] = useState(false);
  const [slotModal, setSlotModal] = useState(false);
  const [editSlotModal, setEditSlotModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'area' | 'slot'; areaId?: string; slotId?: string } | null>(null);

  const [areaForm, setAreaForm] = useState({
    name: '',
    location: '',
    lat: '',
    lng: '',
    totalSlots: '',
  });
  const [slotForm, setSlotForm] = useState({
    slotNumber: '',
    size: 'Standard' as 'Standard' | 'Large',
    pricePerDay: '',
    location: '',
  });
  const [editSlotForm, setEditSlotForm] = useState<{
    slotId: string;
    slotNumber: string;
    size: 'Standard' | 'Large';
    pricePerDay: number;
    location: string;
    status: string;
  } | null>(null);

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const [scanModal, setScanModal] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const scanLockRef = useRef(false);

  const fetchAreas = async () => {
    setLoading(true);
    try {
      const res = await api.parking.getAreas();
      setAreas(res.areas ?? []);
    } catch (e: any) {
      setMsg({ type: 'error', text: e?.message || 'Failed to load areas' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAreas();
  }, []);

  const loadSlots = async (area: ParkingArea) => {
    setSelectedArea(area);
    setLoadingSlots(true);
    setSlots([]);
    try {
      const res = await api.parking.getSlots(area._id, {});
      setSlots(res.slots ?? []);
    } catch (e: any) {
      setMsg({ type: 'error', text: e?.message || 'Failed to load slots' });
    } finally {
      setLoadingSlots(false);
    }
  };

  const openCreateArea = () => {
    setEditingArea(null);
    setAreaForm({ name: '', location: '', lat: '', lng: '', totalSlots: '' });
    setAreaModal(true);
  };

  const openEditArea = (area: ParkingArea) => {
    setEditingArea(area);
    setAreaForm({
      name: area.name,
      location: area.location,
      lat: area.coordinates?.lat?.toString() ?? '',
      lng: area.coordinates?.lng?.toString() ?? '',
      totalSlots: String(area.totalSlots),
    });
    setAreaModal(true);
  };

  const saveArea = async () => {
    const isEdit = !!editingArea;
    if (!areaForm.name.trim() || !areaForm.location.trim()) {
      setMsg({ type: 'error', text: 'Name and location required' });
      return;
    }
    if (!isEdit && (!areaForm.lat.trim() || !areaForm.lng.trim())) {
      setMsg({ type: 'error', text: 'Latitude and longitude required for new area' });
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      if (isEdit && editingArea) {
        const updateData: any = { name: areaForm.name.trim(), location: areaForm.location.trim() };
        if (areaForm.lat.trim() && areaForm.lng.trim()) {
          updateData.coordinates = { lat: parseFloat(areaForm.lat), lng: parseFloat(areaForm.lng) };
        }
        const res = await api.parking.updateArea(editingArea._id, updateData);
        if (res.success) {
          setMsg({ type: 'success', text: 'Area updated' });
          setAreaModal(false);
          fetchAreas();
        } else {
          setMsg({ type: 'error', text: (res as any).message || 'Update failed' });
        }
      } else {
        const res = await api.parking.createArea({
          name: areaForm.name.trim(),
          location: areaForm.location.trim(),
          coordinates: { lat: parseFloat(areaForm.lat), lng: parseFloat(areaForm.lng) },
          totalSlots: parseInt(areaForm.totalSlots, 10) || 0,
        });
        if (res.success) {
          setMsg({ type: 'success', text: 'Area created' });
          setAreaModal(false);
          fetchAreas();
        } else {
          setMsg({ type: 'error', text: (res as any).message || 'Create failed' });
        }
      }
    } catch (e: any) {
      setMsg({ type: 'error', text: e?.message || 'Request failed' });
    } finally {
      setSaving(false);
    }
  };

  const openAddSlot = () => {
    setSlotForm({ slotNumber: '', size: 'Standard', pricePerDay: '', location: '' });
    setSlotModal(true);
  };

  const addSlot = async () => {
    if (!selectedArea) return;
    if (!slotForm.slotNumber.trim() || !slotForm.location.trim() || !slotForm.pricePerDay.trim()) {
      setMsg({ type: 'error', text: 'Slot number, location and price required' });
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      const res = await api.parking.addSlots(selectedArea._id, [{
        slotNumber: slotForm.slotNumber.trim(),
        size: slotForm.size,
        pricePerDay: parseFloat(slotForm.pricePerDay),
        location: slotForm.location.trim(),
      }]);
      if (res.success) {
        setMsg({ type: 'success', text: 'Slot added' });
        setSlotModal(false);
        loadSlots(selectedArea);
      } else {
        setMsg({ type: 'error', text: (res as any).message || 'Add failed' });
      }
    } catch (e: any) {
      setMsg({ type: 'error', text: e?.message || 'Request failed' });
    } finally {
      setSaving(false);
    }
  };

  const openEditSlot = (slot: ParkingSlot) => {
    setEditSlotForm({
      slotId: slot.id,
      slotNumber: slot.slotNumber,
      size: slot.size as 'Standard' | 'Large',
      pricePerDay: slot.pricePerDay,
      location: slot.location,
      status: slot.status,
    });
    setEditSlotModal(true);
  };

  const saveEditSlot = async () => {
    if (!selectedArea || !editSlotForm) return;
    setSaving(true);
    setMsg(null);
    try {
      const res = await api.parking.updateSlot(selectedArea._id, editSlotForm.slotId, {
        slotNumber: editSlotForm.slotNumber,
        size: editSlotForm.size,
        pricePerDay: editSlotForm.pricePerDay,
        location: editSlotForm.location,
        status: editSlotForm.status,
      });
      if (res.success) {
        setMsg({ type: 'success', text: 'Slot updated' });
        setEditSlotModal(false);
        setEditSlotForm(null);
        loadSlots(selectedArea);
      } else {
        setMsg({ type: 'error', text: (res as any).message || 'Update failed' });
      }
    } catch (e: any) {
      setMsg({ type: 'error', text: e?.message || 'Request failed' });
    } finally {
      setSaving(false);
    }
  };

  const performEntryScan = async (bookingId: string) => {
    if (!bookingId.trim() || scanning) return;
    setScanning(true);
    setScanResult(null);
    setMsg(null);
    try {
      const res = await api.parking.scanBooking(bookingId.trim());
      if (res.success) {
        const p = res.booking?.parking;
        const area =
          typeof p?.areaId === 'object' && p.areaId?.name ? p.areaId.name : 'Parking';
        setScanResult(
          `✓ ${area} · Slot ${p?.slotNumber || '—'} · ${p?.vehicleNumber || ''} — timer started`,
        );
        setMsg({ type: 'success', text: res.message || 'Pass scanned at entry' });
        setScanModal(false);
      } else {
        setMsg({ type: 'error', text: res.message || 'Scan failed' });
      }
    } catch (e: any) {
      setMsg({ type: 'error', text: e?.message || 'Failed to scan pass' });
    } finally {
      setScanning(false);
      scanLockRef.current = false;
    }
  };

  const openScanModal = async () => {
    scanLockRef.current = false;
    setScanResult(null);
    if (!permission?.granted) {
      const r = await requestPermission();
      if (!r.granted) {
        setMsg({ type: 'error', text: 'Camera permission is required to scan passes' });
        return;
      }
    }
    setScanModal(true);
  };

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (scanLockRef.current || scanning) return;
    const bookingId = extractBookingIdFromQR(data);
    if (!bookingId) return;
    scanLockRef.current = true;
    void performEntryScan(bookingId);
  };

  const deleteItem = async () => {
    if (!deleteConfirm) return;
    setSaving(true);
    setMsg(null);
    try {
      if (deleteConfirm.type === 'area' && deleteConfirm.areaId) {
        const res = await api.parking.deleteArea(deleteConfirm.areaId);
        if (res.success) {
          setMsg({ type: 'success', text: 'Area deleted' });
          setDeleteConfirm(null);
          setSelectedArea(null);
          setSlots([]);
          fetchAreas();
        } else {
          setMsg({ type: 'error', text: (res as any).message || 'Delete failed' });
        }
      } else if (deleteConfirm.type === 'slot' && deleteConfirm.areaId && deleteConfirm.slotId && selectedArea) {
        const res = await api.parking.deleteSlot(deleteConfirm.areaId, deleteConfirm.slotId);
        if (res.success) {
          setMsg({ type: 'success', text: 'Slot deleted' });
          setDeleteConfirm(null);
          loadSlots(selectedArea);
        } else {
          setMsg({ type: 'error', text: (res as any).message || 'Delete failed' });
        }
      }
    } catch (e: any) {
      setMsg({ type: 'error', text: e?.message || 'Request failed' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      {msg ? (
        <View style={[styles.banner, msg.type === 'error' ? styles.bannerError : styles.bannerSuccess]}>
          <Text style={styles.bannerText}>{msg.text}</Text>
          <TouchableOpacity onPress={() => setMsg(null)}>
            <Text style={styles.bannerDismiss}>Dismiss</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={styles.topActions}>
        <TouchableOpacity style={styles.scanBtn} onPress={openScanModal}>
          <Text style={styles.scanBtnText}>Scan entry QR</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.addAreaBtn} onPress={openCreateArea}>
          <Text style={styles.addAreaBtnText}>+ Add area</Text>
        </TouchableOpacity>
      </View>

      {scanResult ? (
        <View style={styles.scanResultBanner}>
          <Text style={styles.scanResultText}>{scanResult}</Text>
        </View>
      ) : null}

      {loading ? (
        <ActivityIndicator style={styles.loader} />
      ) : (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          <Text style={styles.sectionTitle}>Areas</Text>
          {areas.map((area) => (
            <TouchableOpacity
              key={area._id}
              style={[styles.areaCard, selectedArea?._id === area._id && styles.areaCardSelected]}
              onPress={() => loadSlots(area)}
              onLongPress={() => openEditArea(area)}
            >
              <Text style={styles.areaName}>{area.name}</Text>
              <Text style={styles.areaLocation}>{area.location}</Text>
              <Text style={styles.areaMeta}>{area.availableSlots} / {area.totalSlots} slots</Text>
              <View style={styles.areaActions}>
                <TouchableOpacity onPress={() => openEditArea(area)}>
                  <Text style={styles.linkText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setDeleteConfirm({ type: 'area', areaId: area._id })}>
                  <Text style={styles.dangerText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))}

          {selectedArea && (
            <>
              <View style={styles.slotHeader}>
                <Text style={styles.sectionTitle}>Slots in {selectedArea.name}</Text>
                <TouchableOpacity style={styles.addSlotBtn} onPress={openAddSlot}>
                  <Text style={styles.addSlotBtnText}>+ Add slot</Text>
                </TouchableOpacity>
              </View>
              {loadingSlots ? (
                <ActivityIndicator style={styles.loader} />
              ) : (
                slots.map((slot) => (
                  <View key={slot.id} style={styles.slotCard}>
                    <Text style={styles.slotTitle}>Slot {slot.slotNumber}</Text>
                    <Text style={styles.slotMeta}>{slot.size} · ₹{slot.pricePerDay}/day · {slot.status}</Text>
                    <View style={styles.slotActions}>
                      <TouchableOpacity onPress={() => openEditSlot(slot)}>
                        <Text style={styles.linkText}>Edit</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => setDeleteConfirm({ type: 'slot', areaId: selectedArea._id, slotId: slot.id })}>
                        <Text style={styles.dangerText}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
            </>
          )}
        </ScrollView>
      )}

      {/* Area modal */}
      <Modal visible={areaModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{editingArea ? 'Edit area' : 'New area'}</Text>
            <Text style={styles.label}>Name</Text>
            <TextInput style={styles.input} value={areaForm.name} onChangeText={(t) => setAreaForm((f) => ({ ...f, name: t }))} placeholder="Area name" />
            <Text style={styles.label}>Location</Text>
            <TextInput style={styles.input} value={areaForm.location} onChangeText={(t) => setAreaForm((f) => ({ ...f, location: t }))} placeholder="Address" />
            <Text style={styles.label}>Latitude</Text>
            <TextInput style={styles.input} value={areaForm.lat} onChangeText={(t) => setAreaForm((f) => ({ ...f, lat: t }))} placeholder="e.g. 30.74" keyboardType="decimal-pad" />
            <Text style={styles.label}>Longitude</Text>
            <TextInput style={styles.input} value={areaForm.lng} onChangeText={(t) => setAreaForm((f) => ({ ...f, lng: t }))} placeholder="e.g. 79.49" keyboardType="decimal-pad" />
            {!editingArea && (
              <>
                <Text style={styles.label}>Total slots</Text>
                <TextInput style={styles.input} value={areaForm.totalSlots} onChangeText={(t) => setAreaForm((f) => ({ ...f, totalSlots: t }))} placeholder="0" keyboardType="number-pad" />
              </>
            )}
            <View style={styles.modalRow}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => { setAreaModal(false); setEditingArea(null); }}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryBtn} onPress={saveArea} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add slot modal */}
      <Modal visible={slotModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add slot</Text>
            <Text style={styles.label}>Slot number</Text>
            <TextInput style={styles.input} value={slotForm.slotNumber} onChangeText={(t) => setSlotForm((f) => ({ ...f, slotNumber: t }))} placeholder="e.g. A1" />
            <Text style={styles.label}>Size</Text>
            <View style={styles.row}>
              {(['Standard', 'Large'] as const).map((s) => (
                <TouchableOpacity key={s} style={[styles.chip, slotForm.size === s && styles.chipSelected]} onPress={() => setSlotForm((f) => ({ ...f, size: s }))}>
                  <Text style={[styles.chipText, slotForm.size === s && styles.chipTextSelected]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.label}>Price per day (₹)</Text>
            <TextInput style={styles.input} value={slotForm.pricePerDay} onChangeText={(t) => setSlotForm((f) => ({ ...f, pricePerDay: t }))} placeholder="0" keyboardType="decimal-pad" />
            <Text style={styles.label}>Location</Text>
            <TextInput style={styles.input} value={slotForm.location} onChangeText={(t) => setSlotForm((f) => ({ ...f, location: t }))} placeholder="Slot location" />
            <View style={styles.modalRow}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setSlotModal(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryBtn} onPress={addSlot} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Add</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit slot modal */}
      <Modal visible={editSlotModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit slot</Text>
            {editSlotForm && (
              <>
                <Text style={styles.label}>Slot number</Text>
                <TextInput style={styles.input} value={editSlotForm.slotNumber} onChangeText={(t) => setEditSlotForm((f) => f ? { ...f, slotNumber: t } : null)} />
                <Text style={styles.label}>Size</Text>
                <View style={styles.row}>
                  {(['Standard', 'Large'] as const).map((s) => (
                    <TouchableOpacity key={s} style={[styles.chip, editSlotForm.size === s && styles.chipSelected]} onPress={() => setEditSlotForm((f) => f ? { ...f, size: s } : null)}>
                      <Text style={[styles.chipText, editSlotForm.size === s && styles.chipTextSelected]}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={styles.label}>Price per day (₹)</Text>
                <TextInput style={styles.input} value={String(editSlotForm.pricePerDay)} onChangeText={(t) => setEditSlotForm((f) => f ? { ...f, pricePerDay: parseFloat(t) || 0 } : null)} keyboardType="decimal-pad" />
                <Text style={styles.label}>Location</Text>
                <TextInput style={styles.input} value={editSlotForm.location} onChangeText={(t) => setEditSlotForm((f) => f ? { ...f, location: t } : null)} />
                <Text style={styles.label}>Status</Text>
                <View style={styles.row}>
                  {['available', 'occupied', 'reserved', 'maintenance'].map((s) => (
                    <TouchableOpacity key={s} style={[styles.chip, editSlotForm.status === s && styles.chipSelected]} onPress={() => setEditSlotForm((f) => f ? { ...f, status: s } : null)}>
                      <Text style={[styles.chipText, editSlotForm.status === s && styles.chipTextSelected]}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={styles.modalRow}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={() => { setEditSlotModal(false); setEditSlotForm(null); }}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.primaryBtn} onPress={saveEditSlot} disabled={saving}>
                    {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Save</Text>}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={scanModal} animationType="slide" onRequestClose={() => setScanModal(false)}>
        <View style={styles.cameraContainer}>
          <View style={styles.cameraHeader}>
            <Text style={styles.cameraTitle}>Scan parking pass at entry</Text>
            <TouchableOpacity onPress={() => setScanModal(false)}>
              <Text style={styles.cameraClose}>Close</Text>
            </TouchableOpacity>
          </View>
          {permission?.granted ? (
            <CameraView
              style={styles.camera}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={scanModal && !scanning ? handleBarcodeScanned : undefined}
            >
              <View style={styles.cameraOverlay}>
                <View style={styles.scanFrame} />
                <Text style={styles.scanHint}>Point at pilgrim&apos;s parking QR code</Text>
              </View>
            </CameraView>
          ) : (
            <View style={styles.cameraPlaceholder}>
              <Text style={styles.cameraPlaceholderText}>Camera permission required</Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={() => requestPermission?.()}>
                <Text style={styles.primaryBtnText}>Grant permission</Text>
              </TouchableOpacity>
            </View>
          )}
          {scanning ? (
            <View style={styles.scanningOverlay}>
              <ActivityIndicator color="#fff" size="large" />
              <Text style={styles.scanningText}>Processing scan…</Text>
            </View>
          ) : null}
        </View>
      </Modal>

      {/* Delete confirm */}
      <Modal visible={!!deleteConfirm} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Delete {deleteConfirm?.type === 'area' ? 'area' : 'slot'}?</Text>
            <Text style={styles.confirmText}>This cannot be undone.</Text>
            <View style={styles.modalRow}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setDeleteConfirm(null)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.dangerBtn} onPress={deleteItem} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Delete</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FB' },
  banner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, paddingHorizontal: 16 },
  bannerError: { backgroundColor: '#FEE2E2' },
  bannerSuccess: { backgroundColor: '#D1FAE5' },
  bannerText: { flex: 1, fontSize: 13 },
  bannerDismiss: { fontSize: 13, color: '#1D4ED8', fontWeight: '600' },
  topActions: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 0,
  },
  scanBtn: {
    flex: 1,
    padding: 14,
    backgroundColor: '#166534',
    borderRadius: 12,
    alignItems: 'center',
  },
  scanBtnText: { color: '#fff', fontWeight: '700' },
  addAreaBtn: { flex: 1, padding: 14, backgroundColor: '#1D4ED8', borderRadius: 12, alignItems: 'center' },
  addAreaBtnText: { color: '#fff', fontWeight: '600' },
  scanResultBanner: {
    marginHorizontal: 16,
    marginTop: 10,
    padding: 12,
    backgroundColor: '#D1FAE5',
    borderRadius: 10,
  },
  scanResultText: { color: '#166534', fontWeight: '600', fontSize: 13 },
  cameraContainer: { flex: 1, backgroundColor: '#000' },
  cameraHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 48,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: '#111',
  },
  cameraTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  cameraClose: { color: '#93C5FD', fontSize: 15, fontWeight: '600' },
  camera: { flex: 1 },
  cameraOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scanFrame: {
    width: 220,
    height: 220,
    borderWidth: 2,
    borderColor: '#F4D33D',
    borderRadius: 16,
    backgroundColor: 'transparent',
  },
  scanHint: { color: '#fff', marginTop: 24, fontSize: 14, textAlign: 'center', paddingHorizontal: 24 },
  cameraPlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  cameraPlaceholderText: { color: '#fff', marginBottom: 16 },
  scanningOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  scanningText: { color: '#fff', fontSize: 15 },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#1F3A5F', marginTop: 16, marginBottom: 8 },
  loader: { marginVertical: 24 },
  areaCard: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  areaCardSelected: { borderColor: '#1D4ED8', borderWidth: 2 },
  areaName: { fontSize: 16, fontWeight: '600', color: '#0F172A' },
  areaLocation: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  areaMeta: { fontSize: 12, color: '#4B5563', marginTop: 4 },
  areaActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  linkText: { fontSize: 13, color: '#1D4ED8' },
  dangerText: { fontSize: 13, color: '#B91C1C' },
  slotHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  addSlotBtn: { paddingVertical: 6, paddingHorizontal: 12 },
  addSlotBtnText: { fontSize: 13, color: '#1D4ED8', fontWeight: '600' },
  slotCard: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  slotTitle: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  slotMeta: { fontSize: 12, color: '#6B7280', marginTop: 4 },
  slotActions: { flexDirection: 'row', gap: 12, marginTop: 6 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '600', marginBottom: 16 },
  label: { fontSize: 12, color: '#6B7280', marginTop: 8, marginBottom: 4 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, padding: 12, fontSize: 16 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#E5E7EB' },
  chipSelected: { backgroundColor: '#1D4ED8' },
  chipText: { fontSize: 13, color: '#374151' },
  chipTextSelected: { color: '#fff' },
  modalRow: { flexDirection: 'row', gap: 12, marginTop: 20 },
  cancelBtn: { flex: 1, padding: 14, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#E5E7EB' },
  cancelBtnText: { color: '#374151' },
  primaryBtn: { flex: 1, padding: 14, borderRadius: 12, alignItems: 'center', backgroundColor: '#1D4ED8' },
  primaryBtnText: { color: '#fff', fontWeight: '600' },
  dangerBtn: { flex: 1, padding: 14, borderRadius: 12, alignItems: 'center', backgroundColor: '#B91C1C' },
  confirmText: { fontSize: 14, color: '#6B7280', marginBottom: 16 },
});
