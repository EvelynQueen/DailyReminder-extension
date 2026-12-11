import { describe, expect, it } from "vitest";
import { CLOSED_GAP_MS, dropWaitingReminders, pauseTasksAtClose, wasClosed } from "../src/lib/chromeClosed";
import { countdownMs, elapsedMs, isPaused } from "../src/lib/tasks";
import type { Occurrence, OccurrenceStatus, Task } from "../src/lib/types";

const M = 60_000;
const t0 = new Date(2026, 11, 11, 9, 0).getTime();

const task = (over: Partial<Task> = {}): Task => ({
  id: "a",
  title: "Report",
  estimateValue: 30,
  estimateUnit: "min",
  urgent: true,
  important: true,
  startedAt: null,
  doneAt: null,
  dueDate: null,
  runMs: 0,
  runningSince: null,
  ...over,
});

const occ = (id: string, status: OccurrenceStatus): Occurrence => ({
  id,
  reminderId: "water",
  kind: "water",
  name: "Water",
  durationSec: 60,
  note: "",
  shownAt: t0,
  askedAt: t0,
  returnAt: status === "snoozed" ? t0 + 5 * M : null,
  snoozeCount: status === "snoozed" ? 1 : 0,
  status,
  milestone: null,
});

describe("F17 stop counting while Chrome is closed", () => {
  it("RU-42 a gap of more than 2 minutes since the last alive time means Chrome was closed", () => {
    expect(CLOSED_GAP_MS).toBe(2 * M);
    expect(wasClosed(t0, t0 + 60 * M)).toBe(true);
    expect(wasClosed(t0, t0 + 2 * M)).toBe(false); // heartbeat just a bit late
    expect(wasClosed(t0, t0 + M)).toBe(false);
    expect(wasClosed(undefined, t0)).toBe(false); // no alive time saved yet
  });

  it("RU-42 a running task is paused at the last alive time, so the closed time is not counted", () => {
    // Started at 09:00, Chrome last alive at 09:10, reopened at 11:00.
    const running = task({ startedAt: t0, runningSince: t0 });
    const [after] = pauseTasksAtClose([running], t0 + 10 * M);
    const reopen = t0 + 120 * M;
    expect(isPaused(after)).toBe(true);
    expect(elapsedMs(after, reopen)).toBe(10 * M);
    expect(countdownMs(after, reopen)).toBe(20 * M);
  });

  it("RU-42 paused, not-started and done tasks are left as they were", () => {
    const paused = task({ id: "p", startedAt: t0, runMs: 5 * M, runningSince: null });
    const fresh = task({ id: "f" });
    const done = task({ id: "d", startedAt: t0, runMs: 8 * M, doneAt: t0 + 8 * M });
    expect(pauseTasksAtClose([paused, fresh, done], t0 + 30 * M)).toEqual([paused, fresh, done]);
  });

  it("RU-42 break reminders waiting or snoozed are dropped and not recorded; answered ones stay", () => {
    const occs = { a: occ("a", "pending"), b: occ("b", "snoozed"), c: occ("c", "done"), d: occ("d", "skipped") };
    expect(Object.keys(dropWaitingReminders(occs)).sort()).toEqual(["c", "d"]);
  });
});
