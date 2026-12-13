import { dropWaitingReminders } from "./chromeClosed";
import { MINUTE_MS } from "./time";
import type { Occurrence, Reminder, ScheduleEntry } from "./types";

// F23 / BR-69 / RU-49: away time. While the PC is locked or not used for 5 minutes,
// it works like quiet hours (RU-06): nothing is shown and nothing is recorded as Missed.

/** RU-49: no mouse or keyboard use for 5 minutes = away (Chrome's idle detection, in seconds). */
export const AWAY_IDLE_SEC = 5 * 60;

/** The states Chrome's idle detection reports. */
export type IdleState = "active" | "idle" | "locked";

/** RU-49: locked or idle = away; active = back. */
export function isAway(state: IdleState): boolean {
  return state === "locked" || state === "idle";
}

/** RU-49: when the user becomes away, break reminders still waiting (on screen or snoozed) are dropped, not recorded as Missed. */
export function dropWaitingOnAway(occs: Record<string, Occurrence>): Record<string, Occurrence> {
  return dropWaitingReminders(occs);
}

/** RU-49: when the user is back, every enabled reminder starts a fresh cycle from that moment. */
export function freshCyclesOnReturn(reminders: Reminder[], now: number): Record<string, ScheduleEntry> {
  const schedule: Record<string, ScheduleEntry> = {};
  for (const r of reminders) {
    if (r.enabled) schedule[r.id] = { nextDueAt: now + r.cycleMin * MINUTE_MS, cycleMin: r.cycleMin };
  }
  return schedule;
}

/** RU-49 / RU-26: a mood check-in that waited while away is shown on return only if its deadline has not passed. */
export function showMoodOnReturn(deadline: number, now: number): boolean {
  return now < deadline;
}
