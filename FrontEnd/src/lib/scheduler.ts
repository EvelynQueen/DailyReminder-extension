import { activeEndToday, isActiveAt, nextActiveDue } from "./activeHours";
import { decideSlot, recentSlots } from "./rateLimit";
import { isQuiet, nextQuietStartToday, quietEndsAt } from "./quietHours";
import { MINUTE_MS, nextMidnight } from "./time";
import { amountPerReminder, remainingMl } from "./water";
import type { QuietWindow, Reminder, ScheduleEntry } from "./types";

export type DueDecision =
  | { kind: "show"; slots: number[]; nextDueAt: number }
  | { kind: "quiet"; nextDueAt: number }
  | { kind: "inactive"; nextDueAt: number }
  | { kind: "tour"; nextDueAt: number }
  | { kind: "busy"; nextDueAt: number }
  | { kind: "wait"; retryAt: number };

export interface DueInput {
  reminder: Reminder;
  now: number;
  quietWindows: QuietWindow[];
  slots: number[];
  tourOpen: boolean;
  hasOpenOccurrence: boolean;
}

// Decides what happens when a reminder's cycle comes due.
// RU-20: nothing fires while the tour is open (cycles restart when it ends).
// RU-06 + Q11c/Q11d: in quiet hours it is not shown and not recorded; the cycle restarts from the end of quiet hours.
// RU-05: merge / limit / wait for a free slot.
export function decideDue(input: DueInput): DueDecision {
  const { reminder, now, quietWindows, slots, tourOpen, hasOpenOccurrence } = input;
  const cycleMs = reminder.cycleMin * MINUTE_MS;
  if (tourOpen) return { kind: "tour", nextDueAt: now + cycleMs };
  // RU-46: outside its active hours: not shown, not recorded; the first one comes one cycle after the next start.
  if (!isActiveAt(reminder, now)) return { kind: "inactive", nextDueAt: nextActiveDue(reminder, now) };
  const quietEnd = quietEndsAt(now, quietWindows);
  if (quietEnd !== null) return { kind: "quiet", nextDueAt: quietEnd + cycleMs };
  // The previous appearance of this reminder is still waiting for an answer: don't show it twice.
  if (hasOpenOccurrence) return { kind: "busy", nextDueAt: now + cycleMs };
  const slot = decideSlot(slots, now);
  if (slot.kind === "wait") return { kind: "wait", retryAt: slot.until };
  const kept = recentSlots(slots, now);
  return { kind: "show", slots: slot.kind === "new" ? [...kept, now] : kept, nextDueAt: now + cycleMs };
}

// RU-23: after a manual drink, every enabled water reminder starts a fresh cycle from now.
export function restartWaterCycles(reminders: Reminder[], schedule: Record<string, ScheduleEntry>, now: number): Record<string, ScheduleEntry> {
  const next = { ...schedule };
  for (const r of reminders) {
    if (r.kind === "water" && r.enabled) next[r.id] = { nextDueAt: now + r.cycleMin * MINUTE_MS, cycleMin: r.cycleMin };
  }
  return next;
}

export interface WaterAmountInput {
  now: number;
  reminders: Reminder[];
  schedule: Record<string, ScheduleEntry>;
  quietWindows: QuietWindow[];
  /** Water reminders on screen or snoozed right now; each counts as one reminder left. */
  waitingCount: number;
}

// RU-24: water reminders left today = due times of each enabled water reminder from its next due time
// until the next quiet-hours window starts today (or midnight), by the plain cycle (RU-05 delays ignored),
// plus any water reminder waiting for an answer.
export function waterRemindersLeft(input: WaterAmountInput): number {
  const { now, reminders, schedule, quietWindows, waitingCount } = input;
  if (isQuiet(new Date(now), quietWindows)) return waitingCount;
  const end = nextQuietStartToday(new Date(now), quietWindows) ?? nextMidnight(now);
  let count = waitingCount;
  for (const r of reminders) {
    const entry = schedule[r.id];
    if (r.kind !== "water" || !r.enabled || !entry) continue;
    const cycleMs = r.cycleMin * MINUTE_MS;
    if (cycleMs <= 0) continue;
    // RU-46: only due times inside the active hours count: start from the first active due time, stop at the end time.
    const stop = Math.min(end, activeEndToday(r, now) ?? end);
    const first = isActiveAt(r, entry.nextDueAt) ? entry.nextDueAt : nextActiveDue(r, entry.nextDueAt);
    for (let t = first; t < stop; t += cycleMs) count++;
  }
  return count;
}

// RU-24 / BR-40: the amount the next water reminder adds, from today's total and the reminders left.
export function amountPerWaterReminder(input: WaterAmountInput & { goalMl: number; totalMl: number; perDrinkMl: number }): number {
  return amountPerReminder(remainingMl(input.goalMl, input.totalMl), waterRemindersLeft(input), input.perDrinkMl);
}

// A snoozed reminder coming back (RU-02). It is the same reminder, so it does not take a new RU-05 slot.
// During quiet hours, the tour, or outside the reminder's active hours it is dropped and not recorded (RU-06, RU-20, RU-46).
export function decideSnoozeReturn(now: number, quietWindows: QuietWindow[], tourOpen: boolean, reminder?: Pick<Reminder, "activeHours">): "show" | "drop" {
  if (tourOpen || isQuiet(new Date(now), quietWindows)) return "drop";
  if (reminder && !isActiveAt(reminder, now)) return "drop";
  return "show";
}
