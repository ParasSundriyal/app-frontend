import * as Location from 'expo-location';

let activeSubscription = null;

export async function requestLocationPermission() {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return { granted: status === 'granted' };
}

export async function getCurrentPosition() {
  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  return {
    lat: position.coords.latitude,
    lng: position.coords.longitude,
    altitude: position.coords.altitude ?? 0,
    accuracy: position.coords.accuracy ?? 0,
    timestamp: position.timestamp,
  };
}

export async function startTracking(callback, intervalMs = 5000) {
  activeSubscription = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: intervalMs,
      distanceInterval: 10,
    },
    callback,
  );
  return activeSubscription;
}

export function stopTracking(subscription = activeSubscription) {
  if (subscription?.remove) {
    subscription.remove();
  }
  if (subscription === activeSubscription) {
    activeSubscription = null;
  }
}

export function getAltitudeWarning(altitudeMeters) {
  if (altitudeMeters >= 3500) {
    return {
      level: 'danger',
      message:
        'You are above 3,500m. Risk of altitude sickness. Acclimatise for 1 hour before proceeding. Symptoms: headache, nausea, dizziness.',
    };
  }
  if (altitudeMeters >= 3000) {
    return {
      level: 'warning',
      message:
        'Above 3,000m. Walk slowly. Stay hydrated. Watch for breathlessness.',
    };
  }
  if (altitudeMeters >= 2500) {
    return {
      level: 'info',
      message: 'Above 2,500m. Begin acclimatisation.',
    };
  }
  return null;
}

export function haversineDistance(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthRadius = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadius * c;
}

