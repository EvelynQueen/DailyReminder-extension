import { dayKey, dayKeyDaysAgo } from "./time";
import type { DayRecord, Task } from "./types";

// RU-15 (v0.9): keep 30 days of daily summaries (today + the 29 days before), for the water log (BR-65).
export const HISTORY_DAYS = 30;
// BR-17: the 7-day view; BR-65: the water log shows 7 days by default.
export const SUMMARY_DAYS = 7;

export function newDay(date: string, goalMl: number): DayRecord {
  return { date, waterMl: 0, goalMl, done: 0, snoozed: 0, skipped: 0, missed: 0, byReminder: {}, milestonesShown: [], aiCalls: 0, tasksDone: 0, moodCheckins: [0, 1, 2].map(() => ({ rating: null, ratedAt: null, skipped: false })) };
}

/** RU-15: drops anything older than 30 days, and today itself. Sorted oldest first. */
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
  return [...pruneHistory(history, now), today].slice(-SUMMARY_DAYS);
}

// BR-65: the water log, newest first, up to `days` days (today included). Days with no saved data are not listed.
export function waterLog(today: DayRecord, history: DayRecord[], days: number): DayRecord[] {
  const now = new Date(`${today.date}T12:00:00`);
  return [...pruneHistory(history, now), today].reverse().slice(0, Math.min(days, HISTORY_DAYS));
}

/** RU-45: a day gets a star when the water goal was hit (same test as BR-16). */
export const hasWaterStar = (day: DayRecord) => goalHit(day);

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

// ---------- F22 / BR-68 / RU-48: tasks done per day and per week ----------

/** RU-48: the Monday that starts the week of `date` ("YYYY-MM-DD"), as a day key. */
export function weekStart(date: string): string {
  const d = new Date(`${date}T12:00:00`);
  const sinceMonday = (d.getDay() + 6) % 7; // Monday = 0 ... Sunday = 6
  return dayKeyDaysAgo(d, sinceMonday);
}

/** The 7 day keys of the week starting on Monday `monday`. */
function weekDays(monday: string): string[] {
  const d = new Date(`${monday}T12:00:00`);
  return Array.from({ length: 7 }, (_, i) => dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i)));
}

export interface TaskWeekStats {
  today: number;
  thisWeek: number;
  lastWeek: number;
  /** Monday to Sunday of this week; null for days still to come. */
  days: { date: string; count: number | null }[];
}

// RU-48: a task counts on the day it was marked done. Today's count comes from the live task list
// (so it follows Redo and Delete); past days use the count saved at midnight (RU-15).
export function taskWeekStats(todayKey: string, tasksToday: number, history: DayRecord[]): TaskWeekStats {
  const saved = new Map(history.map((d) => [d.date, d.tasksDone]));
  const countOn = (date: string) => (date === todayKey ? tasksToday : (saved.get(date) ?? 0));
  const monday = weekStart(todayKey);
  const days = weekDays(monday).map((date) => ({ date, count: date > todayKey ? null : countOn(date) }));
  const thisWeek = days.reduce((sum, d) => sum + (d.count ?? 0), 0);
  const lastMonday = dayKeyDaysAgo(new Date(`${monday}T12:00:00`), 7);
  const lastWeek = weekDays(lastMonday).reduce((sum, date) => sum + countOn(date), 0);
  return { today: tasksToday, thisWeek, lastWeek, days };
}
