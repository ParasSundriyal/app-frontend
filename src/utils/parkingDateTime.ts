/** Local calendar date/time helpers for parking (device timezone = real-world clock). */

export function parseParkingInstant(value: string | Date | number | null | undefined): Date | null {
  if (value == null || value === '') return null;
  const d = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** YYYY-MM-DD in local timezone (not UTC). */
export function formatLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatLocalTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatLocalDateTime(d: Date): string {
  return d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

/** Midnight at start of the local calendar day. */
export function startOfLocalDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/** Merge calendar day from `datePart` with clock time from `timePart` (local). */
export function combineLocalDateAndTime(datePart: Date, timePart: Date): Date {
  const d = startOfLocalDay(datePart);
  d.setHours(timePart.getHours(), timePart.getMinutes(), 0, 0);
  return d;
}

export function parkingDurationMs(entry: Date, exit: Date): number {
  return Math.max(0, exit.getTime() - entry.getTime());
}

export function parkingDurationMinutes(entry: Date, exit: Date): number {
  return Math.max(1, Math.round(parkingDurationMs(entry, exit) / 60000));
}

/** If end clock is before/equal start on same day, treat as next calendar day. */
export function normalizeEndAfterStart(entry: Date, endClock: Date): Date {
  let end = combineLocalDateAndTime(entry, endClock);
  if (end.getTime() <= entry.getTime()) {
    end = new Date(end.getTime() + 24 * 60 * 60 * 1000);
  }
  return end;
}

export function buildParkingWindow(
  bookDate: Date,
  startTime: Date,
  durationHours: number,
): { entry: Date; exit: Date } {
  const entry = combineLocalDateAndTime(bookDate, startTime);
  const exit = new Date(entry.getTime() + Math.max(1, durationHours) * 60 * 60 * 1000);
  return { entry, exit };
}
