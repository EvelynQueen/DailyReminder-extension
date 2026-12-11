import { describe, expect, it } from "vitest";
import { answerWithManualDrink, applyManualDrink, applyMissed, applySubtractDrink, applySkip, applySnooze, applySnoozeReturn, applyStartBreak, recordShown } from "../src/lib/reminderActions";
import { DEFAULT_SNOOZE_MIN, MAX_SNOOZES, RESPONSE_WINDOW_MIN, defaultReminders, newCustomReminder, validateReminder } from "../src/lib/reminders";
import { newDay } from "../src/lib/day";
import { defaultWaterSettings } from "../src/lib/water";
import type { Occurrence, ReminderKind } from "../src/lib/types";

const occ = (kind: ReminderKind = "water", over: Partial<Occurrence> = {}): Occurrence => ({
  id: "o1", reminderId: kind, kind, name: "x", durationSec: 60, note: "", shownAt: 0, askedAt: 0, returnAt: null,
  snoozeCount: 0, status: "pending", milestone: null, ...over,
});
const day = () => newDay("2026-12-11", 2000);
const water = defaultWaterSettings();

describe("F1 health reminders", () => {
  it("BR-01 / Q5: water, stand up and look away exist at install and start turned off", () => {
    const list = defaultReminders();
    expect(list.map((r) => r.kind)).toEqual(["water", "stand", "eyes"]);
    expect(list.every((r) => !r.enabled)).toBe(true);
    expect(list.map((r) => [r.cycleMin, r.durationSec])).toEqual([[45, 60], [45, 120], [20, 20]]);
  });

  it("BR-01 / Q4: a custom reminder keeps the name the user typed", () => {
    const r = newCustomReminder("c1", "  Stretch wrists ", 30, 60, "");
    expect(r.kind).toBe("custom");
    expect(r.name).toBe("Stretch wrists");
  });

  it("BR-02: a reminder needs a valid cycle and break duration", () => {
    const r = defaultReminders()[0];
    expect(validateReminder(r)).toEqual([]);
    expect(validateReminder({ ...r, cycleMin: 0 }).length).toBeGreaterThan(0);
    expect(validateReminder({ ...r, durationSec: 0 }).length).toBeGreaterThan(0);
    expect(validateReminder({ ...newCustomReminder("c", "", 30, 60, "") }).length).toBeGreaterThan(0);
  });

  it("RU-02 snooze time must be shorter than the cycle", () => {
    const r = defaultReminders()[2]; // look away, cycle 20
    expect(validateReminder({ ...r, snoozeMin: 20 })).toContain("Snooze must be shorter than the cycle (RU-02).");
    expect(validateReminder({ ...r, snoozeMin: 5 })).toEqual([]);
  });

  it("RU-02 default snooze is 5 minutes and the limit is 2 snoozes", () => {
    expect(DEFAULT_SNOOZE_MIN).toBe(5);
    expect(MAX_SNOOZES).toBe(2);
    expect(defaultReminders().every((r) => r.snoozeMin === 5)).toBe(true);
  });

  it("RU-01 Done on a water reminder adds the amount per drink to today's total", () => {
    const res = applyStartBreak(day(), occ("water"), water)!;
    expect(res.day.waterMl).toBe(250);
    expect(res.day.done).toBe(1);
    expect(res.occ.status).toBe("done");
  });

  it("RU-01 Done on a stand-up reminder counts the break but adds no water", () => {
    const res = applyStartBreak(day(), occ("stand"), water)!;
    expect(res.day.done).toBe(1);
    expect(res.day.waterMl).toBe(0);
    expect(res.day.byReminder.stand.done).toBe(1);
  });

  it("RU-02 the first snooze brings the reminder back later", () => {
    const res = applySnooze(day(), occ())!;
    expect(res.outcome).toBe("snoozed");
    expect(res.day.snoozed).toBe(1);
    expect(res.occ.status).toBe("snoozed");
    expect(applySnoozeReturn(res.occ)!.status).toBe("pending");
  });

  it("RU-02 snooze turns into Skipped on the 2nd snooze (Q8a)", () => {
    const res = applySnooze(day(), occ("water", { snoozeCount: 1 }))!;
    expect(res.outcome).toBe("skipped");
    expect(res.day.skipped).toBe(1);
    expect(res.day.snoozed).toBe(0);
    expect(res.day.waterMl).toBe(0);
  });

  it("RU-03 Missed: no answer records Missed and adds no water", () => {
    const res = applyMissed(day(), occ("water"))!;
    expect(res.day.missed).toBe(1);
    expect(res.day.waterMl).toBe(0);
    expect(res.occ.status).toBe("missed");
    expect(RESPONSE_WINDOW_MIN).toBe(5);
  });

  it("RU-04 Skipped: closing the reminder records Skipped and adds no water", () => {
    const res = applySkip(day(), occ("water"))!;
    expect(res.day.skipped).toBe(1);
    expect(res.day.waterMl).toBe(0);
    expect(res.occ.status).toBe("skipped");
  });

  it("BR-04 / BR-05: an answered reminder can't be answered again", () => {
    const done = occ("water", { status: "done" });
    expect(applySkip(day(), done)).toBeNull();
    expect(applyMissed(day(), done)).toBeNull();
    expect(applySnooze(day(), done)).toBeNull();
    expect(applyStartBreak(day(), done, water)).toBeNull();
  });

  it("Q16: each first appearance is counted for 'done vs shown today'", () => {
    const d = recordShown(recordShown(day(), "stand"), "stand");
    expect(d.byReminder.stand).toEqual({ shown: 2, done: 0 });
  });
});

describe("BR-37 / RU-23 manual drink", () => {
  it("RU-23 a manual drink adds to the water total only, no Done is counted", () => {
    const res = applyManualDrink(day(), 300);
    expect(res.day.waterMl).toBe(300);
    expect(res.day.done).toBe(0);
    expect(res.day.byReminder).toEqual({});
  });

  it("RU-23 / BR-10 a manual drink reports a newly reached milestone once", () => {
    const first = applyManualDrink(day(), 500);
    expect(first.milestone).toBe("quarter");
    const again = applyManualDrink(first.day, 50);
    expect(again.milestone).toBeNull();
  });

  it("RU-23 a waiting water reminder is answered as Done and the typed amount is added once", () => {
    const res = answerWithManualDrink(day(), occ("water"), 400, water)!;
    expect(res.day.waterMl).toBe(400);
    expect(res.day.done).toBe(1);
    expect(res.occ.status).toBe("done");
  });

  it("RU-23 a snoozed water reminder is answered too", () => {
    const res = answerWithManualDrink(day(), occ("water", { status: "snoozed", snoozeCount: 1 }), 250, water)!;
    expect(res.occ.status).toBe("done");
    expect(res.day.waterMl).toBe(250);
  });

  it("RU-23 a manual drink never answers a non-water reminder", () => {
    expect(answerWithManualDrink(day(), occ("stand"), 250, water)).toBeNull();
  });
});

describe("F9 subtracting water (BR-38, RU-25)", () => {
  it("RU-25 subtracting changes only the water total; Done and other counts stay", () => {
    const start = { ...day(), waterMl: 750, done: 3, snoozed: 1, skipped: 1, missed: 1 };
    const res = applySubtractDrink(start, 250);
    expect(res.waterMl).toBe(500);
    expect([res.done, res.snoozed, res.skipped, res.missed]).toEqual([3, 1, 1, 1]);
  });

  it("BR-39 / BR-38 subtracting more than the total stops at 0", () => {
    expect(applySubtractDrink({ ...day(), waterMl: 100 }, 250).waterMl).toBe(0);
  });

  it("RU-25 a milestone note already shown today is not shown again after subtracting and adding back", () => {
    const reached = applyManualDrink(day(), 1000); // reaches 1/4, 1/3 and 1/2
    expect(reached.milestone).toBe("half");
    const down = applySubtractDrink(reached.day, 600); // back to 400 ml
    expect(down.milestonesShown).toEqual(reached.day.milestonesShown);
    const upAgain = applyManualDrink(down, 600); // 1,000 ml again
    expect(upAgain.milestone).toBeNull();
  });
});
