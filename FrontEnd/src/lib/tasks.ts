import { MINUTE_MS, dayKey } from "./time";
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

/**
 * RU-32 / RU-33: the task clock. `runMs` = running time saved before the current run; `runningSince` = when the
 * current run started (null = paused or not running). Tasks saved before v0.5 only have `startedAt`:
 * an unfinished one counts as running since it started, a finished one ran from start to done.
 */
export function clockOf(t: Task): { runMs: number; runningSince: number | null } {
  if (t.runningSince !== undefined) return { runMs: t.runMs ?? 0, runningSince: t.doneAt === null ? t.runningSince : null };
  if (t.startedAt === null) return { runMs: 0, runningSince: null };
  if (t.doneAt !== null) return { runMs: t.doneAt - t.startedAt, runningSince: null };
  return { runMs: 0, runningSince: t.startedAt };
}

/** RU-33: the clock is running now (started, not done, not paused). */
export const isRunning = (t: Task) => t.doneAt === null && clockOf(t).runningSince !== null;

/** RU-33: started but paused. */
export const isPaused = (t: Task) => t.doneAt === null && t.startedAt !== null && clockOf(t).runningSince === null;

/** RU-32: running time only (paused time is not counted). */
export function elapsedMs(t: Task, now: number): number {
  const c = clockOf(t);
  return c.runMs + (c.runningSince !== null ? Math.max(0, now - c.runningSince) : 0);
}

const estimateMs = (t: Task) => estimateMinutes(t.estimateValue, t.estimateUnit) * MINUTE_MS;

/** RU-32 / BR-51: time left of the estimate; below 0 means "over" by that much. */
export function countdownMs(t: Task, now: number): number {
  return estimateMs(t) - elapsedMs(t, now);
}

// RU-33: start or resume a task. Only one task runs at a time, so the running one is paused first.
export function startTask(tasks: Task[], id: string, now: number): Task[] {
  return tasks.map((t) => {
    if (t.id === id) {
      if (t.doneAt !== null || isRunning(t)) return t;
      return { ...t, startedAt: t.startedAt ?? now, runMs: clockOf(t).runMs, runningSince: now };
    }
    return isRunning(t) ? pauseTask(t, now) : t;
  });
}

// RU-33: pause: the running time so far is saved and the clock stops.
export function pauseTask(t: Task, now: number): Task {
  if (!isRunning(t)) return t;
  return { ...t, runMs: elapsedMs(t, now), runningSince: null };
}

// BR-23 / RU-34: mark done; the clock stops.
export function finishTask(t: Task, now: number): Task {
  if (t.doneAt !== null) return t;
  return { ...t, runMs: elapsedMs(t, now), runningSince: null, doneAt: now };
}

/** RU-41: a finished task is "on time" when its running time did not pass its estimate. */
export function finishedOnTime(t: Task): boolean {
  return t.doneAt !== null && countdownMs(t, t.doneAt) >= 0;
}

// RU-35 / BR-54: Redo: not done any more, clock back to the full estimate (not started).
// Today's "tasks done" goes down because tasksDoneOn counts doneAt (BR-16).
export function redoTask(t: Task): Task {
  return { ...t, doneAt: null, startedAt: null, runMs: 0, runningSince: null };
}

// RU-37 / BR-56: delete a task for good (done or not), after the user confirmed in the UI.
// A running task's clock and break suggestions stop because the task is gone (the background rebuilds its timers);
// a task finished today no longer counts in "tasks done" (tasksDoneOn counts the task list, BR-16).
export function deleteTask(tasks: Task[], id: string): Task[] {
  return tasks.filter((t) => t.id !== id);
}

/** BR-60: the fields the user can change when editing a task. */
export type TaskFields = Pick<Task, "title" | "estimateValue" | "estimateUnit" | "urgent" | "important" | "dueDate">;

/** RU-40: only unfinished tasks (not started, running or paused) can be edited; a done task is Redone first. */
export const canEdit = (t: Task) => t.doneAt === null;

// RU-40 / BR-60: save the edited fields. The clock (start time, running time, current run) is kept,
// so the countdown becomes the new estimate minus the time already run (RU-32).
// The quadrant and the place in the boxes or the list below follow from the new fields (RU-30, RU-36).
export function editTask(t: Task, fields: TaskFields): Task {
  if (!canEdit(t)) return t;
  return { ...t, ...fields, title: fields.title.trim(), dueDate: fields.dueDate || null };
}

// RU-43 / BR-63: names longer than 3 words show the first 3 words + "…". Words are split on spaces.
export const SHORT_TITLE_WORDS = 3;
export function shortTitle(title: string): { text: string; shortened: boolean } {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length <= SHORT_TITLE_WORDS) return { text: title.trim(), shortened: false };
  return { text: `${words.slice(0, SHORT_TITLE_WORDS).join(" ")}…`, shortened: true };
}

// RU-13: when running time passes the estimate, suggest a break once, then every 30 minutes of running time.
export const REPEAT_SUGGEST_MIN = 30;

/** Time of the next break suggestion strictly after `after`, or null if the task isn't running (RU-33: none while paused). */
export function nextBreakSuggestionAt(t: Task, after: number): number | null {
  const c = clockOf(t);
  if (!isRunning(t) || c.runningSince === null) return null;
  const est = estimateMs(t);
  const ranBy = c.runMs + (after - c.runningSince);
  if (ranBy < est) return c.runningSince + (est - c.runMs);
  const repeat = REPEAT_SUGGEST_MIN * MINUTE_MS;
  const k = Math.floor((ranBy - est) / repeat) + 1;
  return c.runningSince + (est + k * repeat - c.runMs);
}

/** RU-13: is a suggestion due at `now` (task running and over its estimate)? */
export function isOverEstimate(t: Task, now: number): boolean {
  return isRunning(t) && elapsedMs(t, now) >= estimateMs(t);
}

export interface TaskBoard {
  boxes: Record<Quadrant, { open: Task[]; done: Task[] }>;
  below: Task[];
}

// BR-53 / BR-55 / RU-34 / RU-36: what the Tasks screen shows.
// Boxes: unfinished tasks due today or later (sorted by RU-30), then today's finished tasks (crossed out, by finish time).
// Below: unfinished overdue tasks (oldest due date first), then unfinished tasks with no due date; each group by RU-30.
export function taskBoard(tasks: Task[], today: string): TaskBoard {
  const boxes: TaskBoard["boxes"] = { Q1: { open: [], done: [] }, Q2: { open: [], done: [] }, Q3: { open: [], done: [] }, Q4: { open: [], done: [] } };
  const overdue: Task[] = [];
  const undated: Task[] = [];
  for (const t of tasks) {
    const q = quadrant(t.urgent, t.important);
    if (t.doneAt !== null) {
      if (dayKey(new Date(t.doneAt)) === today) boxes[q].done.push(t);
    } else if (!t.dueDate) undated.push(t);
    else if (t.dueDate < today) overdue.push(t);
    else boxes[q].open.push(t);
  }
  for (const q of Object.keys(boxes) as Quadrant[]) {
    boxes[q].open = sortInBox(boxes[q].open);
    boxes[q].done = [...boxes[q].done].sort((a, b) => (a.doneAt ?? 0) - (b.doneAt ?? 0));
  }
  const byQuadrantThenBox = (list: Task[]) =>
    (["Q1", "Q2", "Q3", "Q4"] as Quadrant[]).flatMap((q) => sortInBox(list.filter((t) => quadrant(t.urgent, t.important) === q)));
  const dueDates = [...new Set(overdue.map((t) => t.dueDate as string))].sort();
  const below = [...dueDates.flatMap((d) => byQuadrantThenBox(overdue.filter((t) => t.dueDate === d))), ...byQuadrantThenBox(undated)];
  return { boxes, below };
}

export function formatElapsed(ms: number): string {
  const totalMin = Math.floor(ms / MINUTE_MS);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}
