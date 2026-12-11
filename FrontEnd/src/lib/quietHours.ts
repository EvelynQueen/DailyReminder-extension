import { parseHHMM } from "./time";
import type { QuietWindow } from "./types";

// RU-06: no reminders, AI notes or quotes during quiet hours; cycles resume when quiet hours end.
// Q11a: several windows, each repeating every day or on chosen weekdays.
// A window like 22:00-07:00 crosses midnight; its weekday is the day it STARTS.

const at = (base: Date, dayOffset: number, minutes: number) =>
  new Date(base.getFullYear(), base.getMonth(), base.getDate() + dayOffset, Math.floor(minutes / 60), minutes % 60, 0, 0).getTime();

function appliesOn(w: QuietWindow, weekday: number): boolean {
  return w.days === "every" || w.days.includes(weekday);
}

/** End time (ms) of this window if `now` is inside it, otherwise null. */
function activeEnd(w: QuietWindow, now: Date): number | null {
  const s = parseHHMM(w.start);
  const e = parseHHMM(w.end);
  if (s === null || e === null || s === e) return null;
  const m = now.getHours() * 60 + now.getMinutes();
  const today = now.getDay();
  const yesterday = (today + 6) % 7;
  if (s < e) {
    return appliesOn(w, today) && m >= s && m < e ? at(now, 0, e) : null;
  }
  // Crosses midnight, e.g. 22:00-07:00.
  if (appliesOn(w, today) && m >= s) return at(now, 1, e);
  if (appliesOn(w, yesterday) && m < e) return at(now, 0, e);
  return null;
}

// RU-06: is this moment inside any quiet window?
export function isQuiet(now: Date, windows: QuietWindow[]): boolean {
  return windows.some((w) => activeEnd(w, now) !== null);
}

// RU-06: when do quiet hours end? Follows back-to-back or overlapping windows. Null if not quiet now.
export function quietEndsAt(now: number, windows: QuietWindow[]): number | null {
  let t = now;
  for (let i = 0; i < 50; i++) {
    const ends = windows.map((w) => activeEnd(w, new Date(t))).filter((x): x is number => x !== null);
    if (ends.length === 0) return t === now ? null : t;
    t = Math.max(...ends);
  }
  return t;
}

// RU-24: when does the next quiet-hours window start later today? Null if none starts before midnight.
export function nextQuietStartToday(now: Date, windows: QuietWindow[]): number | null {
  const m = now.getHours() * 60 + now.getMinutes();
  const starts = windows
    .filter((w) => appliesOn(w, now.getDay()))
    .map((w) => parseHHMM(w.start))
    .filter((s): s is number => s !== null && s > m)
    .map((s) => at(now, 0, s));
  return starts.length ? Math.min(...starts) : null;
}

// BR-06: plain-English checks before saving a window.
export function validateQuietWindow(w: QuietWindow): string[] {
  const problems: string[] = [];
  const s = parseHHMM(w.start);
  const e = parseHHMM(w.end);
  if (s === null) problems.push("Start time must look like 22:00.");
  if (e === null) problems.push("End time must look like 07:00.");
  if (s !== null && e !== null && s === e) problems.push("Start and end can't be the same time.");
  if (w.days !== "every" && w.days.length === 0) problems.push("Pick at least one day, or choose Every day.");
  return problems;
}

export const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
