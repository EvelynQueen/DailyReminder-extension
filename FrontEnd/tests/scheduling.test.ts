import { describe, expect, it } from "vitest";
import { MAX_PER_WINDOW, MERGE_MS, WINDOW_MS, decideSlot } from "../src/lib/rateLimit";
import { amountPerWaterReminder, decideDue, decideSnoozeReturn, restartWaterCycles, waterRemindersLeft } from "../src/lib/scheduler";
import { isQuiet, quietEndsAt, validateQuietWindow } from "../src/lib/quietHours";
import { defaultReminders } from "../src/lib/reminders";
import type { QuietWindow } from "../src/lib/types";

const M = 60_000;
const t0 = new Date(2026, 11, 11, 9, 0).getTime(); // Friday 11 Dec 2026, 09:00
const stand = { ...defaultReminders()[1], enabled: true }; // every 45 min
const win = (start: string, end: string, days: QuietWindow["days"] = "every"): QuietWindow => ({ id: "w", start, end, days });
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m);

describe("RU-05 max reminders per hour and merging", () => {
  it("RU-05 allows at most 3 breaks in any 60-minute window", () => {
    expect(MAX_PER_WINDOW).toBe(3);
    expect(WINDOW_MS).toBe(60 * M);
    expect(decideSlot([], t0)).toEqual({ kind: "new" });
    expect(decideSlot([t0], t0 + 10 * M)).toEqual({ kind: "new" });
    expect(decideSlot([t0, t0 + 10 * M], t0 + 20 * M)).toEqual({ kind: "new" });
  });

  it("RU-05 a 4th reminder in the hour waits for the next free slot (Q10a)", () => {
    expect(decideSlot([t0, t0 + 10 * M, t0 + 20 * M], t0 + 30 * M)).toEqual({ kind: "wait", until: t0 + 60 * M });
  });

  it("RU-05 reminders due within 5 minutes merge and share one slot (Q10b)", () => {
    expect(MERGE_MS).toBe(5 * M);
    expect(decideSlot([t0], t0 + 5 * M)).toEqual({ kind: "join" });
    expect(decideSlot([t0], t0 + 5 * M + 1)).toEqual({ kind: "new" });
    // Merging still works when the hour is full.
    expect(decideSlot([t0, t0 + 10 * M, t0 + 20 * M], t0 + 22 * M)).toEqual({ kind: "join" });
  });

  it("RU-05 breaks older than 60 minutes no longer count", () => {
    expect(decideSlot([t0, t0 + 10 * M, t0 + 20 * M], t0 + 60 * M)).toEqual({ kind: "new" });
  });

  it("RU-05 a shown reminder opens a slot and its next cycle starts from now", () => {
    const d = decideDue({ reminder: stand, now: t0, quietWindows: [], slots: [], tourOpen: false, hasOpenOccurrence: false });
    expect(d).toEqual({ kind: "show", slots: [t0], nextDueAt: t0 + 45 * M });
    const merged = decideDue({ reminder: stand, now: t0 + 2 * M, quietWindows: [], slots: [t0], tourOpen: false, hasOpenOccurrence: false });
    expect(merged).toEqual({ kind: "show", slots: [t0], nextDueAt: t0 + 47 * M });
  });

  it("RU-05 a waiting reminder is retried when the slot frees up", () => {
    const d = decideDue({ reminder: stand, now: t0 + 30 * M, quietWindows: [], slots: [t0, t0 + 10 * M, t0 + 20 * M], tourOpen: false, hasOpenOccurrence: false });
    expect(d).toEqual({ kind: "wait", retryAt: t0 + 60 * M });
  });

  it("F1: a reminder still waiting for an answer is not shown twice", () => {
    const d = decideDue({ reminder: stand, now: t0, quietWindows: [], slots: [], tourOpen: false, hasOpenOccurrence: true });
    expect(d.kind).toBe("busy");
  });
});

describe("RU-06 quiet hours", () => {
  it("RU-06 is quiet inside a same-day window", () => {
    const w = [win("12:00", "13:00")];
    expect(isQuiet(at(11, 12, 30), w)).toBe(true);
    expect(isQuiet(at(11, 11, 59), w)).toBe(false);
    expect(isQuiet(at(11, 13, 0), w)).toBe(false);
  });

  it("RU-06 a window can cross midnight", () => {
    const w = [win("22:00", "07:00")];
    expect(isQuiet(at(11, 23, 0), w)).toBe(true);
    expect(isQuiet(at(12, 6, 59), w)).toBe(true);
    expect(isQuiet(at(12, 7, 0), w)).toBe(false);
    expect(isQuiet(at(11, 21, 59), w)).toBe(false);
  });

  it("RU-06 / Q11a a window can apply to chosen weekdays only", () => {
    expect(at(12, 10).getDay()).toBe(6); // Saturday
    const w = [win("09:00", "17:00", [6])];
    expect(isQuiet(at(12, 10), w)).toBe(true);
    expect(isQuiet(at(11, 10), w)).toBe(false); // Friday
  });

  it("RU-06 an overnight window belongs to the weekday it starts on", () => {
    expect(at(11, 23).getDay()).toBe(5); // Friday
    const w = [win("22:00", "07:00", [5])];
    expect(isQuiet(at(11, 23), w)).toBe(true); // Fri night
    expect(isQuiet(at(12, 6), w)).toBe(true); // Sat early morning
    expect(isQuiet(at(12, 23), w)).toBe(false); // Sat night
    expect(isQuiet(at(11, 6), w)).toBe(false); // Fri early morning (Thu window not set)
  });

  it("RU-06 several windows can follow each other", () => {
    const w = [win("12:00", "13:00"), win("13:00", "14:00")];
    expect(quietEndsAt(at(11, 12, 30).getTime(), w)).toBe(at(11, 14, 0).getTime());
    expect(quietEndsAt(at(11, 15, 0).getTime(), w)).toBeNull();
  });

  it("RU-06 / Q11c / Q11d no reminder in quiet hours, and the cycle restarts from the end", () => {
    const d = decideDue({ reminder: stand, now: at(11, 12, 30).getTime(), quietWindows: [win("12:00", "13:00")], slots: [], tourOpen: false, hasOpenOccurrence: false });
    expect(d).toEqual({ kind: "quiet", nextDueAt: at(11, 13, 45).getTime() });
  });

  it("RU-06 a snoozed reminder coming back in quiet hours is dropped", () => {
    expect(decideSnoozeReturn(at(11, 12, 30).getTime(), [win("12:00", "13:00")], false)).toBe("drop");
    expect(decideSnoozeReturn(at(11, 14, 0).getTime(), [win("12:00", "13:00")], false)).toBe("show");
  });

  it("BR-06 a quiet window needs different start and end times and at least one day", () => {
    expect(validateQuietWindow(win("22:00", "07:00"))).toEqual([]);
    expect(validateQuietWindow(win("10:00", "10:00")).length).toBeGreaterThan(0);
    expect(validateQuietWindow(win("10:00", "11:00", [])).length).toBeGreaterThan(0);
    expect(validateQuietWindow(win("25:00", "11:00")).length).toBeGreaterThan(0);
  });
});

describe("RU-23 manual drink restarts the water cycle", () => {
  it("RU-23 every enabled water reminder starts a fresh cycle from now; others keep their time", () => {
    const water = { ...defaultReminders()[0], enabled: true }; // every 45 min
    const eyes = { ...defaultReminders()[2], enabled: true };
    const schedule = { water: { nextDueAt: t0 + 5 * M, cycleMin: 45 }, eyes: { nextDueAt: t0 + 7 * M, cycleMin: 20 } };
    const next = restartWaterCycles([water, eyes], schedule, t0);
    expect(next.water).toEqual({ nextDueAt: t0 + 45 * M, cycleMin: 45 });
    expect(next.eyes).toEqual(schedule.eyes);
  });

  it("RU-23 a water reminder that is turned off is not scheduled", () => {
    const water = { ...defaultReminders()[0], enabled: false };
    expect(restartWaterCycles([water], {}, t0)).toEqual({});
  });
});

describe("RU-24 / BR-40 water reminders left and amount per reminder", () => {
  const water = { ...defaultReminders()[0], enabled: true }; // every 45 min
  const at14 = new Date(2026, 11, 11, 14, 0).getTime();
  const base = { now: at14, reminders: [water], schedule: { water: { nextDueAt: at14 + 45 * M, cycleMin: 45 } }, waitingCount: 0 };

  it("RU-24 counts water reminders until the next quiet hours start today", () => {
    // due 14:45, 15:30, 16:15, 17:00, 17:45 -> 5 before quiet hours at 18:00
    expect(waterRemindersLeft({ ...base, quietWindows: [win("18:00", "07:00")] })).toBe(5);
  });

  it("RU-24 counts until midnight when no quiet hours start later today", () => {
    // 14:45 ... 23:45 every 45 min -> 13
    expect(waterRemindersLeft({ ...base, quietWindows: [] })).toBe(13);
  });

  it("RU-24 a water reminder waiting for an answer counts as one left; a turned-off reminder counts none", () => {
    expect(waterRemindersLeft({ ...base, quietWindows: [win("18:00", "07:00")], waitingCount: 1 })).toBe(6);
    expect(waterRemindersLeft({ ...base, reminders: [{ ...water, enabled: false }], quietWindows: [] })).toBe(0);
  });

  it("BR-40 the amount is recalculated from today's total", () => {
    const input = { ...base, quietWindows: [win("18:00", "07:00")], goalMl: 2000, perDrinkMl: 250 };
    expect(amountPerWaterReminder({ ...input, totalMl: 750 })).toBe(250); // 1,250 / 5
    expect(amountPerWaterReminder({ ...input, totalMl: 1250 })).toBe(150); // 750 / 5 after +500
    expect(amountPerWaterReminder({ ...input, totalMl: 2000 })).toBe(250); // goal reached -> per-drink
  });
});
