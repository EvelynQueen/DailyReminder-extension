import { describe, expect, it } from "vitest";
import { dropExpiredQuietWindows, isQuiet, quietEndsAt, validateQuietWindow } from "../src/lib/quietHours";
import type { QuietWindow } from "../src/lib/types";

const at = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m);
const today = (start: string, end: string, date = "2026-12-12"): QuietWindow => ({ id: "t", start, end, days: "every", onlyDate: date });

describe("F21 today-only quiet hours", () => {
  it("RU-47 an 'Only today' window works like any quiet window on its day", () => {
    const w = [today("14:00", "15:30")];
    expect(isQuiet(at(12, 14, 30), w)).toBe(true);
    expect(isQuiet(at(12, 15, 30), w)).toBe(false);
    expect(quietEndsAt(at(12, 14, 0).getTime(), w)).toBe(at(12, 15, 30).getTime());
  });

  it("RU-47 it does not apply on any other day", () => {
    const w = [today("14:00", "15:30")];
    expect(isQuiet(at(13, 14, 30), w)).toBe(false);
    expect(isQuiet(at(11, 14, 30), w)).toBe(false);
  });

  it("RU-47 it must end before midnight (start before end)", () => {
    expect(validateQuietWindow(today("14:00", "15:00"))).toEqual([]);
    expect(validateQuietWindow(today("22:00", "07:00"))).toContain("A today-only window must end before midnight (start before end).");
  });

  it("RU-47 at midnight 'Only today' windows from an earlier day are deleted; others stay", () => {
    const every: QuietWindow = { id: "e", start: "22:00", end: "07:00", days: "every" };
    const windows = [every, today("14:00", "15:00", "2026-12-12"), { ...today("09:00", "10:00", "2026-12-13"), id: "n" }];
    expect(dropExpiredQuietWindows(windows, "2026-12-13").map((w) => w.id)).toEqual(["e", "n"]);
    expect(dropExpiredQuietWindows(windows, "2026-12-12")).toHaveLength(3);
  });
});
