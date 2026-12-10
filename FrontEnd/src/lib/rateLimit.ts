import { MINUTE_MS } from "./time";

// RU-05: at most 3 reminders may appear within any 60-minute window.
// Reminders due within 5 minutes of each other merge into one break.
// Q10b: a merged break uses ONE slot. Q10d: merged reminders still show as separate notifications.
// Q10a: a reminder over the limit waits for the next free slot.
export const MAX_PER_WINDOW = 3;
export const WINDOW_MS = 60 * MINUTE_MS;
export const MERGE_MS = 5 * MINUTE_MS;

/** A "slot" is the start time of a break that counted toward the limit. */
export type SlotDecision = { kind: "join" } | { kind: "new" } | { kind: "wait"; until: number };

export function recentSlots(slots: number[], now: number): number[] {
  return slots.filter((s) => s <= now && now - s < WINDOW_MS);
}

// RU-05: decide whether a reminder due now joins a recent break, opens a new slot, or waits.
export function decideSlot(slots: number[], now: number): SlotDecision {
  const recent = recentSlots(slots, now);
  if (recent.some((s) => now - s <= MERGE_MS)) return { kind: "join" };
  if (recent.length < MAX_PER_WINDOW) return { kind: "new" };
  return { kind: "wait", until: Math.min(...recent) + WINDOW_MS };
}
