import { describe, expect, it } from "vitest";
import { activeEndToday, isActiveAt, nextActiveDue, validateActiveHours } from "../src/lib/activeHours";
import { decideDue, decideSnoozeReturn, waterRemindersLeft } from "../src/lib/scheduler";
import { validateReminder } from "../src/lib/reminders";
import type { QuietWindow, Reminder } from "../src/lib/types";

const at = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m).getTime();
const water = (over: Partial<Reminder> = {}): Reminder => ({
  id: "w",
  kind: "water",
  name: "Water",
  cycleMin: 45,
  durationSec: 60,
  note: "",
  snoozeMin: 5,
  enabled: true,
  activeHours: { from: "08:00", to: "20:00" },
  ...over,
});
const due = (r: Reminder, now: number, quietWindows: QuietWindow[] = []) =>
  decideDue({ reminder: r, now, quietWindows, slots: [], tourOpen: false, hasOpenOccurrence: false });

describe("F20 active hours per reminder", () => {
  it("RU-46 inside its active hours a reminder shows as usual", () => {
    expect(isActiveAt(water(), at(12, 8, 0))).toBe(true);
    expect(isActiveAt(water(), at(12, 19, 59))).toBe(true);
    expect(due(water(), at(12, 10, 0)).kind).toBe("show");
  });

  it("RU-46 outside its active hours it is not shown and not recorded", () => {
    expect(isActiveAt(water(), at(12, 7, 59))).toBe(false);
    expect(isActiveAt(water(), at(12, 20, 0))).toBe(false);
    expect(due(water(), at(12, 7, 30)).kind).toBe("inactive");
  });

  it("RU-46 the first reminder comes one cycle after the start time (08:00 + 45 min = 08:45)", () => {
    expect(due(water(), at(12, 7, 30))).toEqual({ kind: "inactive", nextDueAt: at(12, 8, 45) });
    expect(nextActiveDue(water(), at(12, 6, 0))).toBe(at(12, 8, 45));
  });

  it("RU-46 after the end time there are none until the next day", () => {
    expect(due(water(), at(12, 20, 15))).toEqual({ kind: "inactive", nextDueAt: at(13, 8, 45) });
    expect(due(water(), at(12, 23, 59)).kind).toBe("inactive");
  });

  it("RU-46 no active hours = all day, as before", () => {
    const allDay = water({ activeHours: null });
    expect(isActiveAt(allDay, at(12, 3, 0))).toBe(true);
    expect(activeEndToday(allDay, at(12, 3, 0))).toBeNull();
    expect(due(allDay, at(12, 3, 0)).kind).toBe("show");
  });

  it("RU-46 a snooze that would come back after the end time is dropped", () => {
    expect(decideSnoozeReturn(at(12, 20, 3), [], false, water())).toBe("drop");
    expect(decideSnoozeReturn(at(12, 19, 58), [], false, water())).toBe("show");
  });

  it("RU-46 quiet hours still apply inside active hours", () => {
    const lunch: QuietWindow = { id: "q", start: "12:00", end: "13:00", days: "every" };
    expect(due(water(), at(12, 12, 30), [lunch]).kind).toBe("quiet");
  });

  it("RU-46 / RU-24 water reminders left count only due times before the end time", () => {
    // 18:00, next due 18:30, every 45 min, active until 20:00: 18:30 and 19:15 (20:00 is outside).
    const left = waterRemindersLeft({ now: at(12, 18, 0), reminders: [water()], schedule: { w: { nextDueAt: at(12, 18, 30), cycleMin: 45 } }, quietWindows: [], waitingCount: 0 });
    expect(left).toBe(2);
    // 06:00 with the next due at 06:45 (outside): counting starts at 08:45 -> 08:45, 09:30 ... 19:15 = 15 times.
    const early = waterRemindersLeft({ now: at(12, 6, 0), reminders: [water()], schedule: { w: { nextDueAt: at(12, 6, 45), cycleMin: 45 } }, quietWindows: [], waitingCount: 0 });
    expect(early).toBe(15);
  });

  it("BR-66 active hours are optional; if set, start must be before end (same day)", () => {
    expect(validateActiveHours(null)).toEqual([]);
    expect(validateActiveHours({ from: "08:00", to: "20:00" })).toEqual([]);
    expect(validateActiveHours({ from: "20:00", to: "08:00" })).toEqual(["Active hours must start before they end (same day)."]);
    expect(validateActiveHours({ from: "08:00", to: "" }).length).toBe(1);
    expect(validateReminder(water({ activeHours: { from: "10:00", to: "10:00" } }))).toContain("Active hours must start before they end (same day).");
  });
});
