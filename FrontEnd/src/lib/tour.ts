import type { TourState } from "./types";

// RU-18: at most 5 steps: (1) your name, (2) set up reminders, (3) water goal,
// (4) AI note after a break, with an optional field to paste an API key, (5) quotes and tasks.
export const TOUR_STEPS = [
  { id: "name", title: "Your name" },
  { id: "reminders", title: "Set up reminders" },
  { id: "water", title: "Water goal" },
  { id: "ai", title: "A note after each break" },
  { id: "extras", title: "Quotes and tasks" },
] as const;

export type TourStepId = (typeof TOUR_STEPS)[number]["id"];

// RU-19 / BR-27: the tour starts by itself only until it has been finished or skipped once.
export function shouldAutoStartTour(state: TourState | undefined): boolean {
  return !state?.completed;
}

// BR-29: back and next stay inside the steps.
export function nextStep(index: number): number {
  return Math.min(index + 1, TOUR_STEPS.length - 1);
}
export function prevStep(index: number): number {
  return Math.max(index - 1, 0);
}

/** Port name the popup opens while the tour is on screen (RU-20). */
export const TOUR_PORT = "tour-open";
