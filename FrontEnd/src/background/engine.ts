import { callModel, testKey } from "./aiClient";
import { AI_DAILY_CAP, buildNoteContext, getNote, type NoteRequest } from "../lib/aiNote";
import { readApiKey, type KeyTestResult } from "../lib/apiKey";
import { rollDay, tasksDoneOn, isValidMood } from "../lib/day";
import { isQuiet, quietEndsAt } from "../lib/quietHours";
import { canShowQuote, pickNextQuote } from "../lib/quotes";
import {
  answerWithManualDrink,
  applyManualDrink,
  applyMissed,
  applySkip,
  applySnooze,
  applySnoozeReturn,
  applyStartBreak,
  recordShown,
} from "../lib/reminderActions";
import { DEFAULT_SNOOZE_MIN, RESPONSE_WINDOW_MIN, defaultReminders, formatDuration } from "../lib/reminders";
import { decideDue, decideSnoozeReturn, restartWaterCycles } from "../lib/scheduler";
import { defaultSettings, languageFromChrome } from "../lib/settings";
import { getItem, setItem } from "../lib/storage";
import { isOverEstimate, isRunning, nextBreakSuggestionAt } from "../lib/tasks";
import { MINUTE_MS, newId, nextMidnight } from "../lib/time";
import { isValidDrinkAmount } from "../lib/water";
import type { LogWaterReply, NoteReply } from "../lib/messages";
import type { DayRecord, MilestoneId, Occurrence, ReminderKind, ScheduleEntry, Settings } from "../lib/types";

const MISSED_MS = RESPONSE_WINDOW_MIN * MINUTE_MS; // RU-03 (Q9: 5 minutes)
const OLD_OCCURRENCE_MS = 12 * 60 * MINUTE_MS;
const icon = () => chrome.runtime.getURL("icons/icon-128.png");

// ---------- one-at-a-time queue so storage updates never overlap ----------
let chain: Promise<unknown> = Promise.resolve();
export function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.catch(() => undefined);
  return run;
}

// ---------- RU-20: is the guided tour on screen? (the popup holds a port open while it is) ----------
let tourPorts = 0;
export function changeTourPorts(delta: number): void {
  tourPorts = Math.max(0, tourPorts + delta);
}
const tourOpen = () => tourPorts > 0;

// ---------- readers with safe defaults ----------
const chromeLanguage = () => languageFromChrome(chrome.i18n.getUILanguage());
async function loadSettings(): Promise<Settings> {
  return (await getItem("settings")) ?? defaultSettings(chromeLanguage());
}
const loadReminders = async () => (await getItem("reminders")) ?? [];
const loadOccurrences = async () => (await getItem("occurrences")) ?? {};
const loadTasks = async () => (await getItem("tasks")) ?? [];

async function setAlarm(name: string, when: number): Promise<void> {
  await chrome.alarms.create(name, { when: Math.max(when, Date.now() + 1000) });
}

// RU-15: roll over to a new day at 00:00 local time; keep the past day's summary.
async function ensureToday(now = Date.now()): Promise<DayRecord> {
  const [today, history, settings, tasks] = await Promise.all([getItem("today"), getItem("history"), loadSettings(), loadTasks()]);
  const r = rollDay(today ?? null, history ?? [], new Date(now), settings.water.goalMl, (d) => tasksDoneOn(tasks, d));
  if (r.rolled) {
    await setItem("today", r.today);
    await setItem("history", r.history);
  }
  return r.today;
}

// BR-01 / Q5 / Q15b: first-install defaults. Never overwrites what the user already has.
export async function initDefaults(): Promise<void> {
  if (!(await getItem("reminders"))) await setItem("reminders", defaultReminders());
  if (!(await getItem("settings"))) await setItem("settings", defaultSettings(chromeLanguage()));
  if (!(await getItem("keyStatus"))) await setItem("keyStatus", (await readApiKey()) ? "unknown" : "none");
  if (!(await getItem("profile"))) await setItem("profile", { name: null });
  await ensureToday();
}

// NFR-05: rebuild every timer from saved data (after install, browser restart, or any settings change).
// `restartPastDue`: after a browser restart, overdue cycles start fresh instead of all firing at once.
export async function syncAll(restartPastDue: boolean): Promise<void> {
  const now = Date.now();
  const [reminders, oldSchedule, tasks, quotes, quoteState, settings, occurrences] = await Promise.all([
    loadReminders(),
    getItem("schedule"),
    loadTasks(),
    getItem("quotes"),
    getItem("quoteState"),
    loadSettings(),
    loadOccurrences(),
  ]);
  const keep = new Set<string>();

  // F1: one timer per enabled reminder. A new or re-enabled reminder, or a changed cycle, starts a fresh cycle.
  const schedule: Record<string, ScheduleEntry> = {};
  for (const r of reminders) {
    if (!r.enabled) continue;
    const prev = oldSchedule?.[r.id];
    let next = prev && prev.cycleMin === r.cycleMin ? prev.nextDueAt : now + r.cycleMin * MINUTE_MS;
    if (restartPastDue && next <= now) next = now + r.cycleMin * MINUTE_MS;
    schedule[r.id] = { nextDueAt: next, cycleMin: r.cycleMin };
    keep.add(`due:${r.id}`);
    await setAlarm(`due:${r.id}`, next);
  }
  await setItem("schedule", schedule);

  // RU-02 / RU-03: snooze and Missed timers for reminders still waiting for an answer.
  const occs = { ...occurrences };
  for (const occ of Object.values(occs)) {
    if (occ.status === "pending") {
      keep.add(`missed:${occ.id}`);
      await setAlarm(`missed:${occ.id}`, occ.askedAt + MISSED_MS);
    } else if (occ.status === "snoozed" && occ.returnAt !== null) {
      keep.add(`snooze:${occ.id}`);
      await setAlarm(`snooze:${occ.id}`, occ.returnAt);
    } else if (now - occ.shownAt > OLD_OCCURRENCE_MS) {
      delete occs[occ.id];
    }
  }
  await setItem("occurrences", occs);

  // RU-13: break suggestions for running tasks.
  for (const t of tasks) {
    const next = nextBreakSuggestionAt(t, now);
    if (next !== null) {
      keep.add(`task:${t.id}`);
      await setAlarm(`task:${t.id}`, next);
    }
  }

  // RU-08: next quote time.
  if (quotes && quotes.length > 0) {
    const period = settings.quotePeriodMin * MINUTE_MS;
    const last = quoteState?.lastShownAt ?? null;
    keep.add("quote");
    await setAlarm("quote", last === null ? now + period : last + period);
  }

  // RU-15: midnight reset.
  keep.add("midnight");
  await setAlarm("midnight", nextMidnight(now));

  for (const a of await chrome.alarms.getAll()) if (!keep.has(a.name)) await chrome.alarms.clear(a.name);
}

/** Keeps today's goal in step with the water settings (BR-08). */
export async function syncTodayGoal(): Promise<void> {
  const [today, settings] = await Promise.all([ensureToday(), loadSettings()]);
  if (today.goalMl !== settings.water.goalMl) await setItem("today", { ...today, goalMl: settings.water.goalMl });
}

// ---------- notifications ----------
const occNotifId = (id: string) => `occ:${id}`;

async function showReminder(occ: Occurrence): Promise<void> {
  // BR-04 / Q7: Chrome allows 2 buttons: "Start break" and "Snooze". Closing it (X) = Skip.
  await chrome.notifications.create(occNotifId(occ.id), {
    type: "basic",
    iconUrl: icon(),
    title: occ.name,
    message: `Break: ${formatDuration(occ.durationSec)}${occ.note ? ` · ${occ.note}` : ""}`,
    buttons: [{ title: "Start break" }, { title: "Snooze" }],
    requireInteraction: true,
    priority: 2,
  });
}

async function closeOccurrence(id: string): Promise<void> {
  await chrome.alarms.clear(`missed:${id}`);
  await chrome.alarms.clear(`snooze:${id}`);
  await chrome.notifications.clear(occNotifId(id));
}

// ---------- alarm handlers ----------
export async function handleAlarm(name: string): Promise<void> {
  const [kind, id] = [name.slice(0, name.indexOf(":")), name.slice(name.indexOf(":") + 1)];
  if (name === "midnight") return handleMidnight();
  if (name === "quote") return handleQuote();
  if (kind === "due") return handleDue(id);
  if (kind === "snooze") return handleSnoozeReturn(id);
  if (kind === "missed") return handleMissed(id);
  if (kind === "task") return handleTask(id);
}

// F1 + RU-05 + RU-06 + RU-20: a reminder's cycle came due.
async function handleDue(reminderId: string): Promise<void> {
  const now = Date.now();
  const reminder = (await loadReminders()).find((r) => r.id === reminderId);
  if (!reminder || !reminder.enabled) return;
  const [settings, occs, slots, schedule] = await Promise.all([loadSettings(), loadOccurrences(), getItem("slots"), getItem("schedule")]);
  const hasOpen = Object.values(occs).some((o) => o.reminderId === reminderId && (o.status === "pending" || o.status === "snoozed"));
  const d = decideDue({ reminder, now, quietWindows: settings.quietWindows, slots: slots ?? [], tourOpen: tourOpen(), hasOpenOccurrence: hasOpen });

  const nextDueAt = d.kind === "wait" ? d.retryAt : d.nextDueAt;
  await setItem("schedule", { ...(schedule ?? {}), [reminderId]: { nextDueAt, cycleMin: reminder.cycleMin } });
  await setAlarm(`due:${reminderId}`, nextDueAt);
  if (d.kind !== "show") return;

  await setItem("slots", d.slots);
  const today = await ensureToday(now);
  await setItem("today", recordShown(today, reminderId));
  const occ: Occurrence = {
    id: newId(),
    reminderId,
    kind: reminder.kind,
    name: reminder.name,
    durationSec: reminder.durationSec,
    note: reminder.note,
    shownAt: now,
    askedAt: now,
    returnAt: null,
    snoozeCount: 0,
    status: "pending",
    milestone: null,
  };
  await setItem("occurrences", { ...occs, [occ.id]: occ });
  await showReminder(occ);
  await setAlarm(`missed:${occ.id}`, now + MISSED_MS);
}

// RU-02: a snoozed reminder comes back (or is dropped during quiet hours / the tour).
async function handleSnoozeReturn(occId: string): Promise<void> {
  const occs = await loadOccurrences();
  const occ = occs[occId];
  if (!occ) return;
  const now = Date.now();
  const settings = await loadSettings();
  if (decideSnoozeReturn(now, settings.quietWindows, tourOpen()) === "drop") {
    delete occs[occId];
    await setItem("occurrences", occs);
    return;
  }
  const back = applySnoozeReturn(occ);
  if (!back) return;
  const asked = { ...back, askedAt: now, returnAt: null };
  await setItem("occurrences", { ...occs, [occId]: asked });
  await showReminder(asked);
  await setAlarm(`missed:${occId}`, now + MISSED_MS);
}

// RU-03: no answer in time = Missed. Water is not added.
async function handleMissed(occId: string): Promise<void> {
  const occs = await loadOccurrences();
  const occ = occs[occId];
  if (!occ) return;
  const res = applyMissed(await ensureToday(), occ);
  if (!res) return;
  await setItem("today", res.day);
  delete occs[occId];
  await setItem("occurrences", occs);
  await closeOccurrence(occId);
}

// RU-13: suggest a stand-up or look-away break when a task runs past its estimate, then every 30 minutes.
async function handleTask(taskId: string): Promise<void> {
  const task = (await loadTasks()).find((t) => t.id === taskId);
  if (!task || !isRunning(task)) return;
  const now = Date.now();
  const settings = await loadSettings();
  if (isOverEstimate(task, now) && !isQuiet(new Date(now), settings.quietWindows) && !tourOpen()) {
    await chrome.notifications.create(`task:${taskId}:${now}`, {
      type: "basic",
      iconUrl: icon(),
      title: "Time for a break",
      message: `"${task.title}" has run past its estimate. Try a stand-up or look-away break.`,
      priority: 1,
    });
  }
  const next = nextBreakSuggestionAt(task, now);
  if (next !== null) await setAlarm(`task:${taskId}`, next);
}

// RU-08 / RU-09 / RU-06: one random quote per period, never in quiet hours.
async function handleQuote(): Promise<void> {
  const [settings, quotes, state] = await Promise.all([loadSettings(), getItem("quotes"), getItem("quoteState")]);
  if (!quotes || quotes.length === 0) return;
  const now = Date.now();
  const period = settings.quotePeriodMin * MINUTE_MS;
  const current = state ?? { bag: [], lastShownAt: null };
  const quietEnd = quietEndsAt(now, settings.quietWindows);
  if (quietEnd !== null) return setAlarm("quote", quietEnd + period);
  if (!canShowQuote(current.lastShownAt, now, settings.quotePeriodMin)) {
    return setAlarm("quote", (current.lastShownAt ?? now) + period);
  }
  const pick = pickNextQuote(current, quotes, Math.random);
  if (pick.quote) {
    await chrome.notifications.create(`quote:${now}`, { type: "basic", iconUrl: icon(), title: "A quote for you", message: pick.quote.text, priority: 0 });
  }
  await setItem("quoteState", { ...pick.state, lastShownAt: now });
  await setAlarm("quote", now + period);
}

async function handleMidnight(): Promise<void> {
  await ensureToday();
  await setAlarm("midnight", nextMidnight(Date.now()));
}

// ---------- notification button / close handlers ----------
export function occIdFromNotification(notifId: string): string | null {
  return notifId.startsWith("occ:") ? notifId.slice(4) : null;
}

// RU-01 + Q7c: "Start break" counts as Done right away, then the break window opens with the countdown.
export async function handleStartBreak(occId: string): Promise<void> {
  const occs = await loadOccurrences();
  const occ = occs[occId];
  if (!occ) return;
  const [settings, today] = await Promise.all([loadSettings(), ensureToday()]);
  const res = applyStartBreak(today, occ, settings.water);
  if (!res) return;
  await setItem("today", res.day);
  await setItem("occurrences", { ...occs, [occId]: res.occ });
  await closeOccurrence(occId);
  await chrome.windows.create({
    url: chrome.runtime.getURL(`break.html?occ=${encodeURIComponent(occId)}`),
    type: "popup",
    width: 400,
    height: 480,
    focused: true,
  });
}

// RU-02 + Q8a: 1st snooze returns after the reminder's snooze time; the 2nd snooze records Skipped.
export async function handleSnooze(occId: string): Promise<void> {
  const occs = await loadOccurrences();
  const occ = occs[occId];
  if (!occ) return;
  const res = applySnooze(await ensureToday(), occ);
  if (!res) return;
  await setItem("today", res.day);
  await closeOccurrence(occId);
  if (res.outcome === "skipped") {
    delete occs[occId];
    await setItem("occurrences", occs);
    return;
  }
  const reminder = (await loadReminders()).find((r) => r.id === occ.reminderId);
  const returnAt = Date.now() + (reminder?.snoozeMin ?? DEFAULT_SNOOZE_MIN) * MINUTE_MS;
  await setItem("occurrences", { ...occs, [occId]: { ...res.occ, returnAt } });
  await setAlarm(`snooze:${occId}`, returnAt);
}

// RU-04: the user closed the notification (X) = Skipped.
export async function handleSkip(occId: string): Promise<void> {
  const occs = await loadOccurrences();
  const occ = occs[occId];
  if (!occ) return;
  const res = applySkip(await ensureToday(), occ);
  if (!res) return;
  await setItem("today", res.day);
  delete occs[occId];
  await setItem("occurrences", occs);
  await closeOccurrence(occId);
}

// ---------- messages from the popup / break window ----------

// F4: build the note request (anonymous context only, NFR-02) and reserve one of today's 20 AI calls (NFR-04).
// Must run inside the queue; `today` must be the latest saved day.
async function prepareNoteRequest(
  today: DayRecord,
  settings: Settings,
  now: number,
  kind: ReminderKind,
  reminderId: string,
  milestone: MilestoneId | null,
): Promise<NoteRequest> {
  const [apiKey, keyStatus] = await Promise.all([readApiKey(), getItem("keyStatus")]);
  const quiet = isQuiet(new Date(now), settings.quietWindows);
  const status = keyStatus ?? (apiKey ? "unknown" : "none");
  const calls = today.aiCalls;
  if (apiKey && status !== "rejected" && !quiet && calls < AI_DAILY_CAP) await setItem("today", { ...today, aiCalls: calls + 1 });
  const ctx = buildNoteContext({
    reminder: { kind },
    stats: today.byReminder[reminderId] ?? { shown: 0, done: 0 },
    water: { waterMl: today.waterMl, goalMl: today.goalMl },
    milestone,
    now: new Date(now),
    language: settings.language,
  });
  return { ctx, kind, apiKey, keyStatus: status, aiCallsToday: calls, quiet, userCheer: settings.water.cheerMessage };
}

// Runs the AI call outside the queue so other events aren't held up. RU-22: a rejected key is remembered.
async function finishNote(prep: NoteRequest): Promise<NoteReply> {
  const note = await getNote(prep, { callModel, random: Math.random });
  if (note.keyRejected) await serial(() => setItem("keyStatus", "rejected"));
  return { note, keyProblem: note.keyRejected || prep.keyStatus === "rejected" };
}

// BR-13 + F4: the note shown after Done.
export async function handleGetNote(occId: string): Promise<NoteReply> {
  const prep = await serial(async (): Promise<NoteRequest | null> => {
    const now = Date.now();
    const occs = await loadOccurrences();
    const occ = occs[occId];
    if (!occ || occ.status !== "done") return null;
    const [settings, today] = await Promise.all([loadSettings(), ensureToday(now)]);
    delete occs[occId];
    await setItem("occurrences", occs);
    return prepareNoteRequest(today, settings, now, occ.kind, occ.reminderId, occ.milestone);
  });
  if (!prep) return { note: { text: null, source: "none", usedCall: false, keyRejected: false }, keyProblem: false };
  return finishNote(prep);
}

// BR-37 / RU-23: a drink logged by hand from the popup.
// - adds the amount to today's water total (no Done), or answers a waiting water reminder as Done (water added once);
// - restarts the water reminder's cycle from now;
// - if a milestone is reached (BR-10), returns a cheer-up note: AI first, else the user's message, else built-in.
export async function handleLogWater(amountMl: number): Promise<LogWaterReply> {
  if (!isValidDrinkAmount(amountMl)) return { ok: false, note: null };
  const prep = await serial(async (): Promise<NoteRequest | null> => {
    const now = Date.now();
    const [settings, occs, reminders, schedule] = await Promise.all([loadSettings(), loadOccurrences(), loadReminders(), getItem("schedule")]);
    let today = await ensureToday(now);
    let milestone: MilestoneId | null;
    let reminderId = "manual";

    const waiting = Object.values(occs).find((o) => o.kind === "water" && (o.status === "pending" || o.status === "snoozed"));
    const answered = waiting ? answerWithManualDrink(today, waiting, amountMl, settings.water) : null;
    if (waiting && answered) {
      today = answered.day;
      milestone = answered.milestone;
      reminderId = waiting.reminderId;
      delete occs[waiting.id];
      await setItem("occurrences", occs);
      await closeOccurrence(waiting.id);
    } else {
      const res = applyManualDrink(today, amountMl);
      today = res.day;
      milestone = res.milestone;
    }
    await setItem("today", today);

    const next = restartWaterCycles(reminders, schedule ?? {}, now);
    await setItem("schedule", next);
    for (const r of reminders) if (r.kind === "water" && r.enabled) await setAlarm(`due:${r.id}`, next[r.id].nextDueAt);

    return milestone ? prepareNoteRequest(today, settings, now, "water", reminderId, milestone) : null;
  });
  return { ok: true, note: prep ? await finishNote(prep) : null };
}

// BR-32: test the saved key.
export async function handleTestKey(): Promise<KeyTestResult> {
  const key = await readApiKey();
  if (!key) return "invalid";
  const result = await testKey(key);
  if (result !== "unreachable") await serial(() => setItem("keyStatus", result === "ok" ? "ok" : "rejected"));
  return result;
}

// New requirement (Q26b): 1-5 mood check for today.
export async function handleSetMood(value: number): Promise<boolean> {
  if (!isValidMood(value)) return false;
  const today = await ensureToday();
  await setItem("today", { ...today, mood: value });
  return true;
}

// RU-20: reminders start after the tour ends: every enabled reminder begins a fresh cycle now.
export async function handleTourEnded(): Promise<void> {
  const now = Date.now();
  const schedule: Record<string, ScheduleEntry> = {};
  for (const r of await loadReminders()) if (r.enabled) schedule[r.id] = { nextDueAt: now + r.cycleMin * MINUTE_MS, cycleMin: r.cycleMin };
  await setItem("schedule", schedule);
  await syncAll(false);
}
