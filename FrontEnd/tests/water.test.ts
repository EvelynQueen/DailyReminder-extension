import { describe, expect, it } from "vitest";
import {
  DEFAULT_GOAL_ML,
  DEFAULT_PER_DRINK_ML,
  WATER_DISCLAIMER,
  addDrink,
  isValidDrinkAmount,
  isValidWeight,
  nextMilestone,
  recommendGoal,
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

  it("RU-07 daily goal = 35 ml x body weight (kg)", () => {
    expect(recommendGoal(60)).toBe(2100);
    expect(recommendGoal(72.5)).toBe(2538);
  });

  it("RU-07 / Q24 a weight is needed before a goal can be suggested (no min/max limits, Q24a)", () => {
    expect(isValidWeight(null)).toBe(false);
    expect(isValidWeight(0)).toBe(false);
    expect(isValidWeight(60)).toBe(true);
    expect(isValidWeight(250)).toBe(true);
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
