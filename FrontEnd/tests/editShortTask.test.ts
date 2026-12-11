import { describe, expect, it } from "vitest";
import { canEdit, countdownMs, editTask, finishTask, pauseTask, quadrant, shortTitle, startTask, taskBoard, type TaskFields } from "../src/lib/tasks";
import type { Task } from "../src/lib/types";

const M = 60_000;
const t0 = new Date(2026, 11, 11, 9, 0).getTime();
const today = "2026-12-11";
const task = (over: Partial<Task> = {}): Task => ({
  id: "a",
  title: "Report",
  estimateValue: 30,
  estimateUnit: "min",
  urgent: false,
  important: false,
  startedAt: null,
  doneAt: null,
  dueDate: null,
  runMs: 0,
  runningSince: null,
  ...over,
});
const fieldsOf = (t: Task, over: Partial<TaskFields> = {}): TaskFields => ({
  title: t.title,
  estimateValue: t.estimateValue,
  estimateUnit: t.estimateUnit,
  urgent: t.urgent,
  important: t.important,
  dueDate: t.dueDate ?? null,
  ...over,
});

describe("F15 edit a task", () => {
  it("RU-40 every field can be changed, and the name is trimmed", () => {
    const t = task();
    const e = editTask(t, { title: "  Sales report  ", estimateValue: 2, estimateUnit: "h", urgent: true, important: true, dueDate: "2026-12-20" });
    expect(e).toMatchObject({ id: "a", title: "Sales report", estimateValue: 2, estimateUnit: "h", urgent: true, important: true, dueDate: "2026-12-20" });
  });

  it("RU-40 saving moves the task to its new quadrant or to the list below", () => {
    const t = task({ dueDate: today });
    const moved = editTask(t, fieldsOf(t, { urgent: true, important: true }));
    expect(quadrant(moved.urgent, moved.important)).toBe("Q1");
    expect(taskBoard([moved], today).boxes.Q1.open.map((x) => x.id)).toEqual(["a"]);
    const undated = editTask(moved, fieldsOf(moved, { dueDate: "" }));
    expect(undated.dueDate).toBeNull();
    expect(taskBoard([undated], today).below.map((x) => x.id)).toEqual(["a"]);
  });

  it("RU-40 a started task keeps its running time: countdown = new estimate − running time", () => {
    const [running] = startTask([task()], "a", t0);
    const paused = pauseTask(running, t0 + 10 * M); // ran 10 min of 30
    const longer = editTask(paused, fieldsOf(paused, { estimateValue: 45 }));
    expect(countdownMs(longer, t0 + 60 * M)).toBe(35 * M);
    const stillRunning = editTask(running, fieldsOf(running, { estimateValue: 1, estimateUnit: "h" }));
    expect(stillRunning.runningSince).toBe(t0);
    expect(countdownMs(stillRunning, t0 + 20 * M)).toBe(40 * M);
  });

  it("RU-40 a done task cannot be edited (Redo it first)", () => {
    const done = finishTask(task({ startedAt: t0, runningSince: t0 }), t0 + 5 * M);
    expect(canEdit(done)).toBe(false);
    expect(editTask(done, fieldsOf(done, { title: "Changed" }))).toBe(done);
    expect(canEdit(task())).toBe(true);
  });
});

describe("F18 short task names", () => {
  it("RU-43 a name longer than 3 words shows its first 3 words + …", () => {
    expect(shortTitle("Write the monthly sales report")).toEqual({ text: "Write the monthly…", shortened: true });
  });

  it("RU-43 a name of 3 words or fewer is shown in full", () => {
    expect(shortTitle("Call the bank")).toEqual({ text: "Call the bank", shortened: false });
    expect(shortTitle("Email")).toEqual({ text: "Email", shortened: false });
  });

  it("RU-43 words are split on spaces (extra spaces don't count as words)", () => {
    expect(shortTitle("  Plan   next   week  ")).toEqual({ text: "Plan   next   week", shortened: false }); // 3 words: shown in full
    expect(shortTitle("Fix bug#12 in   login page")).toEqual({ text: "Fix bug#12 in…", shortened: true });
  });
});
