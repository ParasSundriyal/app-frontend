import React, { useEffect, useState } from 'react';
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
import { colors, radius, shadows, spacing, typography } from '../theme';

function extractPassIdFromQR(data: string): string {
  const trimmed = data.trim();
  if (!trimmed) return '';
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed.passId) return String(parsed.passId);
  } catch {
    // Not JSON, use as-is or parse URL
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    const parts = trimmed.split('/').filter(Boolean);
    return parts[parts.length - 1] || trimmed;
  }
  return trimmed;
}

type Tab = 'slots' | 'scan' | 'passes';

interface Checkpoint {
  _id: string;
  name: string;
  location?: string;
}

interface Slot {
  hour: number;
  start: string;
  end: string;
  capacity: number;
  available: number;
  booked: number;
  price: number;
  isActive: boolean;
  isPast: boolean;
}

interface SlotConfig {
  _id: string;
  hour: number;
  capacity: number;
  price: number | null;
  isActive: boolean;
}

interface Pass {
  id: string;
  passId: string;
  status: string;
  checkpoint?: { name: string };
  vehicleOwnerName?: string;
  vehicleNumber?: string;
  vehicleOwnerPhone?: string;
  timeSlot?: { start: string; end: string };
  verifiedAt?: string;
  createdAt?: string;
}

const getTodayDate = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

function formatDateSafe(value: string | number | undefined): string {
  if (value == null) return '';
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString();
  } catch {
    return String(value);
  }
}

const YYYY_MM_DD = /^\d{4}-\d{2}-\d{2}$/;
function isValidDateString(s: string): boolean {
  if (!s || !YYYY_MM_DD.test(s)) return false;
  const d = new Date(s);
  return !Number.isNaN(d.getTime());
}

export const AdminHourlyPassScreen: React.FC = () => {
  const [tab, setTab] = useState<Tab>('slots');

  const [checkpoints, setCheckpoints] = useState<Checkpoint[]>([]);
  const [selectedCheckpoint, setSelectedCheckpoint] = useState('');
  const [selectedDate, setSelectedDate] = useState(getTodayDate());
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotConfigs, setSlotConfigs] = useState<SlotConfig[]>([]);
  const [loadingCheckpoints, setLoadingCheckpoints] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [scanPassId, setScanPassId] = useState('');
  const [scannedPass, setScannedPass] = useState<Pass | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [cameraModalVisible, setCameraModalVisible] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  const [passes, setPasses] = useState<Pass[]>([]);
  const [loadingPasses, setLoadingPasses] = useState(false);
  const [passFilters, setPassFilters] = useState({
    status: '',
    checkpointId: '',
    startDate: '',
    endDate: '',
    vehicleNumber: '',
  });
  const [passPagination, setPassPagination] = useState({
    page: 1,
    limit: 20,
    totalCount: 0,
    totalPages: 0,
  });

  const [slotConfigModal, setSlotConfigModal] = useState(false);
  const [selectedSlotForConfig, setSelectedSlotForConfig] = useState<Slot | null>(null);
  const [slotConfigForm, setSlotConfigForm] = useState({
    capacity: 50,
    price: '',
    isActive: true,
  });
  const [savingConfig, setSavingConfig] = useState(false);
  const [msg, setMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoadingCheckpoints(true);
      try {
        const res = await api.checkpoints.getAll();
        setCheckpoints(res.checkpoints ?? []);
      } catch (e: any) {
        setMsg({ type: 'error', text: e?.message || 'Failed to load checkpoints' });
      } finally {
        setLoadingCheckpoints(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (selectedCheckpoint && selectedDate && isValidDateString(selectedDate)) {
      const fetchSlots = async () => {
        setLoadingSlots(true);
        try {
          const res = await api.hourlyPasses.getSlots(selectedCheckpoint, selectedDate);
          setSlots(res.slots ?? []);
        } catch (e: any) {
          setMsg({ type: 'error', text: e?.message || 'Failed to load slots' });
        } finally {
          setLoadingSlots(false);
        }
      };
      const fetchConfigs = async () => {
        try {
          const res = await api.hourlyPasses.getSlotConfigs(selectedCheckpoint, selectedDate);
          setSlotConfigs(res.slots ?? []);
        } catch {
          setSlotConfigs([]);
        }
      };
      fetchSlots();
      fetchConfigs();
    } else {
      setSlots([]);
      setSlotConfigs([]);
    }
  }, [selectedCheckpoint, selectedDate]);

  const fetchPasses = async (page: number = 1) => {
    setLoadingPasses(true);
    try {
      const res = await api.hourlyPasses.getAllPasses({
        status: passFilters.status || undefined,
        checkpointId: passFilters.checkpointId || undefined,
        startDate: passFilters.startDate || undefined,
        endDate: passFilters.endDate || undefined,
        vehicleNumber: passFilters.vehicleNumber || undefined,
        page,
        limit: passPagination.limit,
      });
      if (res.success) {
        setPasses(res.passes ?? []);
        setPassPagination((p) => ({
          ...p,
          page: res.page ?? page,
          totalCount: res.totalCount ?? 0,
          totalPages: res.totalPages ?? 0,
        }));
      }
    } catch (e: any) {
      setMsg({ type: 'error', text: e?.message || 'Failed to load passes' });
    } finally {
      setLoadingPasses(false);
    }
  };

  useEffect(() => {
    if (tab === 'passes') fetchPasses(1);
  }, [tab, passFilters.status, passFilters.checkpointId, passFilters.startDate, passFilters.endDate, passFilters.vehicleNumber]);

  const openSlotConfig = (slot: Slot) => {
    const config = slotConfigs.find((s) => s.hour === slot.hour);
    setSelectedSlotForConfig(slot);
    setSlotConfigForm({
      capacity: config?.capacity ?? slot.capacity,
      price: config?.price != null ? String(config.price) : String(slot.price),
      isActive: config?.isActive ?? true,
    });
    setSlotConfigModal(true);
  };

  const saveSlotConfig = async () => {
    if (!selectedCheckpoint || !selectedDate || !selectedSlotForConfig || !isValidDateString(selectedDate)) return;
    setSavingConfig(true);
    setMsg(null);
    try {
      const res = await api.hourlyPasses.setSlotCapacity({
        checkpointId: selectedCheckpoint,
        date: selectedDate,
        hour: selectedSlotForConfig.hour,
        capacity: slotConfigForm.capacity,
        price: slotConfigForm.price ? parseFloat(slotConfigForm.price) : undefined,
        isActive: slotConfigForm.isActive,
      });
      if (res.success) {
        setMsg({ type: 'success', text: 'Slot configuration updated' });
        setSlotConfigModal(false);
        const resSlots = await api.hourlyPasses.getSlots(selectedCheckpoint, selectedDate);
        setSlots(resSlots.slots ?? []);
        const resConfigs = await api.hourlyPasses.getSlotConfigs(selectedCheckpoint, selectedDate);
        setSlotConfigs(resConfigs.slots ?? []);
      } else {
        setMsg({ type: 'error', text: (res as any).message || 'Update failed' });
      }
    } catch (e: any) {
      setMsg({ type: 'error', text: e?.message || 'Failed to update slot' });
    } finally {
      setSavingConfig(false);
    }
  };

  const performScan = async (passId: string) => {
    setScanError(null);
    setScannedPass(null);
    setScanning(true);
    try {
      const res = await api.hourlyPasses.scanPass(passId);
      if (res.success && res.pass) {
        setScannedPass(res.pass);
        setScanPassId(passId);
        setCameraModalVisible(false);
        fetchPasses(passPagination.page);
      } else {
        setScanError((res as any).message || 'Scan failed');
      }
    } catch (e: any) {
      setScanError(e?.message || 'Failed to scan pass');
    } finally {
      setScanning(false);
    }
  };

  const handleScanPass = async () => {
    if (!scanPassId.trim()) {
      setScanError('Enter pass ID');
      return;
    }
    await performScan(scanPassId.trim());
  };

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    const passId = extractPassIdFromQR(data);
    if (passId && !scanning) {
      performScan(passId);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return '#166534';
      case 'used': return '#1D4ED8';
      case 'expired': return '#6B7280';
      case 'cancelled': return '#B91C1C';
      default: return '#B45309';
    }
  };

  const tabButtons: { key: Tab; label: string }[] = [
    { key: 'slots', label: 'Manage Slots' },
    { key: 'scan', label: 'Scan Pass' },
    { key: 'passes', label: 'All Passes' },
  ];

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

      <View style={styles.tabRow}>
        {tabButtons.map(({ key, label }) => (
          <TouchableOpacity
            key={key}
            style={[styles.tab, tab === key && styles.tabActive]}
            onPress={() => setTab(key)}
          >
            <Text style={[styles.tabText, tab === key && styles.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {tab === 'slots' && (
          <>
            <Text style={styles.sectionTitle}>Checkpoint & Date</Text>
            {loadingCheckpoints ? (
              <ActivityIndicator style={styles.loader} />
            ) : (
              <View style={styles.pickerRow}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {checkpoints.map((cp) => (
                    <TouchableOpacity
                      key={cp._id}
                      style={[styles.chip, selectedCheckpoint === cp._id && styles.chipSelected]}
                      onPress={() => setSelectedCheckpoint(cp._id)}
                    >
                      <Text style={[styles.chipText, selectedCheckpoint === cp._id && styles.chipTextSelected]} numberOfLines={1}>{cp.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
            <Text style={styles.label}>Date</Text>
            <TextInput
              style={styles.input}
              value={selectedDate}
              onChangeText={setSelectedDate}
              placeholder="YYYY-MM-DD"
            />
            {selectedCheckpoint && selectedDate && (
              <>
                <Text style={styles.sectionTitle}>Hourly Slots</Text>
                {loadingSlots ? (
                  <ActivityIndicator style={styles.loader} />
                ) : (
                  <View style={styles.slotGrid}>
                    {slots.map((slot) => {
                      const config = slotConfigs.find((s) => s.hour === slot.hour);
                      return (
                        <View key={slot.hour} style={styles.slotCard}>
                          <Text style={styles.slotTime}>{slot.start} – {slot.end}</Text>
                          {config ? <View style={styles.badge}><Text style={styles.badgeText}>Configured</Text></View> : null}
                          <Text style={styles.slotMeta}>Cap: {slot.capacity} · Avail: {slot.available} · ₹{slot.price}</Text>
                          <TouchableOpacity style={styles.configBtn} onPress={() => openSlotConfig(slot)}>
                            <Text style={styles.configBtnText}>Configure</Text>
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </View>
                )}
              </>
            )}
          </>
        )}

        {tab === 'scan' && (
          <>
            <Text style={styles.sectionTitle}>Scan Pass</Text>
            <TouchableOpacity
              style={styles.scanQrButton}
              onPress={() => {
                if (!permission?.granted) {
                  requestPermission?.();
                } else {
                  setScanError(null);
                  setCameraModalVisible(true);
                }
              }}
            >
              <Text style={styles.scanQrButtonText}>📷 Scan QR Code</Text>
            </TouchableOpacity>
            {!permission?.granted && permission !== null && (
              <Text style={styles.permissionHint}>Camera permission required for QR scanning</Text>
            )}
            <Text style={styles.orDivider}>— or enter pass ID —</Text>
            <TextInput
              style={styles.input}
              value={scanPassId}
              onChangeText={setScanPassId}
              placeholder="Enter pass ID from QR"
              autoCapitalize="characters"
            />
            <TouchableOpacity style={styles.primaryButton} onPress={handleScanPass} disabled={scanning}>
              {scanning ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryButtonText}>Verify Pass</Text>}
            </TouchableOpacity>
            {scanError ? <Text style={styles.errorText}>{scanError}</Text> : null}
            {scannedPass && (
              <View style={styles.resultCard}>
                <Text style={styles.resultTitle}>Pass verified</Text>
                <Row label="Pass ID" value={scannedPass.passId} />
                <Row label="Status" value={scannedPass.status} valueColor={getStatusColor(scannedPass.status)} />
                {scannedPass.checkpoint?.name && <Row label="Checkpoint" value={scannedPass.checkpoint.name} />}
                {scannedPass.vehicleOwnerName && <Row label="Owner" value={scannedPass.vehicleOwnerName} />}
                {scannedPass.vehicleNumber && <Row label="Vehicle" value={scannedPass.vehicleNumber} />}
                {scannedPass.verifiedAt && (
                  <Row label="Verified at" value={formatDateSafe(scannedPass.verifiedAt)} />
                )}
              </View>
            )}
          </>
        )}

        {tab === 'passes' && (
          <>
            <Text style={styles.sectionTitle}>Filters</Text>
            <Text style={styles.label}>Status</Text>
            <View style={styles.filterRow}>
              {['', 'confirmed', 'used', 'expired', 'cancelled'].map((s) => (
                <TouchableOpacity
                  key={s || 'all'}
                  style={[styles.chip, passFilters.status === s && styles.chipSelected]}
                  onPress={() => setPassFilters((f) => ({ ...f, status: s }))}
                >
                  <Text style={[styles.chipText, passFilters.status === s && styles.chipTextSelected]}>{s || 'All'}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.label}>Checkpoint</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
              <TouchableOpacity
                style={[styles.chip, !passFilters.checkpointId && styles.chipSelected]}
                onPress={() => setPassFilters((f) => ({ ...f, checkpointId: '' }))}
              >
                <Text style={[styles.chipText, !passFilters.checkpointId && styles.chipTextSelected]}>All</Text>
              </TouchableOpacity>
              {checkpoints.map((cp) => (
                <TouchableOpacity
                  key={cp._id}
                  style={[styles.chip, passFilters.checkpointId === cp._id && styles.chipSelected]}
                  onPress={() => setPassFilters((f) => ({ ...f, checkpointId: cp._id }))}
                >
                  <Text style={[styles.chipText, passFilters.checkpointId === cp._id && styles.chipTextSelected]} numberOfLines={1}>{cp.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={styles.label}>Start / End date</Text>
            <View style={styles.row}>
              <TextInput
                style={[styles.input, styles.halfInput]}
                value={passFilters.startDate}
                onChangeText={(t) => setPassFilters((f) => ({ ...f, startDate: t }))}
                placeholder="Start YYYY-MM-DD"
              />
              <TextInput
                style={[styles.input, styles.halfInput]}
                value={passFilters.endDate}
                onChangeText={(t) => setPassFilters((f) => ({ ...f, endDate: t }))}
                placeholder="End YYYY-MM-DD"
              />
            </View>
            <Text style={styles.label}>Vehicle number</Text>
            <TextInput
              style={styles.input}
              value={passFilters.vehicleNumber}
              onChangeText={(t) => setPassFilters((f) => ({ ...f, vehicleNumber: t.toUpperCase() }))}
              placeholder="Vehicle number"
            />
            {passPagination.totalCount > 0 && (
              <Text style={styles.paginationText}>
                {((passPagination.page - 1) * passPagination.limit) + 1}–{Math.min(passPagination.page * passPagination.limit, passPagination.totalCount)} of {passPagination.totalCount}
              </Text>
            )}
            {loadingPasses ? (
              <ActivityIndicator style={styles.loader} />
            ) : passes.length === 0 ? (
              <Text style={styles.emptyText}>No passes found</Text>
            ) : (
              <View style={styles.passList}>
                {passes.map((p) => (
                  <View key={p.id} style={styles.passCard}>
                    <View style={styles.passCardHeader}>
                      <Text style={styles.passId}>{p.passId}</Text>
                      <View style={[styles.statusDot, { backgroundColor: getStatusColor(p.status) }]} />
                    </View>
                    <Text style={styles.passStatus}>{p.status}</Text>
                    {p.checkpoint?.name && <Text style={styles.passMeta}>{p.checkpoint.name}</Text>}
                    {p.vehicleNumber && <Text style={styles.passMeta}>{p.vehicleNumber}</Text>}
                  </View>
                ))}
                <View style={styles.paginationRow}>
                  <TouchableOpacity
                    style={[styles.pageBtn, passPagination.page <= 1 && styles.pageBtnDisabled]}
                    onPress={() => fetchPasses(passPagination.page - 1)}
                    disabled={passPagination.page <= 1}
                  >
                    <Text style={styles.pageBtnText}>Previous</Text>
                  </TouchableOpacity>
                  <Text style={styles.pageInfo}>Page {passPagination.page}</Text>
                  <TouchableOpacity
                    style={[styles.pageBtn, passPagination.page >= passPagination.totalPages && styles.pageBtnDisabled]}
                    onPress={() => fetchPasses(passPagination.page + 1)}
                    disabled={passPagination.page >= passPagination.totalPages}
                  >
                    <Text style={styles.pageBtnText}>Next</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </>
        )}
      </ScrollView>

      <Modal visible={slotConfigModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Configure slot</Text>
            {selectedSlotForConfig && (
              <Text style={styles.modalSubtitle}>{selectedSlotForConfig.start} – {selectedSlotForConfig.end}</Text>
            )}
            <Text style={styles.label}>Capacity</Text>
            <TextInput
              style={styles.input}
              value={String(slotConfigForm.capacity)}
              onChangeText={(t) => setSlotConfigForm((f) => ({ ...f, capacity: parseInt(t, 10) || 0 }))}
              keyboardType="number-pad"
            />
            <Text style={styles.label}>Price</Text>
            <TextInput
              style={styles.input}
              value={slotConfigForm.price}
              onChangeText={(t) => setSlotConfigForm((f) => ({ ...f, price: t }))}
              keyboardType="decimal-pad"
              placeholder="Optional"
            />
            <TouchableOpacity
              style={[styles.toggle, slotConfigForm.isActive && styles.toggleOn]}
              onPress={() => setSlotConfigForm((f) => ({ ...f, isActive: !f.isActive }))}
            >
              <Text style={styles.toggleText}>{slotConfigForm.isActive ? 'Active' : 'Inactive'}</Text>
            </TouchableOpacity>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setSlotConfigModal(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryButton} onPress={saveSlotConfig} disabled={savingConfig}>
                {savingConfig ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryButtonText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={cameraModalVisible} animationType="slide">
        <View style={styles.cameraContainer}>
          <View style={styles.cameraHeader}>
            <Text style={styles.cameraTitle}>Scan pass QR code</Text>
            <TouchableOpacity onPress={() => setCameraModalVisible(false)}>
              <Text style={styles.cameraClose}>Close</Text>
            </TouchableOpacity>
          </View>
          {permission?.granted ? (
            <CameraView
              style={styles.camera}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={cameraModalVisible ? handleBarcodeScanned : undefined}
            >
              <View style={styles.cameraOverlay}>
                <View style={styles.scanFrame} />
                <Text style={styles.scanHint}>Point camera at pass QR code</Text>
              </View>
            </CameraView>
          ) : (
            <View style={styles.cameraPlaceholder}>
              <Text style={styles.cameraPlaceholderText}>Camera permission required</Text>
              <TouchableOpacity style={styles.primaryButton} onPress={() => requestPermission?.()}>
                <Text style={styles.primaryButtonText}>Grant permission</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
};

function Row({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, valueColor ? { color: valueColor } : undefined]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FB' },
  banner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, paddingHorizontal: 16 },
  bannerError: { backgroundColor: '#FEE2E2' },
  bannerSuccess: { backgroundColor: '#D1FAE5' },
  bannerText: { flex: 1, fontSize: 13 },
  bannerDismiss: { fontSize: 13, color: '#1D4ED8', fontWeight: '600' },
  tabRow: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: '#1D4ED8' },
  tabText: { fontSize: 13, color: '#6B7280' },
  tabTextActive: { color: '#1D4ED8', fontWeight: '600' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#1F3A5F', marginBottom: 8 },
  label: { fontSize: 12, color: '#6B7280', marginTop: 8, marginBottom: 4 },
  input: { backgroundColor: '#fff', borderRadius: 12, padding: 12, fontSize: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  halfInput: { flex: 1 },
  pickerRow: { marginBottom: 8 },
  filterRow: { flexDirection: 'row', marginBottom: 8, gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#E5E7EB', marginRight: 8 },
  chipSelected: { backgroundColor: '#1D4ED8' },
  chipText: { fontSize: 13, color: '#374151' },
  chipTextSelected: { color: '#fff' },
  loader: { marginVertical: 24 },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  slotCard: { width: '48%', backgroundColor: '#fff', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#E5E7EB' },
  slotTime: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  badge: { alignSelf: 'flex-start', backgroundColor: '#D1FAE5', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, marginTop: 4 },
  badgeText: { fontSize: 10, color: '#166534' },
  slotMeta: { fontSize: 12, color: '#6B7280', marginTop: 4 },
  configBtn: { marginTop: 8, paddingVertical: 6, alignItems: 'center', borderWidth: 1, borderColor: '#1D4ED8', borderRadius: 8 },
  configBtnText: { fontSize: 13, color: '#1D4ED8' },
  scanQrButton: { backgroundColor: '#0F766E', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 8 },
  scanQrButtonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  permissionHint: { fontSize: 12, color: '#6B7280', marginBottom: 8 },
  orDivider: { fontSize: 12, color: '#9CA3AF', textAlign: 'center', marginVertical: 12 },
  primaryButton: { backgroundColor: '#1D4ED8', padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 12 },
  primaryButtonText: { color: '#fff', fontWeight: '600' },
  errorText: { color: '#B91C1C', marginTop: 8, fontSize: 13 },
  cameraContainer: { flex: 1, backgroundColor: '#000' },
  cameraHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, paddingTop: 48, backgroundColor: '#000' },
  cameraTitle: { fontSize: 18, fontWeight: '600', color: '#fff' },
  cameraClose: { fontSize: 16, color: '#60A5FA' },
  camera: { flex: 1 },
  cameraOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scanFrame: { width: 220, height: 220, borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)', borderRadius: 12 },
  scanHint: { color: '#fff', marginTop: 16, fontSize: 14 },
  cameraPlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  cameraPlaceholderText: { color: '#9CA3AF', marginBottom: 16 },
  resultCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginTop: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  resultTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  rowLabel: { fontSize: 13, color: '#6B7280' },
  rowValue: { fontSize: 13, fontWeight: '500' },
  paginationText: { fontSize: 12, color: '#6B7280', marginBottom: 8 },
  emptyText: { color: '#6B7280', marginVertical: 16, textAlign: 'center' },
  passList: { marginTop: 8 },
  passCard: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  passCardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  passId: { fontFamily: 'monospace', fontSize: 12, color: '#374151', flex: 1 },
  passStatus: { fontSize: 14, fontWeight: '600', marginTop: 4 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  passMeta: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  paginationRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  pageBtn: { paddingVertical: 8, paddingHorizontal: 16, backgroundColor: '#1D4ED8', borderRadius: 8 },
  pageBtnDisabled: { opacity: 0.5 },
  pageBtnText: { color: '#fff', fontSize: 13 },
  pageInfo: { fontSize: 13, color: '#6B7280' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '600', marginBottom: 4 },
  modalSubtitle: { fontSize: 13, color: '#6B7280', marginBottom: 16 },
  toggle: { marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: '#E5E7EB', alignItems: 'center' },
  toggleOn: { backgroundColor: '#D1FAE5' },
  toggleText: { fontSize: 14, fontWeight: '500' },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 20 },
  cancelBtn: { flex: 1, padding: 14, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#E5E7EB' },
  cancelBtnText: { color: '#374151' },
});
