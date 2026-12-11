import { describe, expect, it } from "vitest";
import { newDay, taskWeekStats, weekStart } from "../src/lib/day";
import type { DayRecord } from "../src/lib/types";

const past = (date: string, tasksDone: number): DayRecord => ({ ...newDay(date, 2000), tasksDone });

describe("F22 tasks done per day and per week", () => {
  it("RU-48 a week starts on Monday (local time)", () => {
    expect(weekStart("2026-12-12")).toBe("2026-12-07"); // Saturday -> Monday 7 Dec
    expect(weekStart("2026-12-07")).toBe("2026-12-07"); // Monday itself
    expect(weekStart("2026-12-13")).toBe("2026-12-07"); // Sunday belongs to the week before it
    expect(weekStart("2026-12-01")).toBe("2026-11-30"); // across a month
  });

  it("RU-48 this week = Monday to today; days still to come are empty", () => {
    const history = [past("2026-12-07", 2), past("2026-12-08", 4), past("2026-12-10", 1), past("2026-12-11", 3)];
    const s = taskWeekStats("2026-12-12", 5, history);
    expect(s.days.map((d) => d.count)).toEqual([2, 4, 0, 1, 3, 5, null]);
    expect(s.today).toBe(5);
    expect(s.thisWeek).toBe(15);
  });

  it("RU-48 last week = the Monday-Sunday before this week", () => {
    const history = [past("2026-11-30", 1), past("2026-12-03", 2), past("2026-12-06", 3), past("2026-11-29", 9), past("2026-12-07", 4)];
    expect(taskWeekStats("2026-12-12", 0, history).lastWeek).toBe(6); // 30 Nov, 3 Dec, 6 Dec only
  });

  it("RU-48 today's count follows the live task list (Redo / Delete); past days use the saved count", () => {
    const history = [past("2026-12-12", 7)]; // a stale copy of today must not be used
    expect(taskWeekStats("2026-12-12", 2, history).days[5].count).toBe(2);
  });
});
