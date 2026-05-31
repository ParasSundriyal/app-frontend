import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as SQLite from 'expo-sqlite';
import { unzipSync } from 'fflate';
import { getAuthToken } from '../api/client';

const DOC_DIR = FileSystem.documentDirectory;
export const MAPS_DIR = DOC_DIR ? `${DOC_DIR}maps/` : null;
export const MBTILES_FILENAME = 'uttarakhand_chardham.mbtiles';
export const MBTILES_PATH = MAPS_DIR ? `${MAPS_DIR}${MBTILES_FILENAME}` : null;
const MBTILES_TMP_PATH = DOC_DIR ? `${DOC_DIR}${MBTILES_FILENAME}.download` : null;
const TILES_ZIP_PATH = DOC_DIR ? `${DOC_DIR}tiles_download.zip` : null;
const LEGACY_TILES_DIR = DOC_DIR ? `${DOC_DIR}tiles/` : null;
const SQLITE_DIR = DOC_DIR ? `${DOC_DIR}SQLite/` : null;
const SQLITE_MAP_DB = 'offline_map.db';
const SQLITE_B64_MAGIC = 'U1FMaXRlIGZvcm1hdCAz';
const TILE_CACHE_DIR = DOC_DIR ? `${DOC_DIR}maptile_cache/` : null;
const TILE_CACHE_READY_MARKER = TILE_CACHE_DIR ? `${TILE_CACHE_DIR}.ready` : null;
export const WEBVIEW_FILE_ACCESS_URI = DOC_DIR;
export const TILE_CACHE_REL = 'maptile_cache';
const STATUS_KEY = 'offline_map_status';
const FALLBACK_TOKEN_KEY = 'auth_token';
// OSM 403 block page fingerprint from bad bulk downloads (all tiles same size)
const BLOCKED_TILE_SIZE = 6987;

let activeDownload = null;

function ensurePaths() {
  if (!MAPS_DIR || !MBTILES_PATH || !MBTILES_TMP_PATH) {
    throw new Error('Device storage path unavailable. Restart app and try again.');
  }
}

function normalizeDir(uri) {
  if (!uri) return uri;
  return uri.endsWith('/') ? uri : `${uri}/`;
}

function toTmsY(y, z) {
  return 2 ** z - 1 - y;
}

function isValidPngTile(data) {
  if (!data || data.length < 500) return false;
  if (data.length === BLOCKED_TILE_SIZE) return false;
  const header = data instanceof Uint8Array ? data.subarray(0, 8) : new Uint8Array(data).subarray(0, 8);
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < 8; i += 1) {
    if (header[i] !== png[i]) return false;
  }
  return true;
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

async function fetchTileFromDb(db, z, x, y) {
  const tmsY = toTmsY(y, z);
  let row = await db.getFirstAsync(
    'SELECT tile_data FROM tiles WHERE zoom_level=? AND tile_column=? AND tile_row=?',
    [z, x, tmsY],
  );
  if (!row?.tile_data) {
    row = await db.getFirstAsync(
      'SELECT tile_data FROM tiles WHERE zoom_level=? AND tile_column=? AND tile_row=?',
      [z, x, y],
    );
  }
  const data = row?.tile_data;
  if (!data) return null;
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  return isValidPngTile(bytes) ? bytes : null;
}

function toNativePath(uri) {
  if (!uri || typeof uri !== 'string') return uri;
  return uri.startsWith('file://') ? uri.replace('file://', '') : uri;
}

function base64ToUint8Array(base64) {
  if (typeof globalThis.atob === 'function') {
    const binary = globalThis.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = base64.replace(/[^A-Za-z0-9+/=]/g, '');
  const len = clean.length;
  const outLen = Math.floor((len * 3) / 4) - (clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0);
  const bytes = new Uint8Array(outLen);
  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const c0 = alphabet.indexOf(clean[i]);
    const c1 = alphabet.indexOf(clean[i + 1]);
    const c2 = alphabet.indexOf(clean[i + 2]);
    const c3 = alphabet.indexOf(clean[i + 3]);
    bytes[p++] = (c0 << 2) | (c1 >> 4);
    if (clean[i + 2] !== '=') bytes[p++] = ((c1 & 15) << 4) | (c2 >> 2);
    if (clean[i + 3] !== '=') bytes[p++] = ((c2 & 3) << 6) | c3;
  }
  return bytes;
}

/**
 * Unzip to targetDir using fflate (works in Expo Go).
 * Pure JS unzip via fflate (react-native-zip-archive removed — breaks EAS Gradle build).
 */
async function extractZipArchive(zipUri, targetDir, { onProgress } = {}) {
  const target = targetDir.endsWith('/') ? targetDir : `${targetDir}/`;

  onProgress?.({ phase: 'unzipping', percent: 0 });
  const base64 = await FileSystem.readAsStringAsync(zipUri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const zipBytes = base64ToUint8Array(base64);
  const entries = unzipSync(zipBytes);

  const paths = Object.keys(entries).filter((p) => !p.endsWith('/'));
  let written = 0;

  for (const relPath of paths) {
    const data = entries[relPath];
    if (!data?.length) continue;

    const normalized = relPath.replace(/\\/g, '/');
    const dest = `${target}${normalized}`;
    const slash = dest.lastIndexOf('/');
    if (slash > 0) {
      await FileSystem.makeDirectoryAsync(dest.slice(0, slash + 1), { intermediates: true });
    }
    await FileSystem.writeAsStringAsync(dest, bytesToBase64(data), {
      encoding: FileSystem.EncodingType.Base64,
    });
    written += 1;
    if (written % 250 === 0) {
      onProgress?.({
        phase: 'unzipping',
        written,
        total: paths.length,
      });
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  if (written < 1) {
    throw new Error('Zip file was empty or could not be read');
  }
}

/** Confirm the download is SQLite (not a JSON error page). */
export async function verifySqliteFile(fileUri, expectedSizeBytes) {
  try {
    const info = await FileSystem.getInfoAsync(fileUri);
    if (!info.exists) {
      return { ok: false, reason: 'file missing after download' };
    }
    if (info.size < 500_000) {
      return { ok: false, reason: `file too small (${info.size} bytes) — login or server error?` };
    }
    if (expectedSizeBytes && Math.abs(info.size - expectedSizeBytes) > expectedSizeBytes * 0.1) {
      return {
        ok: false,
        reason: `incomplete download (${info.size} / ${expectedSizeBytes} bytes)`,
      };
    }
    const headerB64 = await FileSystem.readAsStringAsync(fileUri, {
      encoding: FileSystem.EncodingType.Base64,
      position: 0,
      length: 24,
    });
    if (!headerB64.startsWith(SQLITE_B64_MAGIC)) {
      return { ok: false, reason: 'not a SQLite database (session expired or wrong server)' };
    }
    return { ok: true, size: info.size };
  } catch (e) {
    return { ok: false, reason: e?.message || 'verify failed' };
  }
}

/**
 * expo-sqlite on Android opens .db reliably when copied into the SQLite folder.
 * Opening .mbtiles in maps/ often creates an empty DB instead.
 */
export async function copyAndOpenMbtiles() {
  if (!SQLITE_DIR || !MBTILES_PATH) {
    return { ok: false, reason: 'storage paths unavailable', db: null, tileCount: 0 };
  }

  try {
    await FileSystem.makeDirectoryAsync(SQLITE_DIR, { intermediates: true });
    const dbCopyPath = `${SQLITE_DIR}${SQLITE_MAP_DB}`;

    const src = await FileSystem.getInfoAsync(MBTILES_PATH);
    const dst = await FileSystem.getInfoAsync(dbCopyPath);
    if (!dst.exists || dst.size !== src.size) {
      await FileSystem.deleteAsync(dbCopyPath, { idempotent: true });
      await FileSystem.copyAsync({ from: MBTILES_PATH, to: dbCopyPath });
    }

    const db = await SQLite.openDatabaseAsync(
      SQLITE_MAP_DB,
      { enableChangeListener: false },
      SQLITE_DIR,
    );
    const countRow = await db.getFirstAsync('SELECT COUNT(*) AS c FROM tiles');
    const tileCount = countRow?.c ?? 0;
    if (tileCount < 50) {
      await db.closeAsync();
      return {
        ok: false,
        reason: `map database has only ${tileCount} tiles`,
        db: null,
        tileCount: 0,
      };
    }
    return { ok: true, db, tileCount, reason: null };
  } catch (e) {
    return {
      ok: false,
      reason: e?.message || 'could not open map database',
      db: null,
      tileCount: 0,
    };
  }
}

export async function openOfflineMapDatabase() {
  try {
    ensurePaths();
    const info = await FileSystem.getInfoAsync(MBTILES_PATH);
    if (!info.exists || !info.size) {
      return { ok: false, reason: 'missing', db: null, tileCount: 0 };
    }
    const verified = await verifySqliteFile(MBTILES_PATH);
    if (!verified.ok) {
      return { ok: false, reason: verified.reason, db: null, tileCount: 0 };
    }
    return copyAndOpenMbtiles();
  } catch (e) {
    return { ok: false, reason: e?.message || 'error', db: null, tileCount: 0 };
  }
}

export async function hasOfflineMapFile() {
  try {
    if (await isTileCacheReady()) return true;
    const ready = await checkOfflineMapReady();
    if (ready.ready) return true;
    if (!LEGACY_TILES_DIR) return false;
    const direct = await FileSystem.getInfoAsync(`${LEGACY_TILES_DIR}10`);
    if (direct.exists) return true;
    const nested = await FileSystem.getInfoAsync(`${LEGACY_TILES_DIR}tiles_extracted/10`);
    return nested.exists;
  } catch {
    return false;
  }
}

function bytesToBase64(bytes) {
  const chunk = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunk) {
    const slice = bytes.subarray(i, i + chunk);
    for (let j = 0; j < slice.length; j += 1) {
      binary += String.fromCharCode(slice[j]);
    }
  }
  if (typeof globalThis.btoa === 'function') {
    return globalThis.btoa(binary);
  }
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += alphabet[b0 >> 2];
    out += alphabet[((b0 & 3) << 4) | (b1 >> 4)];
    out += i + 1 < bytes.length ? alphabet[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    out += i + 2 < bytes.length ? alphabet[b2 & 63] : '=';
  }
  return out;
}

export function getTileRelativePath(z, x, y) {
  return `${TILE_CACHE_REL}/${z}/${x}_${y}.png`;
}

async function writeTilePng(absPath, bytes) {
  const slash = absPath.lastIndexOf('/');
  if (slash > 0) {
    await FileSystem.makeDirectoryAsync(absPath.slice(0, slash + 1), { intermediates: true });
  }
  await FileSystem.writeAsStringAsync(absPath, bytesToBase64(bytes), {
    encoding: FileSystem.EncodingType.Base64,
  });
}

/** Unpack every MBTiles blob to maptile_cache/ so the WebView can load PNGs by relative URL. */
export async function extractAllTilesToCache(db, { onProgress } = {}) {
  if (!TILE_CACHE_DIR || !db) {
    return { ok: false, written: 0, error: 'No database' };
  }

  await FileSystem.makeDirectoryAsync(TILE_CACHE_DIR, { intermediates: true });

  let written = 0;
  let skipped = 0;

  try {
    for await (const row of db.getEachAsync(
      'SELECT zoom_level, tile_column, tile_row, tile_data FROM tiles',
    )) {
      const z = row.zoom_level;
      const x = row.tile_column;
      const tmsY = row.tile_row;
      const y = (2 ** z) - 1 - tmsY;
      const bytes = row.tile_data instanceof Uint8Array
        ? row.tile_data
        : new Uint8Array(row.tile_data);

      if (!isValidPngTile(bytes)) {
        skipped += 1;
        continue;
      }

      const rel = getTileRelativePath(z, x, y);
      await writeTilePng(`${TILE_CACHE_DIR}${z}/${x}_${y}.png`, bytes);
      written += 1;

      if (written % 250 === 0) {
        onProgress?.({ written, skipped, phase: 'extracting' });
      }
    }

    if (written < 100) {
      return { ok: false, written, skipped, error: 'Too few valid tiles in database' };
    }

    if (TILE_CACHE_READY_MARKER) {
      await FileSystem.writeAsStringAsync(
        TILE_CACHE_READY_MARKER,
        JSON.stringify({ written, skipped, at: Date.now() }),
      );
    }

    return { ok: true, written, skipped };
  } catch (e) {
    return { ok: false, written, skipped, error: e?.message || 'Extract failed' };
  }
}

export async function isTileCacheReady() {
  if (!TILE_CACHE_READY_MARKER) return false;
  try {
    const info = await FileSystem.getInfoAsync(TILE_CACHE_READY_MARKER);
    return info.exists;
  } catch {
    return false;
  }
}

export async function ensureTileCacheExtracted(db, { onProgress } = {}) {
  if (await isTileCacheReady()) {
    return { ok: true, fromCache: true };
  }
  if (!db) {
    return { ok: false, error: 'Database not open' };
  }
  return extractAllTilesToCache(db, { onProgress });
}

export async function checkOfflineMapReady() {
  try {
    if (await isTileCacheReady()) {
      return { ready: true, mbtilesPath: MBTILES_PATH, fromCache: true };
    }
    ensurePaths();
    const info = await FileSystem.getInfoAsync(MBTILES_PATH);
    if (!info.exists || !info.size) {
      return { ready: false };
    }
    const verified = await verifySqliteFile(MBTILES_PATH);
    return { ready: verified.ok, mbtilesPath: MBTILES_PATH, sizeBytes: info.size };
  } catch {
    return { ready: false };
  }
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

/** Walk extracted {z}/{x}/{y}.png folders and fill maptile_cache (no MBTiles required). */
async function extractPngFoldersToCache(rootDir, { onProgress } = {}) {
  if (!TILE_CACHE_DIR || !rootDir) {
    return { ok: false, written: 0, error: 'No tile cache path' };
  }

  const root = rootDir.endsWith('/') ? rootDir : `${rootDir}/`;
  await FileSystem.makeDirectoryAsync(TILE_CACHE_DIR, { intermediates: true });
  let written = 0;

  const stack = [root];
  while (stack.length) {
    const dir = stack.pop();
    let entries;
    try {
      entries = await FileSystem.readDirectoryAsync(dir);
    } catch {
      continue;
    }

    for (const name of entries) {
      const full = `${dir}${name}`;
      let info;
      try {
        info = await FileSystem.getInfoAsync(full);
      } catch {
        continue;
      }
      if (!info.exists) continue;
      if (info.isDirectory) {
        stack.push(`${full}/`);
        continue;
      }
      if (!name.endsWith('.png')) continue;

      const parts = full.replace(/\\/g, '/').split('/');
      const yName = name.replace('.png', '');
      const xName = parts[parts.length - 2];
      const zName = parts[parts.length - 3];
      if (!zName || !xName || !yName || Number.isNaN(Number(zName))) continue;

      const dest = `${TILE_CACHE_DIR}${zName}/${xName}_${yName}.png`;
      try {
        const exists = await FileSystem.getInfoAsync(dest);
        if (!exists.exists) {
          await FileSystem.makeDirectoryAsync(`${TILE_CACHE_DIR}${zName}`, {
            intermediates: true,
          });
          await FileSystem.copyAsync({ from: full, to: dest });
        }
        written += 1;
        if (written % 200 === 0) {
          onProgress?.({ written, phase: 'extracting' });
        }
      } catch {
        // skip bad file
      }
    }
  }

  if (written < 50) {
    return { ok: false, written, error: 'Too few PNG tiles in zip' };
  }
  if (TILE_CACHE_READY_MARKER) {
    await FileSystem.writeAsStringAsync(
      TILE_CACHE_READY_MARKER,
      JSON.stringify({ written, source: 'zip', at: Date.now() }),
    );
  }
  onProgress?.({ written, phase: 'done' });
  return { ok: true, written };
}

/**
 * Build WebView tile cache from extracted PNG folders (no expo-sqlite).
 * Safe on Android/Expo Go where MBTiles + SQLite crashes.
 */
export async function prepareOfflineTilesFromDisk({ onProgress } = {}) {
  if (await isTileCacheReady()) {
    return { ok: true, fromCache: true, written: 0 };
  }

  const roots = [
    LEGACY_TILES_DIR,
    LEGACY_TILES_DIR ? `${LEGACY_TILES_DIR}tiles_extracted/` : null,
  ].filter(Boolean);

  for (const tryRoot of roots) {
    try {
      const probe = await FileSystem.getInfoAsync(`${tryRoot}10`);
      if (!probe.exists) continue;
      const result = await extractPngFoldersToCache(tryRoot, { onProgress });
      if (result.ok) return result;
    } catch {
      // try next root
    }
  }

  if (Platform.OS === 'android') {
    return {
      ok: false,
      error: 'Offline tiles missing. Delete map, download again (zip package).',
    };
  }

  const opened = await openOfflineMapDatabase();
  if (!opened.ok || !opened.db) {
    return { ok: false, error: opened.reason || 'Cannot open map database' };
  }
  try {
    return await extractAllTilesToCache(opened.db, { onProgress });
  } finally {
    await opened.db.closeAsync().catch(() => {});
  }
}

async function downloadTilesZipPackage({ token, onProgress, onStatus }) {
  if (!TILES_ZIP_PATH || !LEGACY_TILES_DIR) {
    throw new Error('Storage not available');
  }

  onStatus?.('Downloading tile package (zip)…');
  await FileSystem.deleteAsync(TILES_ZIP_PATH, { idempotent: true });
  await FileSystem.deleteAsync(LEGACY_TILES_DIR, { idempotent: true });

  const dl = FileSystem.createDownloadResumable(
    `${getApiBase()}/api/maps/tiles.zip`,
    TILES_ZIP_PATH,
    { headers: token ? { Authorization: `Bearer ${token}` } : {} },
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

  const result = await dl.downloadAsync();
  if (!result || (result.status !== 200 && result.status !== 206)) {
    throw new Error('Zip download failed');
  }

  onStatus?.('Extracting tiles…');
  onProgress?.({ percent: 100, phase: 'extracting' });
  await FileSystem.makeDirectoryAsync(LEGACY_TILES_DIR, { intermediates: true });
  await extractZipArchive(TILES_ZIP_PATH, LEGACY_TILES_DIR, {
    onProgress: (p) => onProgress?.({ ...p, phase: p.phase || 'extracting' }),
  });
  await FileSystem.deleteAsync(TILES_ZIP_PATH, { idempotent: true });

  if (TILE_CACHE_DIR) {
    await FileSystem.deleteAsync(TILE_CACHE_DIR, { idempotent: true });
  }
  if (TILE_CACHE_READY_MARKER) {
    await FileSystem.deleteAsync(TILE_CACHE_READY_MARKER, { idempotent: true });
  }

  onStatus?.('Preparing tiles for map…');
  const extracted = await extractPngFoldersToCache(LEGACY_TILES_DIR, {
    onProgress: (p) => onProgress?.({ ...p, phase: 'extracting' }),
  });
  if (!extracted.ok) {
    throw new Error(extracted.error || 'Could not prepare tiles from zip');
  }

  await AsyncStorage.setItem(STATUS_KEY, 'ready');
  onStatus?.('Done!');
  return { success: true, fromZip: true, tilesWritten: extracted.written };
}

export async function downloadOfflineMap({ onProgress, onStatus, authToken }) {
  try {
    ensurePaths();
    onStatus?.('Checking server...');
    const token = authToken || (await resolveAuthToken());

    // Always use PNG zip on mobile — MBTiles + expo-sqlite crashes on Android (prepareAsync NPE)
    if (Platform.OS === 'android' || Platform.OS === 'ios') {
      return await downloadTilesZipPackage({ token, onProgress, onStatus });
    }

    const info = await getMapPackageInfo();

    if (info.packageType === 'zip') {
      return downloadTilesZipPackage({ token, onProgress, onStatus });
    }

    onStatus?.(`Downloading ${info.fileSizeMB} MB...`);
    await FileSystem.deleteAsync(MBTILES_TMP_PATH, { idempotent: true });
    await FileSystem.makeDirectoryAsync(MAPS_DIR, { intermediates: true });

    activeDownload = FileSystem.createDownloadResumable(
      `${getApiBase()}/api/maps/mbtiles`,
      MBTILES_TMP_PATH,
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

    onStatus?.('Saving map file...');
    onProgress?.({ percent: 100, phase: 'finalizing' });

    await FileSystem.deleteAsync(MBTILES_PATH, { idempotent: true });
    await FileSystem.moveAsync({ from: MBTILES_TMP_PATH, to: MBTILES_PATH });

    if (TILE_CACHE_DIR) {
      await FileSystem.deleteAsync(TILE_CACHE_DIR, { idempotent: true });
    }
    if (TILE_CACHE_READY_MARKER) {
      await FileSystem.deleteAsync(TILE_CACHE_READY_MARKER, { idempotent: true });
    }

    const verified = await verifySqliteFile(MBTILES_PATH, info.fileSizeBytes);
    if (!verified.ok) {
      await FileSystem.deleteAsync(MBTILES_PATH, { idempotent: true });
      if (info.packageType === 'zip' || verified.reason?.includes('SQLite')) {
        onStatus?.('Trying tile zip package…');
        return downloadTilesZipPackage({ token, onProgress, onStatus });
      }
      throw new Error(`Downloaded file is invalid: ${verified.reason}`);
    }

    let opened = await copyAndOpenMbtiles();
    if (!opened.ok) {
      await FileSystem.deleteAsync(MBTILES_PATH, { idempotent: true });
      onStatus?.('MBTiles unreadable — trying zip fallback…');
      try {
        return await downloadTilesZipPackage({ token, onProgress, onStatus });
      } catch (zipErr) {
        throw new Error(
          `Cannot read offline map: ${opened.reason}. Zip fallback: ${zipErr?.message || zipErr}`,
        );
      }
    }

    onStatus?.('Preparing tiles for map viewer...');
    onProgress?.({ percent: 100, phase: 'extracting' });
    const extracted = await extractAllTilesToCache(opened.db, {
      onProgress: (p) => onProgress?.({ ...p, phase: 'extracting' }),
    });
    await opened.db.closeAsync();

    if (!extracted.ok) {
      await FileSystem.deleteAsync(MBTILES_PATH, { idempotent: true });
      onStatus?.('Preparing from zip instead…');
      return downloadTilesZipPackage({ token, onProgress, onStatus });
    }

    if (LEGACY_TILES_DIR) {
      await FileSystem.deleteAsync(LEGACY_TILES_DIR, { idempotent: true });
    }

    await AsyncStorage.setItem(STATUS_KEY, 'ready');
    onStatus?.('Done!');
    return { success: true, mbtilesPath: MBTILES_PATH };
  } catch (error) {
    await FileSystem.deleteAsync(MBTILES_TMP_PATH, { idempotent: true });
    await AsyncStorage.removeItem(STATUS_KEY);
    const message = error?.message || 'Map download failed';
    if (message.includes('404') || message.includes('not found')) {
      return {
        success: false,
        error: 'Map not found on server. Ensure backend/assets/uttarakhand_chardham.mbtiles exists.',
      };
    }
    return { success: false, error: message };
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
  await FileSystem.deleteAsync(MBTILES_TMP_PATH, { idempotent: true });
}

export async function deleteOfflineMap() {
  try {
    ensurePaths();
    await FileSystem.deleteAsync(MBTILES_PATH, { idempotent: true });
    await FileSystem.deleteAsync(MBTILES_TMP_PATH, { idempotent: true });
    if (LEGACY_TILES_DIR) {
      await FileSystem.deleteAsync(LEGACY_TILES_DIR, { idempotent: true });
    }
    if (SQLITE_DIR) {
      await FileSystem.deleteAsync(`${SQLITE_DIR}${SQLITE_MAP_DB}`, { idempotent: true });
      await FileSystem.deleteAsync(`${SQLITE_DIR}${MBTILES_FILENAME}`, { idempotent: true });
    }
    if (TILES_ZIP_PATH) {
      await FileSystem.deleteAsync(TILES_ZIP_PATH, { idempotent: true });
    }
    if (TILE_CACHE_DIR) {
      await FileSystem.deleteAsync(TILE_CACHE_DIR, { idempotent: true });
    }
    if (TILE_CACHE_READY_MARKER) {
      await FileSystem.deleteAsync(TILE_CACHE_READY_MARKER, { idempotent: true });
    }
    await AsyncStorage.removeItem(STATUS_KEY);
    return { success: true };
  } catch (e) {
    return { success: false, error: e?.message || 'Failed to delete offline map' };
  }
}
