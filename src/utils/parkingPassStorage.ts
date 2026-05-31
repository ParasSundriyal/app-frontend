import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../api/client';
import { parseParkingInstant, parkingDurationMinutes } from './parkingDateTime';

const KEY = 'active_parking_pass_v1';

export type ActiveParkingPass = {
  bookingId: string;
  areaName: string;
  location: string;
  slotNumber: string;
  vehicleNumber: string;
  entryTime: string;
  exitTime: string;
  amount: number;
  qrCode: string;
  /** ISO timestamp when admin scanned at entry */
  activatedAt: string | null;
  durationMinutes: number;
};

function toIso(value: unknown): string {
  const d = parseParkingInstant(value as string);
  return d ? d.toISOString() : '';
}

function bookingToPass(b: Record<string, any>): ActiveParkingPass | null {
  const p = b.parking;
  if (!p?.exitTime) return null;
  const entryAt = parseParkingInstant(p.entryTime);
  const exitAt = parseParkingInstant(p.exitTime);
  if (!exitAt) return null;
  const area = p.areaId;
  const areaName = typeof area === 'object' && area?.name ? area.name : 'Parking';
  const location = typeof area === 'object' && area?.location ? area.location : '';
  const entryIso = entryAt ? entryAt.toISOString() : exitAt.toISOString();
  return {
    bookingId: String(b._id),
    areaName,
    location,
    slotNumber: String(p.slotNumber || ''),
    vehicleNumber: String(p.vehicleNumber || ''),
    entryTime: entryIso,
    exitTime: exitAt.toISOString(),
    durationMinutes: entryAt
      ? parkingDurationMinutes(entryAt, exitAt)
      : 60,
    amount: Number(b.amount) || 0,
    qrCode: String(p.qrCode || ''),
    activatedAt: p.scannedAt ? toIso(p.scannedAt) || null : null,
  };
}

export async function saveActiveParkingPass(pass: ActiveParkingPass) {
  await AsyncStorage.setItem(KEY, JSON.stringify(pass));
}

export async function loadActiveParkingPass(): Promise<ActiveParkingPass | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const pass = JSON.parse(raw) as ActiveParkingPass;
    if (!pass?.exitTime) return null;
    if (!pass.durationMinutes && pass.entryTime) {
      const e = parseParkingInstant(pass.entryTime);
      const x = parseParkingInstant(pass.exitTime);
      if (e && x) pass.durationMinutes = parkingDurationMinutes(e, x);
    }
    const exitAt = parseParkingInstant(pass.exitTime);
    if (!exitAt || exitAt.getTime() <= Date.now()) {
      await clearActiveParkingPass();
      return null;
    }
    return pass;
  } catch {
    return null;
  }
}

export async function clearActiveParkingPass() {
  await AsyncStorage.removeItem(KEY);
}

/** Pull latest parking booking from API (admin scan updates scannedAt). */
export async function syncActiveParkingPassFromServer(): Promise<ActiveParkingPass | null> {
  try {
    const res = await api.parking.myBookings();
    const list = (res.bookings || []) as Record<string, any>[];
    const now = Date.now();
    const active = list.find((b) => {
      if (b.status === 'cancelled') return false;
      const exit = b.parking?.exitTime;
      const exitAt = parseParkingInstant(exit);
      return exitAt != null && exitAt.getTime() > now;
    });
    if (!active) {
      await clearActiveParkingPass();
      return null;
    }
    const pass = bookingToPass(active);
    if (!pass) return null;
    await saveActiveParkingPass(pass);
    return pass;
  } catch {
    return loadActiveParkingPass();
  }
}

export function passFromBookingResponse(
  booking: Record<string, any>,
  areaName: string,
  location: string,
): ActiveParkingPass {
  const entryAt = parseParkingInstant(booking.entryTime) ?? new Date();
  const exitAt =
    parseParkingInstant(booking.exitTime) ??
    new Date(entryAt.getTime() + 4 * 60 * 60 * 1000);
  return {
    bookingId: String(booking.id),
    areaName,
    location,
    slotNumber: String(booking.slotNumber),
    vehicleNumber: String(booking.vehicleNumber),
    entryTime: entryAt.toISOString(),
    exitTime: exitAt.toISOString(),
    durationMinutes: parkingDurationMinutes(entryAt, exitAt),
    amount: Number(booking.amount) || 0,
    qrCode: String(booking.qrCode || ''),
    activatedAt: null,
  };
}
