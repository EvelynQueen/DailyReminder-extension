import type { MilestoneId, WaterSettings } from "./types";

// BR-08 defaults (Q12): goal 2,000 ml, 250 ml per drink.
export const DEFAULT_GOAL_ML = 2000;
export const DEFAULT_PER_DRINK_ML = 250;

export function defaultWaterSettings(): WaterSettings {
  return { goalMl: DEFAULT_GOAL_ML, perDrinkMl: DEFAULT_PER_DRINK_ML, cheerMessage: "", weightKg: null };
}

// RU-01 / BR-09: each water Done adds the amount per drink to today's total.
export function addDrink(totalMl: number, perDrinkMl: number): number {
  return totalMl + perDrinkMl;
}

// BR-37: a drink logged by hand must be a whole number of ml above 0.
export function isValidDrinkAmount(ml: number): boolean {
  return Number.isInteger(ml) && ml > 0;
}

// BR-10 (Q13b): cheer-up milestones at 1/4, 1/3, 1/2 of the goal and the goal itself.
export const MILESTONES: { id: MilestoneId; fraction: number }[] = [
  { id: "quarter", fraction: 1 / 4 },
  { id: "third", fraction: 1 / 3 },
  { id: "half", fraction: 1 / 2 },
  { id: "goal", fraction: 1 },
];

/**
 * BR-10: which milestones this drink reached for the first time today.
 * `milestone` is the highest one (the note to show); `crossed` are all of them (so none repeats today).
 */
export function nextMilestone(
  beforeMl: number,
  afterMl: number,
  goalMl: number,
  alreadyShown: MilestoneId[],
): { milestone: MilestoneId | null; crossed: MilestoneId[] } {
  if (goalMl <= 0) return { milestone: null, crossed: [] };
  const crossed = MILESTONES.filter(
    (m) => !alreadyShown.includes(m.id) && afterMl >= goalMl * m.fraction && afterMl > beforeMl,
  ).map((m) => m.id);
  return { milestone: crossed.length ? crossed[crossed.length - 1] : null, crossed };
}

// RU-07: daily goal (ml) = 35 x body weight (kg). Only the goal is suggested (Q24b); no min/max limits (Q24a).
export const ML_PER_KG = 35;
export function recommendGoal(weightKg: number): number {
  return Math.round(ML_PER_KG * weightKg);
}

/** Q24: a weight is needed for a suggestion. Any positive number is accepted (no limits, Q24a). */
export function isValidWeight(kg: number | null): kg is number {
  return kg !== null && Number.isFinite(kg) && kg > 0;
}

// RU-07 / BR-12: shown every time the recommendation is shown.
export const WATER_DISCLAIMER =
  "This is a general estimate, not medical advice. Needs change with health, activity and weather. Ask a doctor if you have a medical condition.";

// BR-08: plain-English checks before saving water settings.
export function validateWaterSettings(w: WaterSettings): string[] {
  const problems: string[] = [];
  if (!Number.isFinite(w.goalMl) || w.goalMl <= 0) problems.push("Daily goal must be more than 0 ml.");
  if (!Number.isFinite(w.perDrinkMl) || w.perDrinkMl <= 0) problems.push("Amount per drink must be more than 0 ml.");
  return problems;
}

export function formatMl(ml: number): string {
  return `${ml.toLocaleString("en-US")} ml`;
}
