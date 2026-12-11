import { pauseTask, isRunning } from "./tasks";
import { MINUTE_MS } from "./time";
import type { Occurrence, Task } from "./types";

// F17 / BR-62 / RU-42: nothing counts while Chrome is fully closed.
// Chrome gives no "closing" event, so the background saves an "alive" time every minute;
// on the next browser start, the time after the last alive time counts as closed.

export const ALIVE_EVERY_MIN = 1;

/** A gap longer than this (two missed heartbeats) means Chrome was closed, not just slow. */
export const CLOSED_GAP_MS = 2 * MINUTE_MS;

/** RU-42: was Chrome closed between the last alive time and now? */
export function wasClosed(lastAlive: number | undefined, now: number): boolean {
  return lastAlive !== undefined && now - lastAlive > CLOSED_GAP_MS;
}

/** RU-42: a task that was running is paused at the last alive time; the closed time is not counted. */
export function pauseTasksAtClose(tasks: Task[], lastAlive: number): Task[] {
  return tasks.map((t) => (isRunning(t) ? pauseTask(t, lastAlive) : t));
}

/** RU-42: break reminders still waiting (on screen or snoozed) are dropped, not recorded (like quiet hours, RU-06). */
export function dropWaitingReminders(occs: Record<string, Occurrence>): Record<string, Occurrence> {
  return Object.fromEntries(Object.entries(occs).filter(([, o]) => o.status !== "pending" && o.status !== "snoozed"));
}
