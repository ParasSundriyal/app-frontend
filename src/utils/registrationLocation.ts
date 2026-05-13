import * as Location from 'expo-location';

export type LocationCapturePayload = {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
};

async function readCurrentPosition(): Promise<LocationCapturePayload | null> {
  try {
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
      mayShowUserSettingsDialog: true,
    });

    return {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
      accuracyMeters:
        pos.coords.accuracy != null && Number.isFinite(pos.coords.accuracy)
          ? pos.coords.accuracy
          : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * One-shot foreground location for registration (always asks permission if needed).
 * Coordinates go to your API; server stores geohashes in Firestore, not raw GPS.
 */
export async function captureApproximateLocationForRegistration(): Promise<LocationCapturePayload | null> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) {
      return null;
    }
    return readCurrentPosition();
  } catch {
    return null;
  }
}

/**
 * For login / periodic pings: use existing permission when possible, avoid re-prompting every 30 min.
 */
export async function captureLocationForPing(): Promise<LocationCapturePayload | null> {
  try {
    const existing = await Location.getForegroundPermissionsAsync();
    if (!existing.granted) {
      const req = await Location.requestForegroundPermissionsAsync();
      if (!req.granted) {
        return null;
      }
    }
    return readCurrentPosition();
  } catch {
    return null;
  }
}
