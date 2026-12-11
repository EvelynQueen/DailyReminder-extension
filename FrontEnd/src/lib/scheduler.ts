import { decideSlot, recentSlots } from "./rateLimit";
import { isQuiet, quietEndsAt } from "./quietHours";
import { MINUTE_MS } from "./time";
import type { QuietWindow, Reminder, ScheduleEntry } from "./types";

export type DueDecision =
  | { kind: "show"; slots: number[]; nextDueAt: number }
  | { kind: "quiet"; nextDueAt: number }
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

// A snoozed reminder coming back (RU-02). It is the same reminder, so it does not take a new RU-05 slot.
// During quiet hours or the tour it is dropped and not recorded (RU-06, RU-20).
export function decideSnoozeReturn(now: number, quietWindows: QuietWindow[], tourOpen: boolean): "show" | "drop" {
  if (tourOpen || isQuiet(new Date(now), quietWindows)) return "drop";
  return "show";
}
