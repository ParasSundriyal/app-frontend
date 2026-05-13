import { AppState, AppStateStatus } from 'react-native';
import * as Location from 'expo-location';
import { api, getAuthToken } from '../api/client';

const INTERVAL_MS = 5 * 60 * 1000;

let intervalId: ReturnType<typeof setInterval> | null = null;
let appStateSub: { remove: () => void } | null = null;

async function sendLocation(): Promise<void> {
  try {
    const token = await getAuthToken();
    if (!token) {
      return;
    }
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    await api.location.updateActiveLocation({
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
    });
  } catch {
    // optional feature — fail silently
  }
}

function isForeground(): boolean {
  return AppState.currentState === 'active';
}

/**
 * Foreground-only crowd geofence reporting (balanced accuracy, 5-minute interval).
 * @returns true if tracking was started, false if permission denied or no token.
 */
export async function startLocationReporting(
  authToken?: string | null,
): Promise<boolean> {
  await stopLocationReporting();

  const token = authToken ?? (await getAuthToken());
  if (!token) {
    return false;
  }

  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    return false;
  }

  if (isForeground()) {
    void sendLocation();
  }

  intervalId = setInterval(() => {
    if (isForeground()) {
      void sendLocation();
    }
  }, INTERVAL_MS);

  const onAppState = (state: AppStateStatus) => {
    if (state === 'active') {
      void sendLocation();
    }
  };
  appStateSub = AppState.addEventListener('change', onAppState);

  return true;
}

export function stopLocationReporting(): void {
  if (intervalId != null) {
    clearInterval(intervalId);
    intervalId = null;
  }
  if (appStateSub) {
    appStateSub.remove();
    appStateSub = null;
  }
}
