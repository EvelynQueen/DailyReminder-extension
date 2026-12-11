import { MINUTE_MS } from "./time";
import type { EstimateUnit, Task } from "./types";

// RU-14: an estimate in days counts as 8 working hours per day.
export const HOURS_PER_DAY = 8;

export function estimateMinutes(value: number, unit: EstimateUnit): number {
  if (unit === "d") return value * HOURS_PER_DAY * 60;
  if (unit === "h") return value * 60;
  return value;
}

export type Quadrant = "Q1" | "Q2" | "Q3" | "Q4";

// RU-10: the quadrant comes only from the two yes/no flags.
export function quadrant(urgent: boolean, important: boolean): Quadrant {
  if (urgent && important) return "Q1";
  if (!urgent && important) return "Q2";
  if (urgent && !important) return "Q3";
  return "Q4";
}

export const QUADRANT_LABEL: Record<Quadrant, string> = {
  Q1: "Do first",
  Q2: "Schedule",
  Q3: "Delegate or keep short",
  Q4: "Drop or do later",
};

/** Q29 / BR-49: tasks shown in four quadrant boxes (Q1, Q2, Q3, Q4), each sorted by RU-30. Done tasks are left out. */
export function groupByQuadrant(tasks: Task[]): Record<Quadrant, Task[]> {
  const groups: Record<Quadrant, Task[]> = { Q1: [], Q2: [], Q3: [], Q4: [] };
  for (const t of tasks) if (t.doneAt === null) groups[quadrant(t.urgent, t.important)].push(t);
  return { Q1: sortInBox(groups.Q1), Q2: sortInBox(groups.Q2), Q3: sortInBox(groups.Q3), Q4: sortInBox(groups.Q4) };
}

// BR-47 / RU-14: estimate in minutes (1 hour = 60 min, 1 day = 480 min).
export function estimateInMinutes(t: Task): number {
  return estimateMinutes(t.estimateValue, t.estimateUnit);
}

// RU-30 inside a box: estimate shortest first, then due date earliest first (no due date after any due date),
// then the order the tasks were added (the list order, earliest first).
export function sortInBox(tasks: Task[]): Task[] {
  return tasks
    .map((t, i) => ({ t, i }))
    .sort((a, b) => {
      const est = estimateInMinutes(a.t) - estimateInMinutes(b.t);
      if (est !== 0) return est;
      const da = a.t.dueDate ?? null;
      const db = b.t.dueDate ?? null;
      if (da !== db) {
        if (da === null) return 1;
        if (db === null) return -1;
        return da < db ? -1 : 1;
      }
      return a.i - b.i;
    })
    .map((x) => x.t);
}

// RU-31 / BR-50: an estimate of 15 minutes or less is a "Quick win".
export const QUICK_WIN_MAX_MIN = 15;
export function isQuickWin(t: Task): boolean {
  return estimateInMinutes(t) <= QUICK_WIN_MAX_MIN;
}

// BR-48: a due date is optional; if given it must be a real date "YYYY-MM-DD".
export function isValidDueDate(value: string | null | undefined): boolean {
  if (value === null || value === undefined || value === "") return true;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return false;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.getFullYear() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1 && d.getDate() === Number(m[3]);
}

// BR-20: plain-English checks before saving a task.
export function validateTask(title: string, value: number): string[] {
  const problems: string[] = [];
  if (!title.trim()) problems.push("Give the task a name.");
  if (!Number.isFinite(value) || value <= 0) problems.push("Estimate must be more than 0.");
  return problems;
}

export const isRunning = (t: Task) => t.startedAt !== null && t.doneAt === null;

/** BR-22: time spent since the user pressed Start (Q25a). */
export function elapsedMs(t: Task, now: number): number {
  if (t.startedAt === null) return 0;
  return (t.doneAt ?? now) - t.startedAt;
}

// RU-13: when time on a task passes its estimate, suggest a break once, then again every 30 minutes while it runs.
export const REPEAT_SUGGEST_MIN = 30;

/** Time of the next break suggestion strictly after `after`, or null if the task isn't running. */
export function nextBreakSuggestionAt(t: Task, after: number): number | null {
  if (!isRunning(t) || t.startedAt === null) return null;
  const first = t.startedAt + estimateMinutes(t.estimateValue, t.estimateUnit) * MINUTE_MS;
  if (after < first) return first;
  const repeat = REPEAT_SUGGEST_MIN * MINUTE_MS;
  return first + (Math.floor((after - first) / repeat) + 1) * repeat;
}

/** RU-13: is a suggestion due at `now` (task running and over its estimate)? */
export function isOverEstimate(t: Task, now: number): boolean {
  return isRunning(t) && elapsedMs(t, now) >= estimateMinutes(t.estimateValue, t.estimateUnit) * MINUTE_MS;
}

export function formatElapsed(ms: number): string {
  const totalMin = Math.floor(ms / MINUTE_MS);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}
