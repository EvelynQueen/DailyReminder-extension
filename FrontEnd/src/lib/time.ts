// Small local-time helpers used by several rules.

export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;

const pad = (n: number) => String(n).padStart(2, "0");

/** RU-15: the day key in local time, e.g. "2026-12-11". */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** RU-15: a new day starts at 00:00 local time. */
export function nextMidnight(now: number): number {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0).getTime();
}

/** Local day key for N days before the given date. */
export function dayKeyDaysAgo(date: Date, days: number): string {
  return dayKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() - days));
}

export type DayPeriod = "morning" | "afternoon" | "evening";

/** RU-16 boundaries: morning 05:00-11:59, afternoon 12:00-17:59, evening 18:00-04:59. */
export function dayPeriod(date: Date): DayPeriod {
  const h = date.getHours();
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 18) return "afternoon";
  return "evening";
}

/** "HH:MM" to minutes after midnight, or null if not a valid time. */
export function parseHHMM(value: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

/** Short random id for stored items. */
export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
