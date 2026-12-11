import { describe, expect, it } from "vitest";
import { QUICK_WIN_MAX_MIN, estimateInMinutes, estimateMinutes, groupByQuadrant, isOverEstimate, isQuickWin, isValidDueDate, nextBreakSuggestionAt, quadrant, sortInBox, validateTask } from "../src/lib/tasks";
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
