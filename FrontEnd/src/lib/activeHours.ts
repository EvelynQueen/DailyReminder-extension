import { MINUTE_MS, parseHHMM } from "./time";
import type { ActiveHours, Reminder } from "./types";

// F20 / BR-66 / RU-46: optional active hours per reminder, e.g. 08:00 -> 20:00, every day.
// Outside them the reminder is not shown and not recorded (like quiet hours, RU-06).

const atMinutes = (now: number, dayOffset: number, minutes: number) => {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + dayOffset, Math.floor(minutes / 60), minutes % 60, 0, 0).getTime();
};

/** The range in minutes after midnight, or null when the reminder runs all day (no or invalid range). */
function rangeOf(r: Pick<Reminder, "activeHours">): { from: number; to: number } | null {
  if (!r.activeHours) return null;
  const from = parseHHMM(r.activeHours.from);
  const to = parseHHMM(r.activeHours.to);
  return from === null || to === null || from >= to ? null : { from, to };
}

/** RU-46: is the reminder inside its active hours at `now`? Always true without active hours. */
export function isActiveAt(r: Pick<Reminder, "activeHours">, now: number): boolean {
  const range = rangeOf(r);
  if (!range) return true;
  const d = new Date(now);
  const m = d.getHours() * 60 + d.getMinutes();
  return m >= range.from && m < range.to;
}

/**
 * RU-46: outside active hours, the next due time is one cycle after the next start time
 * (today's start if it hasn't come yet, otherwise tomorrow's). E.g. start 08:00, every 45 min: 08:45.
 */
export function nextActiveDue(r: Pick<Reminder, "activeHours" | "cycleMin">, now: number): number {
  const range = rangeOf(r);
  const cycleMs = r.cycleMin * MINUTE_MS;
  if (!range) return now + cycleMs;
  const d = new Date(now);
  const m = d.getHours() * 60 + d.getMinutes();
  const start = m < range.from ? atMinutes(now, 0, range.from) : atMinutes(now, 1, range.from);
  return start + cycleMs;
}

/** RU-46 / RU-24: today's end time of the active hours, or null when the reminder runs all day. */
export function activeEndToday(r: Pick<Reminder, "activeHours">, now: number): number | null {
  const range = rangeOf(r);
  return range ? atMinutes(now, 0, range.to) : null;
}

// BR-66: both empty (all day) or both set, valid, start before end (same day).
export function validateActiveHours(h: ActiveHours | null | undefined): string[] {
  if (!h) return [];
  const from = parseHHMM(h.from);
  const to = parseHHMM(h.to);
  if (from === null || to === null) return ["Active hours need both a start and an end time, like 08:00 and 20:00."];
  if (from >= to) return ["Active hours must start before they end (same day)."];
  return [];
}
