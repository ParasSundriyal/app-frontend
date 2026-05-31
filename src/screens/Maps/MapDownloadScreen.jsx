import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import * as FileSystem from 'expo-file-system/legacy';
import { TOKENS } from '../../theme/tokens';
import {
  cancelOfflineMapDownload,
  checkOfflineMapReady,
  deleteOfflineMap,
  downloadOfflineMap,
  getMapPackageInfo,
  pauseOfflineMapDownload,
} from '../../services/mapDownloadService';

const FALLBACK_INFO = {
  fileName: 'uttarakhand_chardham.mbtiles',
  fileSizeMB: 0,
  fileSizeBytes: 0,
  region: 'Uttarakhand — all 4 Char Dham regions',
  zoomLevels: '8 to 16',
  format: 'MBTiles (raster PNG)',
  lastUpdated: null,
};

export const MapDownloadScreen = ({ navigation }) => {
  const [info, setInfo] = useState(FALLBACK_INFO);
  const [downloaded, setDownloaded] = useState(false);
  const [storageUsedMb, setStorageUsedMb] = useState(0);
  const [statusText, setStatusText] = useState('Ready to download');
  const [phase, setPhase] = useState('idle');
  const [progress, setProgress] = useState({ percent: 0, downloaded: 0, total: 0 });
  const [isWifi, setIsWifi] = useState(true);
  const [freeDisk, setFreeDisk] = useState(null);
  const [lastDownloadedAt, setLastDownloadedAt] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      setIsWifi(state.type === 'wifi');
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const packageInfo = await getMapPackageInfo();
        setInfo(packageInfo);
      } catch {
        // keep fallback info
      }
      const free = await FileSystem.getFreeDiskStorageAsync().catch(() => null);
      setFreeDisk(free);

      const ready = await checkOfflineMapReady();
      setDownloaded(ready.ready);

      if (ready.ready && ready.mbtilesPath) {
        const file = await FileSystem.getInfoAsync(ready.mbtilesPath);
        const usedMb = file.size ? file.size / 1024 / 1024 : 0;
        setStorageUsedMb(usedMb);
        setLastDownloadedAt(new Date().toISOString());
      }
    })();
  }, []);

  const lowStorage = useMemo(() => {
    if (!freeDisk || !info.fileSizeBytes) return false;
    return freeDisk < info.fileSizeBytes * 2;
  }, [freeDisk, info.fileSizeBytes]);

  const startDownload = async () => {
    setBusy(true);
    setPhase('downloading');
    setStatusText('Starting download...');
    const result = await downloadOfflineMap({
      onStatus: (msg) => setStatusText(msg),
      onProgress: (p) => {
        setProgress(p);
        setPhase(p.phase || 'downloading');
      },
    });
    setBusy(false);

    if (!result.success) {
      setStatusText(result.error || 'Download failed');
      setPhase('error');
      return;
    }

    const ready = await checkOfflineMapReady();
    setDownloaded(ready.ready);
    setPhase('done');
    setStatusText('Map ready for offline use');
    setLastDownloadedAt(new Date().toISOString());
    if (ready.ready && ready.mbtilesPath) {
      const file = await FileSystem.getInfoAsync(ready.mbtilesPath);
      const usedMb = file.size ? file.size / 1024 / 1024 : 0;
      setStorageUsedMb(usedMb);
    }
  };

  const onPause = async () => {
    await pauseOfflineMapDownload();
    setStatusText('Download paused');
    setPhase('paused');
  };

  const onCancel = async () => {
    await cancelOfflineMapDownload();
    setProgress({ percent: 0, downloaded: 0, total: 0 });
    setStatusText('Download cancelled');
    setPhase('idle');
    setBusy(false);
  };

  const onDelete = async () => {
    await deleteOfflineMap();
    setDownloaded(false);
    setStorageUsedMb(0);
    setLastDownloadedAt(null);
    setProgress({ percent: 0, downloaded: 0, total: 0 });
    setPhase('idle');
    setStatusText('Offline map removed');
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Download offline map</Text>

      <View style={styles.card}>
        <Text style={styles.line}>Region: {info.region}</Text>
        <Text style={styles.line}>Zoom levels: {info.zoomLevels}</Text>
        <Text style={styles.line}>File size: {info.fileSizeMB} MB</Text>
        <Text style={styles.line}>Recommended: Download over Wi-Fi</Text>
      </View>

      {lowStorage ? (
        <View style={[styles.card, styles.cardDanger]}>
          <Text style={styles.warnDanger}>Low storage — free up space first.</Text>
        </View>
      ) : null}

      {!isWifi ? (
        <View style={[styles.card, styles.cardWarn]}>
          <Text style={styles.warn}>
            {`Using mobile data — ~${info.fileSizeMB || 0} MB will be used.`}
          </Text>
        </View>
      ) : null}

      {downloaded ? (
        <View style={[styles.card, styles.cardOk]}>
          <Text style={styles.ok}>Offline map is ready</Text>
          <Text style={styles.line}>
            {`Last downloaded: ${lastDownloadedAt ? new Date(lastDownloadedAt).toLocaleString() : 'Unknown'}`}
          </Text>
          <Text style={styles.line}>{`Storage used: ~${storageUsedMb.toFixed(1)} MB`}</Text>
          <View style={styles.row}>
            <Pressable style={styles.btn} onPress={startDownload}>
              <Text style={styles.btnText}>Re-download</Text>
            </Pressable>
            <Pressable style={styles.btnGhost} onPress={onDelete}>
              <Text style={styles.btnGhostText}>Delete</Text>
            </Pressable>
            <Pressable style={styles.btn} onPress={() => navigation.navigate('OfflineMaps')}>
              <Text style={styles.btnText}>Go to Map</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.status}>{statusText}</Text>
          {busy ? (
            <>
              <View style={styles.progressWrap}>
                <View style={[styles.progressFill, { width: `${progress.percent || 0}%` }]} />
              </View>
              <Text style={styles.line}>{`${progress.percent || 0}%`}</Text>
              <Text style={styles.line}>
                {`${Math.round((progress.downloaded || 0) / 1024 / 1024)} MB / ${Math.round((progress.total || 0) / 1024 / 1024)} MB`}
              </Text>
              <Text style={styles.line}>
                {phase === 'extracting'
                  ? 'Preparing tiles for offline map…'
                  : phase === 'finalizing'
                    ? 'Saving map file...'
                    : 'Downloading...'}
              </Text>
              <ActivityIndicator color="#0D9488" />
              <View style={styles.row}>
                <Pressable style={styles.btnGhost} onPress={onPause}>
                  <Text style={styles.btnGhostText}>Pause</Text>
                </Pressable>
                <Pressable style={styles.btnGhost} onPress={onCancel}>
                  <Text style={styles.btnGhostText}>Cancel</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <Pressable
              style={[styles.btn, (!isWifi && lowStorage) && styles.btnDisabled]}
              onPress={startDownload}
              disabled={lowStorage}
            >
              <Text style={styles.btnText}>Download</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
};

export default MapDownloadScreen;

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: TOKENS.colors.bg, padding: 16, gap: 10 },
  title: { fontSize: TOKENS.font.xl, fontWeight: '600', color: TOKENS.colors.text },
  card: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.lg,
    borderWidth: 0.5,
    borderColor: TOKENS.colors.border,
    padding: 12,
    gap: 6,
  },
  cardWarn: { backgroundColor: TOKENS.colors.amberLight, borderColor: TOKENS.colors.amber },
  cardDanger: { backgroundColor: TOKENS.colors.dangerLight, borderColor: TOKENS.colors.danger },
  cardOk: { backgroundColor: TOKENS.colors.tealLight, borderColor: TOKENS.colors.teal },
  line: { fontSize: TOKENS.font.xs, color: TOKENS.colors.textSub },
  ok: { fontSize: TOKENS.font.sm, fontWeight: '600', color: TOKENS.colors.forest },
  warn: { fontSize: TOKENS.font.xs, color: TOKENS.colors.amber },
  warnDanger: { fontSize: TOKENS.font.xs, color: TOKENS.colors.danger, fontWeight: '600' },
  status: { fontSize: TOKENS.font.sm, fontWeight: '600', color: TOKENS.colors.text },
  progressWrap: { height: 8, backgroundColor: TOKENS.colors.border, borderRadius: TOKENS.radius.full, overflow: 'hidden' },
  progressFill: { height: 8, backgroundColor: TOKENS.colors.teal },
  row: { flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' },
  btn: {
    backgroundColor: TOKENS.colors.teal,
    borderRadius: TOKENS.radius.full,
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnDisabled: { backgroundColor: TOKENS.colors.textHint },
  btnText: { color: TOKENS.colors.white, fontWeight: '600', fontSize: TOKENS.font.xs },
  btnGhost: {
    borderWidth: 0.5,
    borderColor: TOKENS.colors.borderMid,
    borderRadius: TOKENS.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  btnGhostText: { color: TOKENS.colors.textSub, fontWeight: '600', fontSize: TOKENS.font.xs },
});

