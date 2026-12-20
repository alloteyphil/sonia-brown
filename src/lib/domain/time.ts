import { fromZonedTime, formatInTimeZone, toZonedTime } from "date-fns-tz";
import { format, parse } from "date-fns";

/**
 * All business dates and times are in Africa/Accra. Bookings store
 * `date` ("yyyy-MM-dd") and `startTime` ("HH:mm") as Accra wall-clock values,
 * plus `startAt` (UTC epoch ms) for sorting and comparisons.
 */
export const TIMEZONE = "Africa/Accra";

export function toEpoch(date: string, time: string): number {
  return fromZonedTime(`${date}T${time}:00`, TIMEZONE).getTime();
}

export function todayInAccra(now: Date = new Date()): string {
  return formatInTimeZone(now, TIMEZONE, "yyyy-MM-dd");
}

export function weekdayOf(date: string): number {
  // 0 = Sunday ... 6 = Saturday
  return parse(date, "yyyy-MM-dd", new Date(2000, 0, 1)).getDay();
}

export function minutesOf(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function timeOf(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

const DAY_MINUTES = 24 * 60;

/** Wraps past midnight, so 20:00 + 8h is "04:00" (the next day). See `endMinutesOf`. */
export function addMinutesToTime(time: string, mins: number): string {
  return timeOf((minutesOf(time) + mins) % DAY_MINUTES);
}

/**
 * End of a booking in minutes from midnight of its start date. An end time at
 * or before the start means it finishes the next day, so this can exceed 1440.
 */
export function endMinutesOf(startTime: string, endTime: string): number {
  const end = minutesOf(endTime);
  return end <= minutesOf(startTime) ? end + DAY_MINUTES : end;
}

/** "yyyy-MM-dd" and a real calendar date (so not 2026-02-31). */
export function isValidDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  return !Number.isNaN(parse(date, "yyyy-MM-dd", new Date()).getTime());
}

/** "HH:mm", 00:00 to 23:59. */
export function isValidTime(time: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
}

export function formatDateLong(date: string): string {
  return format(parse(date, "yyyy-MM-dd", new Date()), "EEEE d MMMM yyyy");
}

export function formatDateShort(date: string): string {
  return format(parse(date, "yyyy-MM-dd", new Date()), "EEE d MMM");
}

export function formatTime12(time: string): string {
  // Older rows may hold hours past midnight, such as "24:00".
  const wrapped = timeOf(minutesOf(time) % DAY_MINUTES);
  return format(parse(wrapped, "HH:mm", new Date()), "h:mm a");
}

export function nowInAccra(now: Date = new Date()): Date {
  return toZonedTime(now, TIMEZONE);
}
