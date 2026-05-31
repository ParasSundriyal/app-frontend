import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GenerateItineraryPayload } from '../services/itineraryAPI';

const STORAGE_KEY = 'chardham_itinerary_offline_v1';

export type OfflineItineraryRecord = {
  savedAt: string;
  result: Record<string, unknown>;
  inputParams?: GenerateItineraryPayload;
  itineraryId?: string;
};

export async function saveItineraryOffline(record: OfflineItineraryRecord): Promise<void> {
  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      ...record,
      savedAt: record.savedAt || new Date().toISOString(),
    }),
  );
}

export async function loadItineraryOffline(): Promise<OfflineItineraryRecord | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OfflineItineraryRecord;
    if (!parsed?.result?.days || !Array.isArray(parsed.result.days)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function clearItineraryOffline(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}
