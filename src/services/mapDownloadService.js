import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as FileSystem from 'expo-file-system/legacy';
import { unzip } from 'react-native-zip-archive';
import { getAuthToken } from '../api/client';

const DOC_DIR = FileSystem.documentDirectory;
const TILES_DIR = DOC_DIR ? `${DOC_DIR}tiles/` : null;
const ZIP_PATH = DOC_DIR ? `${DOC_DIR}tiles_download.zip` : null;
const STATUS_KEY = 'offline_map_status';
const FALLBACK_TOKEN_KEY = 'auth_token';

let activeDownload = null;

function toNativePath(uri) {
  return typeof uri === 'string' && uri.startsWith('file://') ? uri.replace('file://', '') : uri;
}

function ensurePaths() {
  if (!TILES_DIR || !ZIP_PATH) {
    throw new Error('Device storage path unavailable. Restart app and try again.');
  }
}

function getApiBase() {
  const configuredUrl = process.env.EXPO_PUBLIC_API_URL || Constants.expoConfig?.extra?.apiBaseUrl;
  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, '').replace(/\/api$/, '');
  }
  const hostUri = Constants.expoConfig?.hostUri;
  const hostIp = hostUri ? hostUri.split(':')[0] : null;
  if (hostIp) return `http://${hostIp}:5000`;
  return 'http://10.0.2.2:5000';
}

async function resolveAuthToken() {
  const fromClient = await getAuthToken();
  if (fromClient) return fromClient;
  const legacy = await AsyncStorage.getItem(FALLBACK_TOKEN_KEY);
  return legacy || null;
}

export async function checkOfflineMapReady() {
  try {
    ensurePaths();
    const status = await AsyncStorage.getItem(STATUS_KEY);
    if (status !== 'ready') return { ready: false };

    // Some zip tools extract into `tiles/<z>/...`, others into `tiles/tiles_extracted/<z>/...`.
    const directZoomDir = await FileSystem.getInfoAsync(`${TILES_DIR}10`);
    if (directZoomDir.exists) {
      return { ready: true, tilesDir: TILES_DIR };
    }

    const nestedRoot = `${TILES_DIR}tiles_extracted/`;
    const nestedZoomDir = await FileSystem.getInfoAsync(`${nestedRoot}10`);
    if (nestedZoomDir.exists) {
      return { ready: true, tilesDir: nestedRoot };
    }

    if (!directZoomDir.exists && !nestedZoomDir.exists) {
      await AsyncStorage.removeItem(STATUS_KEY);
      return { ready: false };
    }
    return { ready: false };
  } catch {
    return { ready: false };
  }
}

export function getOfflineTileUrl(tilesDir = TILES_DIR) {
  if (!tilesDir) return null;
  const base = tilesDir.endsWith('/') ? tilesDir : `${tilesDir}/`;
  return `${base}{z}/{x}/{y}.png`;
}

export async function getMapPackageInfo() {
  const token = await resolveAuthToken();
  const res = await fetch(`${getApiBase()}/api/maps/info`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body?.error || body?.message || 'Failed to fetch map info');
  return body;
}

export async function downloadOfflineMap({ onProgress, onStatus, authToken }) {
  try {
    ensurePaths();
    onStatus?.('Checking server...');
    const token = authToken || (await resolveAuthToken());
    const info = await getMapPackageInfo();

    onStatus?.(`Downloading ${info.fileSizeMB} MB...`);
    activeDownload = FileSystem.createDownloadResumable(
      `${getApiBase()}/api/maps/tiles.zip`,
      ZIP_PATH,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      },
      ({ totalBytesWritten, totalBytesExpectedToWrite }) => {
        const percent = totalBytesExpectedToWrite
          ? Math.round((totalBytesWritten / totalBytesExpectedToWrite) * 100)
          : 0;
        onProgress?.({
          percent,
          downloaded: totalBytesWritten,
          total: totalBytesExpectedToWrite,
          phase: 'downloading',
        });
      },
    );

    const result = await activeDownload.downloadAsync();
    if (!result || (result.status !== 200 && result.status !== 206)) {
      throw new Error('Download failed or incomplete');
    }

    onStatus?.('Extracting tiles...');
    onProgress?.({ percent: 100, phase: 'extracting' });

    await FileSystem.deleteAsync(TILES_DIR, { idempotent: true });
    await FileSystem.makeDirectoryAsync(TILES_DIR, { intermediates: true });
    const unzipFrom = toNativePath(ZIP_PATH);
    const unzipTo = toNativePath(TILES_DIR);
    if (!unzipFrom || !unzipTo) {
      throw new Error('Invalid zip extraction paths.');
    }
    await unzip(unzipFrom, unzipTo);
    await FileSystem.deleteAsync(ZIP_PATH, { idempotent: true });

    await AsyncStorage.setItem(STATUS_KEY, 'ready');
    onStatus?.('Done!');
    return { success: true, tilesDir: TILES_DIR };
  } catch (error) {
    await FileSystem.deleteAsync(ZIP_PATH, { idempotent: true });
    await AsyncStorage.removeItem(STATUS_KEY);
    return { success: false, error: error?.message || 'Map download failed' };
  }
}

export async function pauseOfflineMapDownload() {
  if (activeDownload?.pauseAsync) {
    await activeDownload.pauseAsync();
  }
}

export async function cancelOfflineMapDownload() {
  ensurePaths();
  if (activeDownload?.pauseAsync) {
    await activeDownload.pauseAsync();
  }
  activeDownload = null;
  await FileSystem.deleteAsync(ZIP_PATH, { idempotent: true });
}

export async function deleteOfflineMap() {
  try {
    ensurePaths();
    await FileSystem.deleteAsync(TILES_DIR, { idempotent: true });
    await FileSystem.deleteAsync(ZIP_PATH, { idempotent: true });
    await AsyncStorage.removeItem(STATUS_KEY);
    return { success: true };
  } catch (e) {
    return { success: false, error: e?.message || 'Failed to delete offline map' };
  }
}

