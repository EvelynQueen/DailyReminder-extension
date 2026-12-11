import { describe, expect, it } from "vitest";
import { AI_DAILY_CAP, buildTaskNoteContext, buildTaskPrompt, countWords, getTaskNote, type ModelResult, type TaskNoteRequest } from "../src/lib/aiNote";
import { TASK_NOTES } from "../src/lib/fallbackNotes";
import { finishTask, finishedOnTime, startTask } from "../src/lib/tasks";
import type { Task } from "../src/lib/types";

const M = 60_000;
const t0 = new Date(2026, 11, 11, 9, 0).getTime();
const task: Task = { id: "a", title: "Secret salary review for Anna", estimateValue: 30, estimateUnit: "min", urgent: true, important: true, startedAt: null, doneAt: null };

const ctx = buildTaskNoteContext({ onTime: true, tasksDoneToday: 3, now: new Date(t0), language: "en" });
const req = (over: Partial<TaskNoteRequest> = {}): TaskNoteRequest => ({ ctx, apiKey: "test-key", keyStatus: "ok", aiCallsToday: 0, quiet: false, ...over });
const deps = (result: ModelResult | Promise<ModelResult>, seen: { prompt?: { system: string; user: string } } = {}) => ({
  callModel: async (prompt: { system: string; user: string }) => {
    seen.prompt = prompt;
    return result;
  },
  random: () => 0,
  timeoutMs: 50,
});

describe("F16 task cheer-up note", () => {
  it("RU-41 the AI gets only: task finished, on time / over estimate, tasks done today, time of day (never the task name)", () => {
    expect(Object.keys(ctx).sort()).toEqual(["event", "language", "result", "tasksDoneToday", "timeOfDay"]);
    expect(ctx).toEqual({ event: "task finished", result: "on time", tasksDoneToday: 3, timeOfDay: "morning", language: "en" });
    const prompt = buildTaskPrompt(ctx);
    expect(`${prompt.system}\n${prompt.user}`).not.toContain(task.title);
    expect(prompt.user).toContain("Result: on time");
  });

  it("RU-41 on time = running time did not pass the estimate; otherwise over estimate", () => {
    const [running] = startTask([task], "a", t0);
    expect(finishedOnTime(finishTask(running, t0 + 30 * M))).toBe(true);
    expect(finishedOnTime(finishTask(running, t0 + 31 * M))).toBe(false);
    expect(finishedOnTime(finishTask(task, t0))).toBe(true); // never started
    expect(buildTaskNoteContext({ onTime: false, tasksDoneToday: 1, now: new Date(t0), language: "vi" }).result).toBe("over estimate");
  });

  it("RU-41 AI note first, and it counts as one of the daily calls", async () => {
    const seen: { prompt?: { system: string; user: string } } = {};
    const note = await getTaskNote(req(), deps({ ok: true, text: "Great work finishing that." }, seen));
    expect(note).toMatchObject({ text: "Great work finishing that.", source: "ai", usedCall: true });
    expect(seen.prompt?.user).toContain("Tasks done today: 3");
  });

  it("RU-41 a built-in task note when there is no key, the key is rejected, or the 20 calls are used", async () => {
    for (const r of [req({ apiKey: null }), req({ keyStatus: "rejected" }), req({ aiCallsToday: AI_DAILY_CAP })]) {
      const note = await getTaskNote(r, deps({ ok: true, text: "never used" }));
      expect(note).toMatchObject({ text: TASK_NOTES.en[0], source: "fallback", usedCall: false });
    }
  });

  it("RU-41 / NFR-03 a built-in note when the AI is slow or fails; a rejected key is reported (RU-22)", async () => {
    const slow = await getTaskNote(req(), deps(new Promise<ModelResult>(() => undefined)));
    expect(slow).toMatchObject({ source: "fallback", usedCall: true, keyRejected: false });
    const bad = await getTaskNote(req(), deps({ ok: false, reason: "key_rejected" }));
    expect(bad).toMatchObject({ source: "fallback", keyRejected: true });
  });

  it("RU-41 built-in notes follow the note language (BR-35)", async () => {
    const vi = buildTaskNoteContext({ onTime: true, tasksDoneToday: 1, now: new Date(t0), language: "vi" });
    const note = await getTaskNote(req({ ctx: vi, apiKey: null }), deps({ ok: true, text: "x" }));
    expect(note.text).toBe(TASK_NOTES.vi[0]);
  });

  it("RU-41 / RU-06 no note during quiet hours", async () => {
    expect(await getTaskNote(req({ quiet: true }), deps({ ok: true, text: "x" }))).toMatchObject({ text: null, source: "none", usedCall: false });
  });

  it("RU-41 the built-in list has 5 English and 5 Vietnamese notes, each 30 words or fewer (NFR-08)", () => {
    expect(TASK_NOTES.en).toHaveLength(5);
    expect(TASK_NOTES.vi).toHaveLength(5);
    for (const n of [...TASK_NOTES.en, ...TASK_NOTES.vi]) expect(countWords(n)).toBeLessThanOrEqual(30);
  });
});
