import { describe, expect, it } from "vitest";
import {
  DEFAULT_GOAL_ML,
  DEFAULT_PER_DRINK_ML,
  REMINDER_AMOUNT_MAX_ML,
  REMINDER_AMOUNT_MIN_ML,
  WATER_DISCLAIMER,
  amountPerReminder,
  addDrink,
  isValidDrinkAmount,
  isValidHeight,
  isValidWeight,
  nextMilestone,
  recommendGoal,
  remainingMl,
  subtractDrink,
  validateWaterSettings,
} from "../src/lib/water";
import type { MilestoneId } from "../src/lib/types";

describe("F1a / F1b water", () => {
  it("BR-08 / Q12 defaults are a 2,000 ml goal and 250 ml per drink", () => {
    expect(DEFAULT_GOAL_ML).toBe(2000);
    expect(DEFAULT_PER_DRINK_ML).toBe(250);
  });

  it("BR-08 goal and amount per drink must be more than 0", () => {
    expect(validateWaterSettings({ goalMl: 2000, perDrinkMl: 250, cheerMessage: "", weightKg: null })).toEqual([]);
    expect(validateWaterSettings({ goalMl: 0, perDrinkMl: 0, cheerMessage: "", weightKg: null })).toHaveLength(2);
  });

  it("BR-09 each Done adds the amount per drink to today's total", () => {
    expect(addDrink(500, 250)).toBe(750);
  });

  it("RU-07 daily goal = 1,500 ml x body surface area (Mosteller), rounded to the nearest 10 ml", () => {
    expect(recommendGoal(55, 160)).toBe(2350); // BRD example: BSA 1.56 m²
    expect(recommendGoal(60, 170)).toBe(2520); // BSA √(10200/3600) = 1.683 -> 2,525 -> 2,520
    expect(recommendGoal(81, 180)).toBe(3020); // BSA √(14580/3600) = 2.0125 -> 3,018.7 -> 3,020
  });

  it("BR-11 / RU-07 weight and height are both needed before a goal can be suggested (no min/max limits)", () => {
    expect(isValidWeight(null)).toBe(false);
    expect(isValidWeight(0)).toBe(false);
    expect(isValidWeight(60)).toBe(true);
    expect(isValidWeight(250)).toBe(true);
    expect(isValidHeight(undefined)).toBe(false);
    expect(isValidHeight(null)).toBe(false);
    expect(isValidHeight(-5)).toBe(false);
    expect(isValidHeight(160)).toBe(true);
  });

  it("BR-12 / RU-07 the disclaimer uses the BRD wording", () => {
    expect(WATER_DISCLAIMER).toBe(
      "This is a general estimate, not medical advice. Needs change with health, activity and weather. Ask a doctor if you have a medical condition.",
    );
  });

  it("BR-10 / Q13b cheer-up at 1/4, 1/3, 1/2 and the goal, each once a day", () => {
    let total = 0;
    let shown: MilestoneId[] = [];
    const seen: (MilestoneId | null)[] = [];
    for (let i = 0; i < 9; i++) {
      const after = addDrink(total, 250);
      const m = nextMilestone(total, after, 2000, shown);
      seen.push(m.milestone);
      shown = [...shown, ...m.crossed];
      total = after;
    }
    // drinks 1..9 with 250 ml: 250, 500, 750, 1000, 1250, 1500, 1750, 2000, 2250
    expect(seen).toEqual([null, "quarter", "third", "half", null, null, null, "goal", null]);
  });

  it("BR-10 one big drink that passes two milestones shows the higher one and marks both", () => {
    const m = nextMilestone(0, 700, 2000, []);
    expect(m.milestone).toBe("third");
    expect(m.crossed).toEqual(["quarter", "third"]);
  });
});

describe("BR-37 typed water amount", () => {
  it("BR-37 a typed amount must be a whole number of ml above 0", () => {
    expect(isValidDrinkAmount(250)).toBe(true);
    expect(isValidDrinkAmount(1)).toBe(true);
    expect(isValidDrinkAmount(0)).toBe(false);
    expect(isValidDrinkAmount(-100)).toBe(false);
    expect(isValidDrinkAmount(12.5)).toBe(false);
  });
});

describe("F9 amount per water reminder and subtracting", () => {
  it("BR-39 subtracting never takes the total below 0", () => {
    expect(subtractDrink(500, 250)).toBe(250);
    expect(subtractDrink(100, 250)).toBe(0);
    expect(subtractDrink(0, 250)).toBe(0);
  });

  it("RU-24 remaining ml = goal − total, never below 0", () => {
    expect(remainingMl(2000, 750)).toBe(1250);
    expect(remainingMl(2000, 2500)).toBe(0);
  });

  it("RU-24 amount = remaining ÷ reminders left, rounded to the nearest 10 ml", () => {
    expect(amountPerReminder(1250, 6, 250)).toBe(210); // 208.33 -> 210
    expect(amountPerReminder(1000, 4, 250)).toBe(250);
    expect(amountPerReminder(1300, 4, 250)).toBe(330); // 325 -> 330
  });

  it("RU-24 amount is kept between 100 ml and 500 ml", () => {
    expect(REMINDER_AMOUNT_MIN_ML).toBe(100);
    expect(REMINDER_AMOUNT_MAX_ML).toBe(500);
    expect(amountPerReminder(1800, 2, 250)).toBe(500); // 900 -> 500
    expect(amountPerReminder(200, 5, 250)).toBe(100); // 40 -> 100
  });

  it("RU-24 falls back to the amount-per-drink setting when no reminders are left or the goal is reached", () => {
    expect(amountPerReminder(1000, 0, 250)).toBe(250);
    expect(amountPerReminder(0, 5, 300)).toBe(300);
  });
});
