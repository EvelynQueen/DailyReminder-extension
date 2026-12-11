import { dayKey, dayKeyDaysAgo } from "./time";
import type { DayRecord, Task } from "./types";

// Q26c: keep 7 days of daily summaries (today + the 6 days before), enough for the 7-day view (BR-17).
export const HISTORY_DAYS = 7;

export function newDay(date: string, goalMl: number): DayRecord {
  return { date, waterMl: 0, goalMl, done: 0, snoozed: 0, skipped: 0, missed: 0, byReminder: {}, milestonesShown: [], aiCalls: 0, tasksDone: 0, moodCheckins: [0, 1, 2].map(() => ({ rating: null, ratedAt: null, skipped: false })) };
}

/** RU-15: drops anything older than the 7-day view, and today itself. Sorted oldest first. */
export function pruneHistory(history: DayRecord[], now: Date): DayRecord[] {
  const oldest = dayKeyDaysAgo(now, HISTORY_DAYS - 1);
  const today = dayKey(now);
  return history.filter((d) => d.date >= oldest && d.date < today).sort((a, b) => a.date.localeCompare(b.date));
}

// RU-15: a new day starts at 00:00 local time. Today's totals reset and the past day's summary is kept.
export function rollDay(
  today: DayRecord | null,
  history: DayRecord[],
  now: Date,
  goalMl: number,
  tasksDoneOn: (date: string) => number,
): { today: DayRecord; history: DayRecord[]; rolled: boolean } {
  const key = dayKey(now);
  if (today && today.date === key) return { today, history, rolled: false };
  const kept = today ? [...history.filter((d) => d.date !== today.date), { ...today, tasksDone: tasksDoneOn(today.date) }] : history;
  return { today: newDay(key, goalMl), history: pruneHistory(kept, now), rolled: true };
}

/** BR-17: the last 7 days, oldest first, ending with today. */
export function lastSevenDays(today: DayRecord, history: DayRecord[]): DayRecord[] {
  const now = new Date(`${today.date}T12:00:00`);
  return [...pruneHistory(history, now), today].slice(-HISTORY_DAYS);
}

/** BR-16: water goal hit for that day. */
export function goalHit(day: DayRecord): boolean {
  return day.goalMl > 0 && day.waterMl >= day.goalMl;
}

/** BR-16 / BR-23: number of tasks marked done on a given day. */
export function tasksDoneOn(tasks: Task[], date: string): number {
  return tasks.filter((t) => t.doneAt !== null && dayKey(new Date(t.doneAt)) === date).length;
}

// RU-26: a mood rating is a whole number from 1 to 5.
export function isValidMood(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= 5;
}
