import { describe, expect, it } from "vitest";
import { SUMMARY_DAYS, hasWaterStar, lastSevenDays, newDay, waterLog } from "../src/lib/day";
import { dayKey } from "../src/lib/time";
import type { DayRecord } from "../src/lib/types";

const day = (d: number, waterMl: number, goalMl = 2000): DayRecord => ({ ...newDay(dayKey(new Date(2026, 10, d)), goalMl), waterMl }); // November
const today: DayRecord = { ...newDay("2026-12-12", 2000), waterMl: 500 };
// 30 Nov days in history: 13 Nov .. 11 Dec (29 days) + a few older ones that must not show.
const history = Array.from({ length: 35 }, (_, i) => day(7 + i, i % 2 === 0 ? 2000 : 1500));

describe("F19 water log", () => {
  it("BR-65 shows 7 days by default, newest first, ending with today", () => {
    const log = waterLog(today, history, SUMMARY_DAYS);
    expect(log).toHaveLength(7);
    expect(log[0].date).toBe("2026-12-12");
    expect(log[1].date).toBe("2026-12-11");
    expect(log[6].date).toBe("2026-12-06");
  });

  it("BR-65 / RU-15 'Show 30 days' shows at most 30 days (today and the 29 before)", () => {
    const log = waterLog(today, history, 30);
    expect(log).toHaveLength(30);
    expect(log[29].date).toBe("2026-11-13");
    expect(waterLog(today, history, 99)).toHaveLength(30);
  });

  it("BR-65 days with no saved data are not listed", () => {
    expect(waterLog(today, [day(30, 800)], 30).map((d) => d.date)).toEqual(["2026-12-12", "2026-11-30"]);
  });

  it("RU-45 a day gets a star when its water total reaches that day's saved goal", () => {
    expect(hasWaterStar(day(1, 2000))).toBe(true);
    expect(hasWaterStar(day(1, 2400, 2400))).toBe(true);
    expect(hasWaterStar(day(1, 1999))).toBe(false);
    expect(hasWaterStar(day(1, 2000, 2500))).toBe(false); // that day's goal was higher
    expect(hasWaterStar(day(1, 0, 0))).toBe(false); // no goal
  });

  it("BR-17 the 7-day view still shows 7 days although 30 are kept", () => {
    expect(lastSevenDays(today, history)).toHaveLength(7);
  });
});
