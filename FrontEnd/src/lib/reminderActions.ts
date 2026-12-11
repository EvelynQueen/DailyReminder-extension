import { MAX_SNOOZES } from "./reminders";
import { addDrink, nextMilestone, subtractDrink } from "./water";
import type { DayRecord, MilestoneId, Occurrence, WaterSettings } from "./types";

// Pure state changes for BR-04 / BR-05 and rules RU-01 to RU-04.
// They never mutate inputs; they return new objects for the background to save.

function stat(day: DayRecord, reminderId: string) {
  return day.byReminder[reminderId] ?? { shown: 0, done: 0 };
}

/** Counts a first appearance (used for "3 of 5 done today", Q16). */
export function recordShown(day: DayRecord, reminderId: string): DayRecord {
  const s = stat(day, reminderId);
  return { ...day, byReminder: { ...day.byReminder, [reminderId]: { ...s, shown: s.shown + 1 } } };
}

const isOpen = (occ: Occurrence) => occ.status === "pending";

export interface StartBreakResult {
  day: DayRecord;
  occ: Occurrence;
  milestone: MilestoneId | null;
}

// RU-01 Done: pressing "Start break" counts as Done (Q7c). Water adds the amount per drink.
// BR-10: also reports a newly reached water milestone (1/4, 1/3, 1/2, goal), each once a day.
export function applyStartBreak(day: DayRecord, occ: Occurrence, water: WaterSettings): StartBreakResult | null {
  if (!isOpen(occ)) return null;
  const s = stat(day, occ.reminderId);
  let next: DayRecord = {
    ...day,
    done: day.done + 1,
    byReminder: { ...day.byReminder, [occ.reminderId]: { ...s, done: s.done + 1 } },
  };
  let milestone: MilestoneId | null = null;
  if (occ.kind === "water") {
    const before = day.waterMl;
    const after = addDrink(before, water.perDrinkMl);
    const m = nextMilestone(before, after, day.goalMl, day.milestonesShown);
    milestone = m.milestone;
    next = { ...next, waterMl: after, milestonesShown: [...day.milestonesShown, ...m.crossed] };
  }
  return { day: next, occ: { ...occ, status: "done", milestone }, milestone };
}

// BR-37 / RU-23: a drink logged by hand adds to today's water total only (no Done is counted).
// It still reports a newly reached milestone (BR-10), each once a day.
export function applyManualDrink(day: DayRecord, amountMl: number): { day: DayRecord; milestone: MilestoneId | null } {
  const after = addDrink(day.waterMl, amountMl);
  const m = nextMilestone(day.waterMl, after, day.goalMl, day.milestonesShown);
  return { day: { ...day, waterMl: after, milestonesShown: [...day.milestonesShown, ...m.crossed] }, milestone: m.milestone };
}

// BR-38 / BR-39 / RU-25: subtract water by hand. Only the total changes (never below 0);
// Done / Snoozed / Skipped / Missed and the milestones already shown today stay as they are.
export function applySubtractDrink(day: DayRecord, amountMl: number): DayRecord {
  return { ...day, waterMl: subtractDrink(day.waterMl, amountMl) };
}

// RU-23: a manual drink answers a water reminder that is waiting (on screen or snoozed): it is recorded as Done
// and the typed amount is added once (the same rule as Start break, RU-01, with the amount the user logged).
export function answerWithManualDrink(day: DayRecord, occ: Occurrence, amountMl: number, water: WaterSettings): StartBreakResult | null {
  if (occ.kind !== "water") return null;
  const waiting = occ.status === "snoozed" ? applySnoozeReturn(occ) : occ;
  if (!waiting) return null;
  return applyStartBreak(day, waiting, { ...water, perDrinkMl: amountMl });
}

export type SnoozeOutcome = "snoozed" | "skipped";

// RU-02 Snooze: the 1st snooze brings the reminder back later.
// Q8a: the 2nd snooze (the limit) records Skipped straight away.
export function applySnooze(day: DayRecord, occ: Occurrence): { day: DayRecord; occ: Occurrence; outcome: SnoozeOutcome } | null {
  if (!isOpen(occ)) return null;
  const count = occ.snoozeCount + 1;
  if (count >= MAX_SNOOZES) {
    return { day: { ...day, skipped: day.skipped + 1 }, occ: { ...occ, snoozeCount: count, status: "skipped" }, outcome: "skipped" };
  }
  return { day: { ...day, snoozed: day.snoozed + 1 }, occ: { ...occ, snoozeCount: count, status: "snoozed" }, outcome: "snoozed" };
}

/** RU-02: a snoozed reminder comes back and waits for an answer again. */
export function applySnoozeReturn(occ: Occurrence): Occurrence | null {
  return occ.status === "snoozed" ? { ...occ, status: "pending" } : null;
}

// RU-04 Skipped: the user closed the notification (X). No water is added; the next cycle runs as normal.
export function applySkip(day: DayRecord, occ: Occurrence): { day: DayRecord; occ: Occurrence } | null {
  if (!isOpen(occ)) return null;
  return { day: { ...day, skipped: day.skipped + 1 }, occ: { ...occ, status: "skipped" } };
}

// RU-03 Missed: no answer within the response window. No water is added.
export function applyMissed(day: DayRecord, occ: Occurrence): { day: DayRecord; occ: Occurrence } | null {
  if (!isOpen(occ)) return null;
  return { day: { ...day, missed: day.missed + 1 }, occ: { ...occ, status: "missed" } };
}
