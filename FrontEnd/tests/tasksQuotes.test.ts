import { describe, expect, it } from "vitest";
import { QUICK_WIN_MAX_MIN, countdownMs, deleteTask, elapsedMs, estimateInMinutes, estimateMinutes, finishTask, groupByQuadrant, isOverEstimate, isPaused, isQuickWin, isRunning, isValidDueDate, nextBreakSuggestionAt, pauseTask, quadrant, redoTask, sortInBox, startTask, taskBoard, validateTask } from "../src/lib/tasks";
import { tasksDoneOn } from "../src/lib/day";
import { DEFAULT_QUOTE_PERIOD_MIN, MIN_QUOTE_PERIOD_MIN, canShowQuote, isValidQuotePeriod, pickNextQuote } from "../src/lib/quotes";
import type { Quote, Task } from "../src/lib/types";

const M = 60_000;
const t0 = new Date(2026, 11, 11, 9, 0).getTime();
const task = (over: Partial<Task> = {}): Task => ({
  id: "t1", title: "Report", estimateValue: 30, estimateUnit: "min", urgent: false, important: false, startedAt: t0, doneAt: null, ...over,
});

describe("F2 / F2a tasks", () => {
  it("RU-14 a day of estimate counts as 8 working hours", () => {
    expect(estimateMinutes(1, "d")).toBe(480);
    expect(estimateMinutes(2, "h")).toBe(120);
    expect(estimateMinutes(30, "min")).toBe(30);
  });

  it("RU-10 the quadrant comes only from the urgent and important flags", () => {
    expect(quadrant(true, true)).toBe("Q1");
    expect(quadrant(false, true)).toBe("Q2");
    expect(quadrant(true, false)).toBe("Q3");
    expect(quadrant(false, false)).toBe("Q4");
  });

  it("RU-10 / Q29 tasks are grouped into the four quadrants; done tasks are left out", () => {
    const g = groupByQuadrant([task({ id: "a", urgent: true, important: true }), task({ id: "b" }), task({ id: "c", doneAt: t0 })]);
    expect(g.Q1.map((t) => t.id)).toEqual(["a"]);
    expect(g.Q4.map((t) => t.id)).toEqual(["b"]);
  });

  it("RU-13 a break is suggested once the time passes the estimate", () => {
    expect(nextBreakSuggestionAt(task(), t0)).toBe(t0 + 30 * M);
    expect(isOverEstimate(task(), t0 + 29 * M)).toBe(false);
    expect(isOverEstimate(task(), t0 + 30 * M)).toBe(true);
  });

  it("RU-13 then again every 30 minutes while the task runs", () => {
    expect(nextBreakSuggestionAt(task(), t0 + 30 * M)).toBe(t0 + 60 * M);
    expect(nextBreakSuggestionAt(task(), t0 + 45 * M)).toBe(t0 + 60 * M);
    expect(nextBreakSuggestionAt(task(), t0 + 60 * M)).toBe(t0 + 90 * M);
  });

  it("RU-13 / Q25a no suggestions before Start is pressed or after the task is done", () => {
    expect(nextBreakSuggestionAt(task({ startedAt: null }), t0)).toBeNull();
    expect(nextBreakSuggestionAt(task({ doneAt: t0 + M }), t0 + 40 * M)).toBeNull();
  });

  it("BR-20 a task needs a name and an estimate above 0", () => {
    expect(validateTask("Report", 30)).toEqual([]);
    expect(validateTask(" ", 0)).toHaveLength(2);
  });
});

describe("F3 quotes", () => {
  const quotes: Quote[] = [{ id: "a", text: "A" }, { id: "b", text: "B" }, { id: "c", text: "C" }];

  it("RU-08 a quote shows at most once per period", () => {
    expect(canShowQuote(null, t0, 90)).toBe(true);
    expect(canShowQuote(t0, t0 + 89 * M, 90)).toBe(false);
    expect(canShowQuote(t0, t0 + 90 * M, 90)).toBe(true);
  });

  it("RU-08 (as changed in Q28a) the period is set by the user: default 90, minimum 20", () => {
    expect(DEFAULT_QUOTE_PERIOD_MIN).toBe(90);
    expect(MIN_QUOTE_PERIOD_MIN).toBe(20);
    expect(isValidQuotePeriod(20)).toBe(true);
    expect(isValidQuotePeriod(19)).toBe(false);
    expect(isValidQuotePeriod(20.5)).toBe(false);
  });

  it("RU-09 every quote is shown once before any quote repeats", () => {
    let state = { bag: [] as string[], lastShownAt: null };
    const firstRound: string[] = [];
    for (let i = 0; i < 3; i++) {
      const r = pickNextQuote(state, quotes, Math.random);
      firstRound.push(r.quote!.id);
      state = { ...r.state, lastShownAt: null };
    }
    expect([...firstRound].sort()).toEqual(["a", "b", "c"]);
    const next = pickNextQuote(state, quotes, Math.random);
    expect(next.quote).not.toBeNull();
    expect(next.state.bag).toHaveLength(2); // a new round has started
  });

  it("RU-09 deleted quotes are skipped and an empty list shows nothing", () => {
    const r = pickNextQuote({ bag: ["x", "b"], lastShownAt: null }, quotes, Math.random);
    expect(r.quote!.id).toBe("b");
    expect(pickNextQuote({ bag: [], lastShownAt: null }, [], Math.random).quote).toBeNull();
  });
});

describe("F11 task quick-win sorting", () => {
  const t = (id: string, over: Partial<Task> = {}): Task => task({ id, title: id, startedAt: null, ...over });

  it("BR-47 estimates in hours and days are converted to minutes (RU-14)", () => {
    expect(estimateInMinutes(t("a", { estimateValue: 2, estimateUnit: "h" }))).toBe(120);
    expect(estimateInMinutes(t("b", { estimateValue: 1, estimateUnit: "d" }))).toBe(480);
    expect(estimateInMinutes(t("c", { estimateValue: 45, estimateUnit: "min" }))).toBe(45);
  });

  it("BR-48 the due date is optional and must be a real date (date only)", () => {
    expect(isValidDueDate(null)).toBe(true);
    expect(isValidDueDate("")).toBe(true);
    expect(isValidDueDate("2026-12-14")).toBe(true);
    expect(isValidDueDate("2026-02-30")).toBe(false);
    expect(isValidDueDate("14/12/2026")).toBe(false);
  });

  it("RU-30 inside a box: shortest estimate first (in minutes)", () => {
    const sorted = sortInBox([t("hour", { estimateValue: 1, estimateUnit: "h" }), t("ten", { estimateValue: 10 }), t("half", { estimateValue: 30 })]);
    expect(sorted.map((x) => x.id)).toEqual(["ten", "half", "hour"]);
  });

  it("RU-30 same estimate: earliest due date first; tasks without a due date after those with one", () => {
    const sorted = sortInBox([
      t("none", { estimateValue: 30 }),
      t("late", { estimateValue: 30, dueDate: "2026-12-20" }),
      t("soon", { estimateValue: 30, dueDate: "2026-12-12" }),
    ]);
    expect(sorted.map((x) => x.id)).toEqual(["soon", "late", "none"]);
  });

  it("RU-30 everything equal: the task added first comes first", () => {
    const sorted = sortInBox([t("first", { estimateValue: 30 }), t("second", { estimateValue: 30 }), t("third", { estimateValue: 30 })]);
    expect(sorted.map((x) => x.id)).toEqual(["first", "second", "third"]);
  });

  it("BR-49 / RU-30 tasks stay in their quadrant box and each box is sorted", () => {
    const g = groupByQuadrant([
      t("q1-long", { urgent: true, important: true, estimateValue: 2, estimateUnit: "h" }),
      t("q2", { important: true, estimateValue: 20 }),
      t("q1-short", { urgent: true, important: true, estimateValue: 5 }),
    ]);
    expect(g.Q1.map((x) => x.id)).toEqual(["q1-short", "q1-long"]);
    expect(g.Q2.map((x) => x.id)).toEqual(["q2"]);
  });

  it("RU-31 / BR-50 an estimate of 15 minutes or less is a Quick win", () => {
    expect(QUICK_WIN_MAX_MIN).toBe(15);
    expect(isQuickWin(t("a", { estimateValue: 15 }))).toBe(true);
    expect(isQuickWin(t("b", { estimateValue: 16 }))).toBe(false);
    expect(isQuickWin(t("c", { estimateValue: 1, estimateUnit: "h" }))).toBe(false);
  });
});

describe("F12 task countdown, pause, done and redo", () => {
  const fresh = (id: string, over: Partial<Task> = {}): Task => task({ id, title: id, startedAt: null, ...over });
  const today = "2026-12-11";

  it("RU-32 / BR-51 the countdown is the estimate minus running time; below 0 means over", () => {
    const started = startTask([fresh("a")], "a", t0)[0]; // 30 min estimate
    expect(countdownMs(started, t0 + 10 * M)).toBe(20 * M);
    expect(countdownMs(started, t0 + 35 * M)).toBe(-5 * M);
  });

  it("RU-33 / BR-52 pausing stops the clock; resume continues from where it stopped", () => {
    let t = startTask([fresh("a")], "a", t0)[0];
    t = pauseTask(t, t0 + 10 * M);
    expect(isPaused(t)).toBe(true);
    expect(elapsedMs(t, t0 + 50 * M)).toBe(10 * M); // paused time is not counted
    t = startTask([t], "a", t0 + 50 * M)[0];
    expect(isRunning(t)).toBe(true);
    expect(elapsedMs(t, t0 + 55 * M)).toBe(15 * M);
  });

  it("RU-33 / RU-13 no break suggestions while paused; after resume they follow running time", () => {
    let t = startTask([fresh("a")], "a", t0)[0];
    t = pauseTask(t, t0 + 10 * M);
    expect(nextBreakSuggestionAt(t, t0 + 20 * M)).toBeNull();
    t = startTask([t], "a", t0 + 60 * M)[0]; // 20 min of the estimate left
    expect(nextBreakSuggestionAt(t, t0 + 60 * M)).toBe(t0 + 80 * M);
    expect(nextBreakSuggestionAt(t, t0 + 80 * M)).toBe(t0 + 110 * M); // then every 30 min of running time
  });

  it("RU-33 only one task runs at a time: starting another pauses the running one", () => {
    let list = startTask([fresh("a"), fresh("b")], "a", t0);
    list = startTask(list, "b", t0 + 5 * M);
    expect(isPaused(list[0])).toBe(true);
    expect(elapsedMs(list[0], t0 + 20 * M)).toBe(5 * M);
    expect(isRunning(list[1])).toBe(true);
  });

  it("RU-34 / BR-53 a finished task stays crossed out in its box until midnight, and counts as done today", () => {
    const doneToday = finishTask(startTask([fresh("a", { dueDate: today })], "a", t0)[0], t0 + 20 * M);
    const doneYesterday = fresh("b", { doneAt: new Date(2026, 11, 10, 15).getTime() });
    const board = taskBoard([doneToday, doneYesterday], today);
    expect(board.boxes.Q4.done.map((x) => x.id)).toEqual(["a"]);
    expect(board.boxes.Q4.open).toEqual([]);
    expect(board.below).toEqual([]);
    expect(tasksDoneOn([doneToday, doneYesterday], today)).toBe(1);
  });

  it("RU-35 / BR-54 Redo starts fresh and today's tasks-done count goes down by 1", () => {
    const done = finishTask(startTask([fresh("a")], "a", t0)[0], t0 + 20 * M);
    expect(tasksDoneOn([done], today)).toBe(1);
    const again = redoTask(done);
    expect(again.doneAt).toBeNull();
    expect(again.startedAt).toBeNull();
    expect(countdownMs(again, t0 + 60 * M)).toBe(30 * M); // full estimate, not started
    expect(tasksDoneOn([again], today)).toBe(0);
    expect(tasksDoneOn([finishTask(startTask([again], "a", t0 + 61 * M)[0], t0 + 70 * M)], today)).toBe(1);
  });

  it("RU-36 / BR-55 boxes hold tasks due today or later; overdue then undated tasks go to the list below", () => {
    const board = taskBoard(
      [
        fresh("undated", { urgent: true, important: true }),
        fresh("due-today", { dueDate: today, urgent: true, important: true }),
        fresh("late-recent", { dueDate: "2026-12-10" }),
        fresh("late-old", { dueDate: "2026-12-01" }),
        fresh("future", { dueDate: "2026-12-20", important: true }),
      ],
      today,
    );
    expect(board.boxes.Q1.open.map((x) => x.id)).toEqual(["due-today"]);
    expect(board.boxes.Q2.open.map((x) => x.id)).toEqual(["future"]);
    expect(board.below.map((x) => x.id)).toEqual(["late-old", "late-recent", "undated"]);
  });

  it("RU-36 inside the list below, each group follows RU-30 (quadrant, then estimate, then order added)", () => {
    const board = taskBoard(
      [fresh("q4-short", { estimateValue: 10 }), fresh("q1-long", { urgent: true, important: true, estimateValue: 60 }), fresh("q1-short", { urgent: true, important: true, estimateValue: 5 })],
      today,
    );
    expect(board.below.map((x) => x.id)).toEqual(["q1-short", "q1-long", "q4-short"]);
  });

  it("RU-32 tasks saved before v0.5 (start time only) still work: running since they started", () => {
    const old = task(); // startedAt t0, no pause data
    expect(isRunning(old)).toBe(true);
    expect(countdownMs(old, t0 + 10 * M)).toBe(20 * M);
  });
});

describe("F13 delete a task", () => {
  const fresh = (id: string, over: Partial<Task> = {}): Task => task({ id, title: id, startedAt: null, ...over });

  it("BR-56 any task can be deleted, done or not; the others stay in their order", () => {
    const done = fresh("done", { doneAt: t0 });
    const list = [fresh("a"), done, fresh("b")];
    expect(deleteTask(list, "done").map((x) => x.id)).toEqual(["a", "b"]);
    expect(deleteTask(list, "a").map((x) => x.id)).toEqual(["done", "b"]);
  });

  it("RU-37 deleting a running task stops its clock and break suggestions (it is gone)", () => {
    const list = startTask([fresh("a"), fresh("b")], "a", t0);
    const after = deleteTask(list, "a");
    expect(after.some(isRunning)).toBe(false);
    expect(after.map((x) => nextBreakSuggestionAt(x, t0 + 40 * M))).toEqual([null]);
  });

  it("RU-37 deleting a task finished today lowers today's tasks-done count by 1", () => {
    const list = [fresh("a", { doneAt: new Date(2026, 11, 11, 11).getTime() }), fresh("b", { doneAt: new Date(2026, 11, 11, 12).getTime() })];
    expect(tasksDoneOn(list, "2026-12-11")).toBe(2);
    expect(tasksDoneOn(deleteTask(list, "a"), "2026-12-11")).toBe(1);
  });

  it("RU-37 deleting an id that isn't there changes nothing (Cancel keeps the task)", () => {
    const list = [fresh("a")];
    expect(deleteTask(list, "missing")).toEqual(list);
  });
});
