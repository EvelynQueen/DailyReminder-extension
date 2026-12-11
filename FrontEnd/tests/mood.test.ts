import { describe, expect, it } from "vitest";
import {
  DEFAULT_MOOD_TIMES,
  MOOD_EMOJI,
  MOOD_NOTE,
  applyRating,
  checkpointDeadline,
  checkpointState,
  closeDayCheckins,
  decideCheckpoint,
  emptyCheckins,
  isLowMood,
  latestMood,
  moodAverage,
  moodTrend,
  nearestEmoji,
  validateMoodTimes,
} from "../src/lib/mood";
import { buildNoteContext, buildPrompt, getNote, type ModelResult, type NoteRequest } from "../src/lib/aiNote";
import { FALLBACK_NOTES, GENTLE_NOTES } from "../src/lib/fallbackNotes";
import { newDay } from "../src/lib/day";
import { defaultSettings, moodTimesOf } from "../src/lib/settings";
import type { MoodEntry } from "../src/lib/types";

const times = [...DEFAULT_MOOD_TIMES];
const at = (h: number, m = 0) => new Date(2026, 11, 11, h, m).getTime();
const rated = (rating: number, ratedAt = at(9, 5)): MoodEntry => ({ rating, ratedAt, skipped: false });
const open: MoodEntry = { rating: null, ratedAt: null, skipped: false };

describe("F10 mood check-ins: setup (BR-41)", () => {
  it("BR-41 the emoji scale is 1 😫, 2 😕, 3 😐, 4 😊, 5 🤩", () => {
    expect(MOOD_EMOJI).toEqual(["😫", "😕", "😐", "😊", "🤩"]);
  });

  it("BR-41 default checkpoints are 09:00, 14:00 and 20:00, also for settings saved before v0.4", () => {
    expect(defaultSettings("en").moodTimes).toEqual(["09:00", "14:00", "20:00"]);
    const { moodTimes: _old, ...oldSettings } = defaultSettings("en");
    expect(moodTimesOf(oldSettings)).toEqual(["09:00", "14:00", "20:00"]);
  });

  it("BR-41 the 3 times must be in order and all different", () => {
    expect(validateMoodTimes(["09:00", "14:00", "20:00"])).toEqual([]);
    expect(validateMoodTimes(["14:00", "09:00", "20:00"]).length).toBeGreaterThan(0);
    expect(validateMoodTimes(["09:00", "09:00", "20:00"]).length).toBeGreaterThan(0);
    expect(validateMoodTimes(["9am", "14:00", "20:00"]).length).toBeGreaterThan(0);
  });

  it("BR-45 the not-medical-advice note uses the approved wording", () => {
    expect(MOOD_NOTE).toBe(
      "Mood check-ins are for your own reflection, not medical advice. If you often feel low, talk to someone you trust or a health professional.",
    );
  });

  it("BR-46 a new day starts with 3 empty check-ins, kept with the day record in local storage", () => {
    expect(newDay("2026-12-11", 2000).moodCheckins).toEqual(emptyCheckins());
  });
});

describe("F10 rating and skipped (BR-42, RU-26)", () => {
  it("RU-26 a checkpoint opens at its time and can be rated until the next checkpoint", () => {
    expect(checkpointState(open, 0, times, at(8, 59))).toBe("upcoming");
    expect(checkpointState(open, 0, times, at(9, 0))).toBe("open");
    expect(checkpointState(open, 0, times, at(13, 59))).toBe("open");
    expect(checkpointState(open, 0, times, at(14, 0))).toBe("skipped");
  });

  it("RU-26 the last checkpoint can be rated until midnight", () => {
    expect(checkpointDeadline(2, times, at(20, 30))).toBe(new Date(2026, 11, 12, 0, 0).getTime());
    expect(checkpointState(open, 2, times, at(23, 59))).toBe("open");
  });

  it("RU-26 / RU-44 a rating must be a whole number 1-5, and a checkpoint can't be rated before its time", () => {
    const e = emptyCheckins();
    expect(applyRating(e, 0, 4, at(10), times)?.[0]).toEqual({ rating: 4, ratedAt: at(10), skipped: false });
    expect(applyRating(e, 0, 0, at(10), times)).toBeNull();
    expect(applyRating(e, 0, 6, at(10), times)).toBeNull();
    expect(applyRating(e, 0, 3.5, at(10), times)).toBeNull();
    expect(applyRating(e, 1, 4, at(10), times)).toBeNull(); // 14:00 not reached yet
  });

  it("RU-44 a missed checkpoint (past its deadline, shown as skipped) can still be rated until midnight", () => {
    const e = emptyCheckins();
    expect(checkpointState(e[0], 0, times, at(15))).toBe("skipped");
    expect(applyRating(e, 0, 4, at(15), times)?.[0]).toEqual({ rating: 4, ratedAt: at(15), skipped: false });
    expect(applyRating(e, 0, 3, at(23), times)?.[0].rating).toBe(3);
  });

  it("RU-44 after midnight the closed day's unrated checkpoints can no longer be rated", () => {
    const closed = closeDayCheckins(emptyCheckins());
    expect(applyRating(closed, 0, 4, at(10), times)).toBeNull();
  });

  it("RU-26 an unrated checkpoint is stored as skipped (never 0) when the day ends", () => {
    const closed = closeDayCheckins([rated(4), open, open]);
    expect(closed.map((e) => [e.rating, e.skipped])).toEqual([[4, false], [null, true], [null, true]]);
    expect(closed.some((e) => e.rating === 0)).toBe(false);
  });

  it("RU-44 a rating given today can be changed; the new one replaces the old one", () => {
    const once = applyRating(emptyCheckins(), 0, 2, at(10), times)!;
    const changed = applyRating(once, 0, 4, at(21), times)!;
    expect(changed[0]).toEqual({ rating: 4, ratedAt: at(21), skipped: false });
    expect(moodAverage(changed)).toBe(4); // RU-28 uses the new rating
    expect(latestMood(changed)).toBe(4); // BR-44: the most recently given rating
  });
});

describe("F10 notification timing (RU-27)", () => {
  it("RU-27 outside quiet hours the check-in shows", () => {
    expect(decideCheckpoint(at(14), null, false)).toEqual({ kind: "show" });
  });

  it("RU-27 inside quiet hours it shows when they end, if that is before its deadline", () => {
    expect(decideCheckpoint(at(14), at(10), false)).toEqual({ kind: "later", at: at(10) });
  });

  it("RU-27 if quiet hours end after the deadline, no notification (it becomes skipped)", () => {
    expect(decideCheckpoint(at(14), at(15), false)).toEqual({ kind: "none" });
  });

  it("RU-27 / RU-20 no notification while the tour is open", () => {
    expect(decideCheckpoint(at(14), null, true)).toEqual({ kind: "none" });
  });
});

describe("F10 average and trend (BR-43, RU-28, RU-29)", () => {
  it("RU-28 the average uses rated checkpoints only, with one decimal", () => {
    expect(moodAverage([rated(4), rated(3), { rating: null, ratedAt: null, skipped: true }])).toBe(3.5);
    expect(moodAverage([rated(4), rated(4), rated(3)])).toBe(3.7);
    expect(moodAverage([open, { rating: null, ratedAt: null, skipped: true }, open])).toBeNull();
  });

  it("RU-28 the emoji is the nearest whole number; .5 rounds up", () => {
    expect(nearestEmoji(3.7)).toBe("😊");
    expect(nearestEmoji(3.5)).toBe("😊");
    expect(nearestEmoji(3.4)).toBe("😐");
    expect(nearestEmoji(1)).toBe("😫");
  });

  it("RU-29 trend compares one-decimal averages; any difference counts", () => {
    expect(moodTrend(3.7, 3.6)).toBe("up");
    expect(moodTrend(3.0, 4.0)).toBe("down");
    expect(moodTrend(3.7, 3.7)).toBe("same");
  });

  it("RU-29 no trend if either day has no ratings", () => {
    expect(moodTrend(null, 3)).toBeNull();
    expect(moodTrend(3, null)).toBeNull();
  });
});

describe("F10 mood in the AI note (BR-44)", () => {
  const ctxInput = { reminder: { kind: "stand" as const }, stats: { done: 1, shown: 2 }, water: { waterMl: 0, goalMl: 2000 }, milestone: null, now: new Date(at(15)), language: "en" as const };
  const request = (mood: number | null, apiKey: string | null): NoteRequest => ({
    ctx: buildNoteContext({ ...ctxInput, mood }),
    kind: "stand",
    apiKey,
    keyStatus: apiKey ? "ok" : "none",
    aiCallsToday: 0,
    quiet: false,
    userCheer: "",
  });

  it("BR-44 today's latest rating is the one rated most recently", () => {
    expect(latestMood([rated(4, at(9, 5)), rated(2, at(14, 10)), open])).toBe(2);
    expect(latestMood(emptyCheckins())).toBeNull();
  });

  it("BR-44 / NFR-02 the AI gets the mood only as a number 1-5, and nothing when there is no rating today", () => {
    const withMood = buildNoteContext({ ...ctxInput, mood: 4 });
    expect(withMood.mood).toBe(4);
    expect(buildPrompt(withMood).user).toContain("Latest mood today (1 = very low, 5 = great): 4");
    const without = buildNoteContext({ ...ctxInput, mood: null });
    expect("mood" in without).toBe(false);
    expect(buildPrompt(without).user).not.toContain("mood");
  });

  it("BR-44 without the AI, mood 1 or 2 uses the gentler built-in notes; otherwise the usual ones", async () => {
    const never = async (): Promise<ModelResult> => ({ ok: false, reason: "error" });
    expect(isLowMood(2)).toBe(true);
    expect(isLowMood(3)).toBe(false);
    const low = await getNote(request(2, null), { callModel: never, random: () => 0 });
    expect(low.text).toBe(GENTLE_NOTES.en[0]);
    const fine = await getNote(request(4, null), { callModel: never, random: () => 0 });
    expect(fine.text).toBe(FALLBACK_NOTES.en.stand[0]);
  });

  it("BR-44 the gentler notes exist in English and Vietnamese, 5 each, 30 words or fewer", () => {
    for (const lang of ["en", "vi"] as const) {
      expect(GENTLE_NOTES[lang]).toHaveLength(5);
      for (const n of GENTLE_NOTES[lang]) expect(n.trim().split(/\s+/).length).toBeLessThanOrEqual(30);
    }
  });
});
