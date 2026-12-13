import { describe, expect, it } from "vitest";
import { AWAY_IDLE_SEC, dropWaitingOnAway, freshCyclesOnReturn, isAway, showMoodOnReturn } from "../src/lib/away";
import { defaultReminders } from "../src/lib/reminders";
import type { Occurrence, OccurrenceStatus } from "../src/lib/types";

const M = 60_000;
const at = (h: number, m = 0) => new Date(2026, 11, 13, h, m).getTime();

const occ = (id: string, status: OccurrenceStatus): Occurrence => ({
  id,
  reminderId: "water",
  kind: "water",
  name: "Water",
  durationSec: 60,
  note: "",
  shownAt: at(14),
  askedAt: at(14),
  returnAt: status === "snoozed" ? at(14, 10) : null,
  snoozeCount: status === "snoozed" ? 1 : 0,
  status,
  milestone: null,
});

describe("F23 / BR-69 / RU-49 away time", () => {
  it("RU-49 away starts after 5 minutes with no mouse or keyboard use", () => {
    expect(AWAY_IDLE_SEC).toBe(300);
  });

  it("RU-49 locked or idle counts as away; active means the user is back", () => {
    expect(isAway("locked")).toBe(true);
    expect(isAway("idle")).toBe(true);
    expect(isAway("active")).toBe(false);
  });

  it("RU-49 on becoming away, reminders on screen or snoozed are dropped and not recorded as Missed", () => {
    const occs = { a: occ("a", "pending"), b: occ("b", "snoozed"), c: occ("c", "done"), d: occ("d", "missed"), e: occ("e", "skipped") };
    const kept = dropWaitingOnAway(occs);
    expect(Object.keys(kept).sort()).toEqual(["c", "d", "e"]);
    expect(Object.values(kept).some((o) => o.id === "a" || o.id === "b")).toBe(false);
  });

  it("RU-49 on return every enabled reminder starts a fresh cycle (back at 14:10, 45-min cycle: next at 14:55)", () => {
    const [water, stand, eyes] = defaultReminders();
    const reminders = [
      { ...water, enabled: true, cycleMin: 45 },
      { ...stand, enabled: true, cycleMin: 60 },
      { ...eyes, enabled: false },
    ];
    const schedule = freshCyclesOnReturn(reminders, at(14, 10));
    expect(schedule[water.id]).toEqual({ nextDueAt: at(14, 55), cycleMin: 45 });
    expect(schedule[stand.id]).toEqual({ nextDueAt: at(14, 10) + 60 * M, cycleMin: 60 });
    expect(schedule[eyes.id]).toBeUndefined();
  });

  it("RU-49 a mood check-in that waited while away is shown on return only before its RU-26 deadline", () => {
    expect(showMoodOnReturn(at(20), at(14, 10))).toBe(true);
    expect(showMoodOnReturn(at(14), at(14, 10))).toBe(false);
    expect(showMoodOnReturn(at(14, 10), at(14, 10))).toBe(false);
  });
});
