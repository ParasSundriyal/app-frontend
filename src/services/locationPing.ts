import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, AppStateStatus } from 'react-native';
import { api } from '../api/client';
import { captureLocationForPing } from '../utils/registrationLocation';

const STORAGE_LAST_PING = 'chardham_last_location_ping_ms';
/** Avoid duplicate API calls when login + session effect run together */
const MIN_REPEAT_MS = 60_000;
/** Session / foreground pings only if this old */
const STALE_INTERVAL_MS = 30 * 60 * 1000;

let busy = false;

export async function clearLocationPingSchedule(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_LAST_PING);
}

/**
 * Sends current GPS to API; server stores geohashes in Firestore only.
 * @param force - if true (login/register), skip time-based debounce
 */
export async function performLocationPing(
  source: 'login' | 'register' | 'interval' | 'foreground' | 'session',
  options?: { force?: boolean },
): Promise<void> {
  if (busy) {
    return;
  }
  busy = true;
  try {
    const last = await AsyncStorage.getItem(STORAGE_LAST_PING);
    const lastMs = last ? parseInt(last, 10) : 0;
    const now = Date.now();

    if (!options?.force) {
      if (lastMs && now - lastMs < MIN_REPEAT_MS) {
        return;
      }
      if (
        (source === 'session' || source === 'foreground') &&
        lastMs &&
        now - lastMs < STALE_INTERVAL_MS
      ) {
        return;
      }
    }

    const loc = await captureLocationForPing();
    if (!loc) {
      return;
    }

    await api.location.ping({
      latitude: loc.latitude,
      longitude: loc.longitude,
      accuracyMeters: loc.accuracyMeters,
      source,
    });

    await AsyncStorage.setItem(STORAGE_LAST_PING, String(Date.now()));
  } catch {
    // Offline or permission denied — silent
  } finally {
    busy = false;
  }
}

/**
 * Attach 30-minute foreground interval + resume checks. Call when user is authenticated.
 */
export function attachPeriodicLocationPings(): () => void {
  const tick = () => {
    void performLocationPing('interval');
  };

  const interval = setInterval(tick, STALE_INTERVAL_MS);

  const onAppState = (state: AppStateStatus) => {
    if (state === 'active') {
      void performLocationPing('foreground');
    }
  };

  const sub = AppState.addEventListener('change', onAppState);

  return () => {
    clearInterval(interval);
    sub.remove();
  };
}
