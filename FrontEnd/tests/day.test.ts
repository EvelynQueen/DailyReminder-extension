import { describe, expect, it } from "vitest";
import { goalHit, isValidMood, lastSevenDays, newDay, rollDay, tasksDoneOn } from "../src/lib/day";
import { dayKey, nextMidnight } from "../src/lib/time";
import type { Task } from "../src/lib/types";

describe("RU-15 day and data / F5 summary", () => {
  it("RU-15 a new day starts at 00:00 local time: totals reset, the past day is kept", () => {
    const yesterday = { ...newDay("2026-12-10", 2000), waterMl: 1000, done: 4 };
    const r = rollDay(yesterday, [], new Date(2026, 11, 11, 0, 0, 1), 2000, () => 2);
    expect(r.rolled).toBe(true);
    expect(r.today).toEqual(newDay("2026-12-11", 2000));
    expect(r.history).toEqual([{ ...yesterday, tasksDone: 2 }]);
  });

  it("RU-15 nothing resets during the same day", () => {
    const today = { ...newDay("2026-12-11", 2000), waterMl: 500 };
    const r = rollDay(today, [], new Date(2026, 11, 11, 23, 59), 2000, () => 0);
    expect(r.rolled).toBe(false);
    expect(r.today.waterMl).toBe(500);
  });

  it("RU-15 the next reset is at midnight", () => {
    expect(nextMidnight(new Date(2026, 11, 11, 15, 30).getTime())).toBe(new Date(2026, 11, 12, 0, 0).getTime());
  });

  it("RU-15 only the last 30 days are kept (today and the 29 days before)", () => {
    const history = Array.from({ length: 35 }, (_, i) => newDay(dayKey(new Date(2026, 10, 6 + i)), 2000)); // 6 Nov .. 10 Dec
    const r = rollDay(newDay("2026-12-10", 2000), history, new Date(2026, 11, 11, 8), 2000, () => 0);
    expect(r.history).toHaveLength(29);
    expect(r.history[0].date).toBe("2026-11-12");
    expect(r.history[28].date).toBe("2026-12-10");
  });

  it("BR-17 the 7-day view ends with today", () => {
    const history = [newDay("2026-12-09", 2000), newDay("2026-12-10", 2000)];
    const week = lastSevenDays(newDay("2026-12-11", 2000), history);
    expect(week.map((d) => d.date)).toEqual(["2026-12-09", "2026-12-10", "2026-12-11"]);
  });

  it("BR-16 water goal hit or not", () => {
    expect(goalHit({ ...newDay("2026-12-11", 2000), waterMl: 2000 })).toBe(true);
    expect(goalHit({ ...newDay("2026-12-11", 2000), waterMl: 1999 })).toBe(false);
  });

  it("BR-16 / BR-23 tasks done are counted per day", () => {
    const task = (doneAt: number | null): Task => ({ id: "t", title: "t", estimateValue: 1, estimateUnit: "h", urgent: false, important: false, startedAt: null, doneAt });
    const tasks = [task(new Date(2026, 11, 11, 10).getTime()), task(new Date(2026, 11, 10, 10).getTime()), task(null)];
    expect(tasksDoneOn(tasks, "2026-12-11")).toBe(1);
  });

  it("Q26b mood check accepts whole numbers 1 to 5 only", () => {
    expect([1, 3, 5].every(isValidMood)).toBe(true);
    expect([0, 6, 2.5].some(isValidMood)).toBe(false);
  });
});
