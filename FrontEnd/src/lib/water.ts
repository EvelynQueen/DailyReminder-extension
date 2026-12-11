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

// BR-39: subtracting never takes today's total below 0 ml.
export function subtractDrink(totalMl: number, amountMl: number): number {
  return Math.max(0, totalMl - amountMl);
}

// RU-24: remaining ml = daily goal − today's total, never below 0.
export function remainingMl(goalMl: number, totalMl: number): number {
  return Math.max(0, goalMl - totalMl);
}

// RU-24: amount per water reminder, rounded to the nearest 10 ml and kept between 100 and 500 ml.
export const REMINDER_AMOUNT_STEP_ML = 10;
export const REMINDER_AMOUNT_MIN_ML = 100;
export const REMINDER_AMOUNT_MAX_ML = 500;

/** RU-24: remaining ÷ reminders left; falls back to the "amount per drink" setting when none are left or the goal is reached. */
export function amountPerReminder(remaining: number, remindersLeft: number, perDrinkMl: number): number {
  if (remindersLeft <= 0 || remaining <= 0) return perDrinkMl;
  const rounded = Math.round(remaining / remindersLeft / REMINDER_AMOUNT_STEP_ML) * REMINDER_AMOUNT_STEP_ML;
  return Math.min(REMINDER_AMOUNT_MAX_ML, Math.max(REMINDER_AMOUNT_MIN_ML, rounded));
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

// RU-07 (v0.9, body surface area method): BSA (m²) = √(height cm × weight kg ÷ 3600) (Mosteller),
// daily goal (ml) = 1,500 × BSA, rounded to the nearest 10 ml. Only the goal is suggested; no min/max limits.
export const ML_PER_M2 = 1500;
export function bodySurfaceArea(weightKg: number, heightCm: number): number {
  return Math.sqrt((heightCm * weightKg) / 3600);
}
export function recommendGoal(weightKg: number, heightCm: number): number {
  return Math.round((ML_PER_M2 * bodySurfaceArea(weightKg, heightCm)) / 10) * 10;
}

/** BR-11: weight is needed for a suggestion. Any positive number is accepted (no limits). */
export function isValidWeight(kg: number | null | undefined): kg is number {
  return kg !== null && kg !== undefined && Number.isFinite(kg) && kg > 0;
}

/** BR-11 (v0.9): height is needed too. Any positive number is accepted (no limits). */
export function isValidHeight(cm: number | null | undefined): cm is number {
  return cm !== null && cm !== undefined && Number.isFinite(cm) && cm > 0;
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
