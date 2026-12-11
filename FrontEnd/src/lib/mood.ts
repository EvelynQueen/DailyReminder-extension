import { isValidMood } from "./day";
import { parseHHMM } from "./time";
import type { MoodEntry } from "./types";

// F10 Mood check-ins (BR-41 to BR-46, RU-26 to RU-29). Data stays on the device (BR-46, NFR-01).

// BR-41: 1 😫, 2 😕, 3 😐, 4 😊, 5 🤩.
export const MOOD_EMOJI = ["😫", "😕", "😐", "😊", "🤩"] as const;
export const MOOD_WORD = ["drained", "low", "okay", "good", "great"] as const;

// BR-41: default checkpoints.
export const DEFAULT_MOOD_TIMES: [string, string, string] = ["09:00", "14:00", "20:00"];

// BR-45: shown on mood screens.
export const MOOD_NOTE =
  "Mood check-ins are for your own reflection, not medical advice. If you often feel low, talk to someone you trust or a health professional.";

export function emptyCheckins(): MoodEntry[] {
  return [0, 1, 2].map(() => ({ rating: null, ratedAt: null, skipped: false }));
}

/** Older saved days have no check-ins yet. */
export function checkinsOf(day: { moodCheckins?: MoodEntry[] }): MoodEntry[] {
  return day.moodCheckins && day.moodCheckins.length === 3 ? day.moodCheckins : emptyCheckins();
}

// BR-41: the 3 times must be valid, in order (first < second < third) and all different.
export function validateMoodTimes(times: string[]): string[] {
  if (times.length !== 3) return ["Set exactly 3 check-in times."];
  const mins = times.map(parseHHMM);
  if (mins.some((m) => m === null)) return ["Each time must look like 09:00."];
  const [a, b, c] = mins as number[];
  return a < b && b < c ? [] : ["Times must be in order and all different (first < second < third)."];
}

/** Checkpoint time on the same day as `now`. */
export function checkpointAt(now: number, time: string): number {
  const d = new Date(now);
  const m = parseHHMM(time) ?? 0;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(m / 60), m % 60, 0, 0).getTime();
}

// RU-26: a checkpoint can be rated until the next checkpoint time; the last one until midnight.
export function checkpointDeadline(index: number, times: string[], now: number): number {
  if (index < times.length - 1) return checkpointAt(now, times[index + 1]);
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0).getTime();
}

export type CheckpointState = "upcoming" | "open" | "rated" | "skipped";

// RU-26: rated / open (can be rated now) / skipped (deadline passed, never 0) / upcoming.
export function checkpointState(entry: MoodEntry, index: number, times: string[], now: number): CheckpointState {
  if (entry.rating !== null) return "rated";
  if (entry.skipped || now >= checkpointDeadline(index, times, now)) return "skipped";
  return now >= checkpointAt(now, times[index]) ? "open" : "upcoming";
}

// RU-44 / BR-64: one of today's checkpoints can be rated, or re-rated, from its time until midnight,
// even after its RU-26 deadline (shown as skipped). Never before its time. A day closed at midnight
// (entries stored with skipped = true, RU-26) can no longer be rated.
export function canRate(entry: MoodEntry, index: number, times: string[], now: number): boolean {
  if (entry.skipped) return false;
  return now >= checkpointAt(now, times[index]);
}

// RU-26 / RU-44: save a rating (whole number 1-5). A new rating replaces the old one (no history).
// Returns null if the checkpoint can't be rated now.
export function applyRating(entries: MoodEntry[], index: number, rating: number, now: number, times: string[]): MoodEntry[] | null {
  if (!isValidMood(rating) || index < 0 || index > 2) return null;
  if (!canRate(entries[index], index, times, now)) return null;
  return entries.map((e, i) => (i === index ? { rating, ratedAt: now, skipped: false } : e));
}

// RU-26: at the end of a day every unrated checkpoint is stored as skipped (never 0).
export function closeDayCheckins(entries: MoodEntry[]): MoodEntry[] {
  return entries.map((e) => (e.rating === null ? { ...e, skipped: true } : e));
}

// RU-28: mean of rated checkpoints, one decimal; null when nothing is rated.
export function moodAverage(entries: MoodEntry[]): number | null {
  const rated = entries.map((e) => e.rating).filter((r): r is number => r !== null);
  if (rated.length === 0) return null;
  return Math.round((rated.reduce((a, b) => a + b, 0) / rated.length) * 10) / 10;
}

// RU-28: emoji of the nearest whole number (.5 rounds up).
export function nearestEmoji(average: number): string {
  const n = Math.min(5, Math.max(1, Math.floor(average + 0.5)));
  return MOOD_EMOJI[n - 1];
}

export type Trend = "up" | "down" | "same";

// RU-29: compare today's and yesterday's one-decimal averages; any difference counts. Null if either is missing.
export function moodTrend(today: number | null, yesterday: number | null): Trend | null {
  if (today === null || yesterday === null) return null;
  const t = Math.round(today * 10);
  const y = Math.round(yesterday * 10);
  return t > y ? "up" : t < y ? "down" : "same";
}

// BR-44: today's latest rating (the one rated most recently), or null.
export function latestMood(entries: MoodEntry[]): number | null {
  let best: MoodEntry | null = null;
  for (const e of entries) if (e.rating !== null && e.ratedAt !== null && (best === null || e.ratedAt > (best.ratedAt ?? 0))) best = e;
  return best?.rating ?? null;
}

// BR-44: mood 1 or 2 uses the gentler built-in notes.
export function isLowMood(mood: number | null | undefined): boolean {
  return mood === 1 || mood === 2;
}

export type CheckpointDecision = { kind: "show" } | { kind: "later"; at: number } | { kind: "none" };

// RU-27 / RU-06 / RU-20: when a checkpoint comes due. Inside quiet hours it waits until they end,
// if that is before its deadline; otherwise no notification (it is skipped at the deadline, RU-26).
// While the tour is open no notification is shown (it can still be rated from Summary).
export function decideCheckpoint(deadline: number, quietEnd: number | null, tourOpen: boolean): CheckpointDecision {
  if (tourOpen) return { kind: "none" };
  if (quietEnd === null) return { kind: "show" };
  return quietEnd < deadline ? { kind: "later", at: quietEnd } : { kind: "none" };
}
