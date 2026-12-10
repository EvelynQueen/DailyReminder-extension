import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AI_DAILY_CAP,
  AI_MODEL,
  AI_TIMEOUT_MS,
  MAX_NOTE_WORDS,
  buildNoteContext,
  buildPrompt,
  countWords,
  getNote,
  trimToWords,
  type ModelResult,
  type NoteContextInput,
  type NoteRequest,
} from "../src/lib/aiNote";
import { FALLBACK_NOTES, MILESTONE_NOTES, pickFallback } from "../src/lib/fallbackNotes";

const input = (over: Partial<NoteContextInput> = {}): NoteContextInput => ({
  reminder: { kind: "water" },
  stats: { done: 3, shown: 5 },
  water: { waterMl: 1500, goalMl: 2000 },
  milestone: null,
  now: new Date(2026, 11, 11, 14, 0),
  language: "en",
  ...over,
});

const request = (over: Partial<NoteRequest> = {}): NoteRequest => ({
  ctx: buildNoteContext(input()),
  kind: "water",
  apiKey: "fake-key-for-tests",
  keyStatus: "ok",
  aiCallsToday: 0,
  quiet: false,
  userCheer: "",
  ...over,
});

const ok = (text: string) => vi.fn(async (): Promise<ModelResult> => ({ ok: true, text }));
const SENTENCE = "You took a great water break right on time today."; // 10 words

afterEach(() => vi.useRealTimers());

describe("F4 AI note: context and privacy", () => {
  it("RU-11 water context = type, action, ml progress and time of day", () => {
    expect(buildNoteContext(input())).toEqual({
      reminderType: "water",
      action: "done",
      progress: "1,500 ml of 2,000 ml",
      timeOfDay: "afternoon",
      milestone: null,
      language: "en",
    });
  });

  it("RU-11 / Q16 other reminders send 'done vs shown today'", () => {
    expect(buildNoteContext(input({ reminder: { kind: "stand" } })).progress).toBe("3 of 5 done today");
  });

  it("BR-15 / BR-26 / NFR-02 no name, notes or custom reminder names are sent (Q16a)", () => {
    const privateReminder = { kind: "custom" as const, name: "Take my medicine", note: "secret note", id: "c1" };
    const ctx = buildNoteContext(input({ reminder: privateReminder }));
    const sent = JSON.stringify(buildPrompt(ctx));
    expect(sent).not.toContain("medicine");
    expect(sent).not.toContain("secret");
    expect(ctx.reminderType).toBe("custom break");
    expect(Object.keys(ctx).sort()).toEqual(["action", "language", "milestone", "progress", "reminderType", "timeOfDay"]);
  });

  it("NFR-08 the prompt asks for 30 words or fewer, positive, and no medical advice", () => {
    const { system } = buildPrompt(buildNoteContext(input()));
    expect(system).toContain(`at most ${MAX_NOTE_WORDS} words`);
    expect(system).toContain("Positive tone");
    expect(system).toContain("No medical advice");
  });

  it("Q15 the prompt asks for Vietnamese when that language is chosen", () => {
    expect(buildPrompt(buildNoteContext(input({ language: "vi" }))).system).toContain("Write in Vietnamese");
  });

  it("Q20 the model is Claude Haiku 5.5", () => {
    expect(AI_MODEL).toBe("claude-haiku-5-5");
  });
});

describe("F4 AI note: length rule", () => {
  it("NFR-08 / Q18 a reply over 30 words is cut at the last full sentence that fits", () => {
    const out = trimToWords(`${SENTENCE} ${SENTENCE} ${SENTENCE} ${SENTENCE}`)!;
    expect(countWords(out)).toBe(30);
    expect(out.endsWith("today.")).toBe(true);
  });

  it("NFR-08 / Q18 if not even one sentence fits, the reply is rejected", () => {
    expect(trimToWords(Array(35).fill("word").join(" "))).toBeNull();
  });

  it("NFR-08 short replies are kept as they are", () => {
    expect(trimToWords("  Nice   break!  ")).toBe("Nice break!");
  });
});

describe("F4 AI note: when the AI is used", () => {
  it("BR-13 a good AI reply is shown after Done", async () => {
    const callModel = ok("Lovely sip! Keep it up.");
    const res = await getNote(request(), { callModel, random: () => 0 });
    expect(res).toEqual({ text: "Lovely sip! Keep it up.", source: "ai", usedCall: true, keyRejected: false });
    expect(callModel).toHaveBeenCalledOnce();
  });

  it("BR-33 / BR-14 without a key a built-in note is shown and nothing is sent", async () => {
    const callModel = ok("x");
    const res = await getNote(request({ apiKey: null, keyStatus: "none" }), { callModel, random: () => 0 });
    expect(res.source).toBe("fallback");
    expect(res.text).toBe(FALLBACK_NOTES.en.water[0]);
    expect(callModel).not.toHaveBeenCalled();
  });

  it("RU-12 / NFR-03 no reply within 3 seconds shows the fallback note for that type", async () => {
    vi.useFakeTimers();
    expect(AI_TIMEOUT_MS).toBe(3000);
    const never = vi.fn(() => new Promise<ModelResult>(() => {}));
    const pending = getNote(request({ kind: "eyes", ctx: buildNoteContext(input({ reminder: { kind: "eyes" } })) }), { callModel: never, random: () => 0 });
    await vi.advanceTimersByTimeAsync(3000);
    const res = await pending;
    expect(res.source).toBe("fallback");
    expect(res.text).toBe(FALLBACK_NOTES.en.eyes[0]);
    expect(res.usedCall).toBe(true);
  });

  it("RU-22 a rejected key gives a fallback note and flags the key; later calls stop", async () => {
    const rejected = vi.fn(async (): Promise<ModelResult> => ({ ok: false, reason: "key_rejected" }));
    const first = await getNote(request(), { callModel: rejected, random: () => 0 });
    expect(first.keyRejected).toBe(true);
    expect(first.source).toBe("fallback");
    const callModel = ok("x");
    const second = await getNote(request({ keyStatus: "rejected" }), { callModel, random: () => 0 });
    expect(callModel).not.toHaveBeenCalled();
    expect(second.source).toBe("fallback");
  });

  it("NFR-04 / Q17 no more than 20 AI calls a day, then built-in notes", async () => {
    expect(AI_DAILY_CAP).toBe(20);
    const callModel = ok("Nice!");
    expect((await getNote(request({ aiCallsToday: 19 }), { callModel, random: () => 0 })).source).toBe("ai");
    const capped = await getNote(request({ aiCallsToday: 20 }), { callModel, random: () => 0 });
    expect(capped.source).toBe("fallback");
    expect(callModel).toHaveBeenCalledOnce();
  });

  it("RU-06 no note at all during quiet hours", async () => {
    const callModel = ok("x");
    const res = await getNote(request({ quiet: true }), { callModel, random: () => 0 });
    expect(res).toEqual({ text: null, source: "none", usedCall: false, keyRejected: false });
    expect(callModel).not.toHaveBeenCalled();
  });

  it("BR-10 / Q13 milestone cheer-up: AI first, else the user's message, else a built-in note", async () => {
    const ctx = buildNoteContext(input({ milestone: "half" }));
    expect(buildPrompt(ctx).user).toContain("half of today's water goal");
    const callModel = ok("Halfway there, superstar!");
    expect((await getNote(request({ ctx }), { callModel, random: () => 0 })).source).toBe("ai");
    const own = await getNote(request({ ctx, apiKey: null, userCheer: "Go me!" }), { callModel, random: () => 0 });
    expect(own).toMatchObject({ text: "Go me!", source: "user" });
    const builtIn = await getNote(request({ ctx, apiKey: null }), { callModel, random: () => 0 });
    expect(builtIn.text).toBe(MILESTONE_NOTES.en.half);
  });
});

describe("BR-14 built-in fallback notes", () => {
  it("RU-12 the fallback matches the reminder type and language", () => {
    expect(pickFallback("eyes", "vi", () => 0)).toBe(FALLBACK_NOTES.vi.eyes[0]);
    expect(pickFallback("custom", "en", () => 0.99)).toBe(FALLBACK_NOTES.en.custom[4]);
  });

  it("BR-14 / Q19b there are 5 notes per type in English and Vietnamese, each 30 words or fewer", () => {
    for (const lang of ["en", "vi"] as const) {
      for (const list of Object.values(FALLBACK_NOTES[lang])) {
        expect(list).toHaveLength(5);
        for (const note of list) expect(countWords(note)).toBeLessThanOrEqual(30);
      }
      for (const note of Object.values(MILESTONE_NOTES[lang])) expect(countWords(note)).toBeLessThanOrEqual(30);
    }
  });
});
