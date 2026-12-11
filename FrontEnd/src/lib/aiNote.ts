import { dayPeriod, type DayPeriod } from "./time";
import { formatMl } from "./water";
import { MILESTONE_NOTES, pickFallback, pickGentle, pickTaskNote } from "./fallbackNotes";
import { isValidMood } from "./day";
import type { KeyStatus, Lang, MilestoneId, ReminderKind } from "./types";

// F4 AI-suggested note.
export const AI_MODEL = "claude-haiku-5-5"; // Q20
export const AI_DAILY_CAP = 20; // NFR-04
export const AI_TIMEOUT_MS = 3000; // NFR-03
export const MAX_NOTE_WORDS = 30; // NFR-08

/**
 * NFR-02 / RU-11: the ONLY fields that ever leave the device.
 * No name, notes, tasks, quotes, weight or custom reminder names (BR-15, BR-26, Q16a).
 * BR-44: today's latest mood is added only as a number 1-5, and only when there is a rating today.
 */
export interface NoteContext {
  reminderType: "water" | "stand up" | "look away" | "custom break";
  action: "done";
  progress: string;
  timeOfDay: DayPeriod;
  milestone: MilestoneId | null;
  language: Lang;
  mood?: number;
}

const TYPE_LABEL: Record<ReminderKind, NoteContext["reminderType"]> = {
  water: "water",
  stand: "stand up",
  eyes: "look away",
  custom: "custom break",
};

export interface NoteContextInput {
  /** Only `kind` is read. The whole reminder may be passed in; its name and note are ignored. */
  reminder: { kind: ReminderKind };
  stats: { done: number; shown: number };
  water: { waterMl: number; goalMl: number };
  milestone: MilestoneId | null;
  now: Date;
  language: Lang;
  /** BR-44: today's latest mood rating (1-5), or null/undefined when there is none today. */
  mood?: number | null;
}

// RU-11: context = reminder type, action taken, today's progress, time of day (+ today's latest mood, BR-44).
// Q16: water uses "1,500 of 2,000 ml"; other types use "3 of 5 done today".
export function buildNoteContext(input: NoteContextInput): NoteContext {
  const { reminder, stats, water, milestone, now, language, mood } = input;
  const progress =
    reminder.kind === "water"
      ? `${formatMl(water.waterMl)} of ${formatMl(water.goalMl)}`
      : `${stats.done} of ${stats.shown} done today`;
  const base: NoteContext = { reminderType: TYPE_LABEL[reminder.kind], action: "done", progress, timeOfDay: dayPeriod(now), milestone, language };
  return isValidMood(mood ?? 0) ? { ...base, mood: mood as number } : base;
}

const MILESTONE_TEXT: Record<MilestoneId, string> = {
  quarter: "reached a quarter of today's water goal",
  third: "reached one third of today's water goal",
  half: "reached half of today's water goal",
  goal: "reached today's full water goal",
};

// NFR-08: short, positive, no medical advice. Q15: English or Vietnamese.
export function buildPrompt(ctx: NoteContext): { system: string; user: string } {
  const language = ctx.language === "vi" ? "Vietnamese" : "English";
  const system = [
    "You write one short, warm, encouraging note for a person who just finished a health break during their workday.",
    `Rules: at most ${MAX_NOTE_WORDS} words. Positive tone. No medical advice, no diagnosis, no health claims or numbers about health.`,
    "Do not ask questions. Do not use hashtags or emojis.",
    "If a mood rating is given and it is low (1 or 2), be extra gentle and kind; never comment on health or feelings as a doctor would.",
    `Write in ${language}. Reply with the note only.`,
  ].join("\n");
  const lines = [
    `Reminder type: ${ctx.reminderType}`,
    `Action: ${ctx.action}`,
    `Today's progress: ${ctx.progress}`,
    `Time of day: ${ctx.timeOfDay}`,
  ];
  if (ctx.mood !== undefined) lines.push(`Latest mood today (1 = very low, 5 = great): ${ctx.mood}`);
  if (ctx.milestone) lines.push(`Milestone: the person just ${MILESTONE_TEXT[ctx.milestone]}. Cheer them on.`);
  return { system, user: lines.join("\n") };
}

/**
 * F16 / RU-41: the ONLY fields sent for a task cheer-up note.
 * Never the task name or any task text (BR-15); no mood (RU-41 does not list it).
 */
export interface TaskNoteContext {
  event: "task finished";
  result: "on time" | "over estimate";
  tasksDoneToday: number;
  timeOfDay: DayPeriod;
  language: Lang;
}

export function buildTaskNoteContext(input: { onTime: boolean; tasksDoneToday: number; now: Date; language: Lang }): TaskNoteContext {
  return {
    event: "task finished",
    result: input.onTime ? "on time" : "over estimate",
    tasksDoneToday: input.tasksDoneToday,
    timeOfDay: dayPeriod(input.now),
    language: input.language,
  };
}

// RU-41 + NFR-08: short, positive, no medical advice.
export function buildTaskPrompt(ctx: TaskNoteContext): { system: string; user: string } {
  const language = ctx.language === "vi" ? "Vietnamese" : "English";
  const system = [
    "You write one short, warm, encouraging note for a person who just finished a work task during their workday.",
    `Rules: at most ${MAX_NOTE_WORDS} words. Positive tone. No medical advice, no diagnosis, no health claims.`,
    "If the task went over its estimate, never blame; praise finishing it. You may suggest a short break.",
    "Do not ask questions. Do not use hashtags or emojis.",
    `Write in ${language}. Reply with the note only.`,
  ].join("\n");
  const user = [`Event: ${ctx.event}`, `Result: ${ctx.result}`, `Tasks done today: ${ctx.tasksDoneToday}`, `Time of day: ${ctx.timeOfDay}`].join("\n");
  return { system, user };
}

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

// NFR-08 / Q18: keep the reply if it has 30 words or fewer; otherwise cut at the last full sentence
// that fits. If not even one sentence fits, return null (a fallback note is shown instead).
export function trimToWords(text: string, max = MAX_NOTE_WORDS): string | null {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return null;
  if (countWords(clean) <= max) return clean;
  const sentences = clean.match(/[^.!?]+[.!?]+["')\]]*/g) ?? [];
  let kept = "";
  for (const s of sentences) {
    const candidate = `${kept} ${s.trim()}`.trim();
    if (countWords(candidate) > max) break;
    kept = candidate;
  }
  return kept || null;
}

export type ModelResult =
  | { ok: true; text: string }
  | { ok: false; reason: "key_rejected" | "timeout" | "refused" | "error" };

export interface NoteDeps {
  callModel: (prompt: { system: string; user: string }, apiKey: string) => Promise<ModelResult>;
  random: () => number;
  timeoutMs?: number;
}

/** NFR-04 / RU-22 / RU-06: what decides whether an AI call is made. */
export interface AiGate {
  apiKey: string | null;
  keyStatus: KeyStatus;
  aiCallsToday: number;
  quiet: boolean;
}

/** True when an AI call will be made (so one of today's 20 calls is used, NFR-04). */
export function willCallAi(g: AiGate): boolean {
  return !g.quiet && !!g.apiKey && g.keyStatus !== "rejected" && g.aiCallsToday < AI_DAILY_CAP;
}

export interface NoteRequest {
  ctx: NoteContext;
  kind: ReminderKind;
  apiKey: string | null;
  keyStatus: KeyStatus;
  aiCallsToday: number;
  quiet: boolean;
  /** BR-10 / Q13: the user's own cheer-up message, used for milestones when the AI isn't used. */
  userCheer: string;
}

export interface NoteResult {
  text: string | null;
  source: "ai" | "fallback" | "user" | "none";
  /** True when an AI call was made (counts toward the 20/day cap, NFR-04). */
  usedCall: boolean;
  /** RU-22: the provider rejected the key; stop AI calls and ask the user to check Settings. */
  keyRejected: boolean;
}

/** NFR-03: resolves to "timeout" if the promise takes longer than `ms`. */
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | "timeout"> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve("timeout"), ms);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      () => { clearTimeout(timer); resolve("timeout"); },
    );
  });
}

function offlineNote(req: NoteRequest, random: () => number): Pick<NoteResult, "text" | "source"> {
  if (req.ctx.milestone) {
    const own = req.userCheer.trim();
    if (own) return { text: own, source: "user" };
    return { text: MILESTONE_NOTES[req.ctx.language][req.ctx.milestone], source: "fallback" };
  }
  // BR-44: gentler built-in notes when today's latest mood is 1 or 2.
  if (req.ctx.mood === 1 || req.ctx.mood === 2) return { text: pickGentle(req.ctx.language, random), source: "fallback" };
  return { text: pickFallback(req.kind, req.ctx.language, random), source: "fallback" };
}

// RU-12 / RU-22 / NFR-03 / NFR-04 / NFR-08 / RU-06: AI note first, otherwise the offline note.
async function aiOrOffline(
  gate: AiGate,
  prompt: { system: string; user: string },
  offline: () => Pick<NoteResult, "text" | "source">,
  deps: NoteDeps,
): Promise<NoteResult> {
  if (gate.quiet) return { text: null, source: "none", usedCall: false, keyRejected: false }; // RU-06
  if (!willCallAi(gate)) return { ...offline(), usedCall: false, keyRejected: false };

  const result = await withTimeout(deps.callModel(prompt, gate.apiKey as string), deps.timeoutMs ?? AI_TIMEOUT_MS);
  if (result !== "timeout" && result.ok) {
    const trimmed = trimToWords(result.text);
    if (trimmed) return { text: trimmed, source: "ai", usedCall: true, keyRejected: false };
  }
  const keyRejected = result !== "timeout" && !result.ok && result.reason === "key_rejected";
  return { ...offline(), usedCall: true, keyRejected };
}

// BR-13 / BR-14 / BR-33: get the note shown after Done.
export function getNote(req: NoteRequest, deps: NoteDeps): Promise<NoteResult> {
  return aiOrOffline(req, buildPrompt(req.ctx), () => offlineNote(req, deps.random), deps);
}

export interface TaskNoteRequest extends AiGate {
  ctx: TaskNoteContext;
}

// F16 / BR-61 / RU-41: the cheer-up note after Mark done. Built-in task notes when the AI isn't used.
export function getTaskNote(req: TaskNoteRequest, deps: NoteDeps): Promise<NoteResult> {
  return aiOrOffline(req, buildTaskPrompt(req.ctx), () => ({ text: pickTaskNote(req.ctx.language, deps.random), source: "fallback" }), deps);
}

/** RU-22: shown with fallback notes while the key is rejected. UI text stays English (Q15a). */
export const KEY_PROBLEM_MESSAGE = "Your API key was rejected. Please check it in Settings.";
