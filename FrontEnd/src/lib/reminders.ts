import { validateActiveHours } from "./activeHours";
import type { Reminder, ReminderKind } from "./types";

// RU-02 snooze: 5 minutes by default; a reminder can be snoozed at most 2 times.
export const DEFAULT_SNOOZE_MIN = 5;
export const MAX_SNOOZES = 2;

// RU-03 Missed: the notification waits 5 minutes for an answer (Q9).
export const RESPONSE_WINDOW_MIN = 5;

export const KIND_LABEL: Record<ReminderKind, string> = {
  water: "Water",
  stand: "Stand up",
  eyes: "Look away",
  custom: "Custom",
};

// BR-01 / Q5: three ready-made reminders, turned OFF at install.
// Defaults from Evelyn: water every 45 min (1 min), stand up every 45 min (2 min), look away every 20 min (20 sec).
export function defaultReminders(): Reminder[] {
  return [
    { id: "water", kind: "water", name: "Drink water", cycleMin: 45, durationSec: 60, note: "", snoozeMin: DEFAULT_SNOOZE_MIN, enabled: false },
    { id: "stand", kind: "stand", name: "Stand up", cycleMin: 45, durationSec: 120, note: "", snoozeMin: DEFAULT_SNOOZE_MIN, enabled: false },
    { id: "eyes", kind: "eyes", name: "Look away from the screen", cycleMin: 20, durationSec: 20, note: "", snoozeMin: DEFAULT_SNOOZE_MIN, enabled: false },
  ];
}

// BR-01 / Q4: a custom reminder has a name the user types.
export function newCustomReminder(id: string, name: string, cycleMin: number, durationSec: number, note: string): Reminder {
  return { id, kind: "custom", name: name.trim(), cycleMin, durationSec, note: note.trim(), snoozeMin: DEFAULT_SNOOZE_MIN, enabled: true };
}

const isWhole = (n: number) => Number.isFinite(n) && Number.isInteger(n);

// BR-02 + RU-02: validate a reminder before saving. Returns plain-English problems (empty = OK).
export function validateReminder(r: Reminder): string[] {
  const problems: string[] = [];
  if (r.kind === "custom" && r.name.trim().length === 0) problems.push("Give the reminder a name.");
  if (!isWhole(r.cycleMin) || r.cycleMin < 1) problems.push("Cycle must be a whole number of minutes (1 or more).");
  if (!isWhole(r.durationSec) || r.durationSec < 1) problems.push("Break duration must be at least 1 second.");
  if (!isWhole(r.snoozeMin) || r.snoozeMin < 1) problems.push("Snooze must be a whole number of minutes (1 or more).");
  else if (isWhole(r.cycleMin) && r.snoozeMin >= r.cycleMin) problems.push("Snooze must be shorter than the cycle (RU-02).");
  problems.push(...validateActiveHours(r.activeHours)); // BR-66
  return problems;
}

/** "20 sec", "1 min", "2 min 30 sec". */
export function formatDuration(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (m === 0) return `${s} sec`;
  if (s === 0) return `${m} min`;
  return `${m} min ${s} sec`;
}
