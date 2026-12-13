import { callModel, testKey } from "./aiClient";
import { buildNoteContext, buildTaskNoteContext, getNote, getTaskNote, willCallAi, type NoteRequest, type TaskNoteRequest } from "../lib/aiNote";
import { readApiKey, type KeyTestResult } from "../lib/apiKey";
import { rollDay, tasksDoneOn } from "../lib/day";
import {
  applyRating,
  checkinsOf,
  checkpointAt,
  checkpointDeadline,
  checkpointState,
  closeDayCheckins,
  decideCheckpoint,
  latestMood,
} from "../lib/mood";
import { ALIVE_EVERY_MIN, dropWaitingReminders, pauseTasksAtClose, wasClosed } from "../lib/chromeClosed";
import { AWAY_IDLE_SEC, dropWaitingOnAway, freshCyclesOnReturn, isAway, showMoodOnReturn, type IdleState } from "../lib/away";
import { dropExpiredQuietWindows, isQuiet, quietEndsAt } from "../lib/quietHours";
import { canShowQuote, pickNextQuote } from "../lib/quotes";
import {
  answerWithManualDrink,
  applyManualDrink,
  applyMissed,
  applySubtractDrink,
  applySkip,
  applySnooze,
  applySnoozeReturn,
  applyStartBreak,
  recordShown,
} from "../lib/reminderActions";
import { DEFAULT_SNOOZE_MIN, MAX_SNOOZES, RESPONSE_WINDOW_MIN, defaultReminders } from "../lib/reminders";
import {
  POPUP_HEIGHT,
  POPUP_WIDTH,
  addCard,
  centredBounds,
  expireCards,
  nextExpiry,
  openWithFallback,
  remindersToSkipOnClose,
  removeCard,
} from "../lib/popupCards";
import { amountPerWaterReminder, decideDue, decideSnoozeReturn, restartWaterCycles } from "../lib/scheduler";
import { defaultSettings, languageFromChrome, moodTimesOf } from "../lib/settings";
import { getItem, setItem } from "../lib/storage";
import { finishedOnTime, isOverEstimate, isRunning, nextBreakSuggestionAt } from "../lib/tasks";
import { MINUTE_MS, dayKey, newId, nextMidnight } from "../lib/time";
import { isValidDrinkAmount } from "../lib/water";
import type { AiGate } from "../lib/aiNote";
import type { LogWaterReply, NoteReply } from "../lib/messages";
import type { DayRecord, MilestoneId, MoodNotifState, Occurrence, PopupCard, PopupState, ReminderKind, ScheduleEntry, Settings } from "../lib/types";

const MISSED_MS = RESPONSE_WINDOW_MIN * MINUTE_MS; // RU-03 (Q9: 5 minutes)
const OLD_OCCURRENCE_MS = 12 * 60 * MINUTE_MS;
const STALE_ALARM_MS = 5_000; // F17: an alarm firing this much before its saved due time is a leftover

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

// ---------- F23 / RU-49: is the user away (PC locked, or no mouse or keyboard use for 5 minutes)? ----------
async function userAway(): Promise<boolean> {
  try {
    return isAway(await chrome.idle.queryState(AWAY_IDLE_SEC));
  } catch {
    return false;
  }
}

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
  const [stored, history, settings, tasks] = await Promise.all([getItem("today"), getItem("history"), loadSettings(), loadTasks()]);
  // RU-26: when a day ends, its unrated mood check-ins are stored as skipped (never 0).
  const today = stored && stored.date !== dayKey(new Date(now)) ? { ...stored, moodCheckins: closeDayCheckins(checkinsOf(stored)) } : stored;
  const r = rollDay(today ?? null, history ?? [], new Date(now), settings.water.goalMl, (d) => tasksDoneOn(tasks, d));
  if (r.rolled) {
    await setItem("today", r.today);
    await setItem("history", r.history);
    // RU-47: "Only today" quiet windows from an earlier day are deleted when the day rolls over.
    const quietWindows = dropExpiredQuietWindows(settings.quietWindows, r.today.date);
    if (quietWindows.length !== settings.quietWindows.length && (await getItem("settings"))) await setItem("settings", { ...settings, quietWindows });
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

  // BR-42 / RU-27: today's mood check-in times, plus snoozed check-ins coming back.
  const moodTimes = moodTimesOf(settings);
  const moodState = await loadMoodNotif(now);
  for (let i = 0; i < 3; i++) {
    const back = moodState.returnAt[i];
    const at = back !== null && back > now ? back : checkpointAt(now, moodTimes[i]);
    if (at > now) {
      keep.add(`mood:${i}`);
      await setAlarm(`mood:${i}`, at);
    }
    keep.add(`mood-close:${i}`); // RU-27: auto-close timer of a mood card on screen
  }

  // RU-15: midnight reset.
  keep.add("midnight");

  // F14: after a browser restart the pop-up window is gone, so its cards are cleared
  // (waiting reminders still become Missed through their own timers, RU-03). Otherwise keep the card timer (RU-39).
  if (restartPastDue) await setItem("popup", { cards: [], windowId: null });
  else keep.add("popup-expire");
  await setAlarm("midnight", nextMidnight(now));

  // F17 / RU-42: heartbeat, so a later browser start knows when Chrome was closed.
  keep.add("alive");
  await setItem("lastAlive", now);
  if (!(await chrome.alarms.get("alive"))) await chrome.alarms.create("alive", { periodInMinutes: ALIVE_EVERY_MIN });

  for (const a of await chrome.alarms.getAll()) if (!keep.has(a.name)) await chrome.alarms.clear(a.name);
}

// F17 / BR-62 / RU-42: on the first event of a browser session, check whether Chrome was closed.
// chrome.storage.session is wiped when Chrome closes, so the flag marks "already checked in this session".
// A sleeping computer with Chrome open keeps the flag, so sleep is not counted as closed.
export async function checkChromeReopened(): Promise<void> {
  const seen = await chrome.storage.session.get("sessionChecked");
  if (seen.sessionChecked) return;
  await chrome.storage.session.set({ sessionChecked: true });
  const now = Date.now();
  const lastAlive = await getItem("lastAlive");
  if (lastAlive === undefined || !wasClosed(lastAlive, now)) return;
  // A running task pauses at the last alive time; the user presses Resume.
  await setItem("tasks", pauseTasksAtClose(await loadTasks(), lastAlive));
  // Waiting break reminders are dropped, not recorded.
  await setItem("occurrences", dropWaitingReminders(await loadOccurrences()));
  // Every reminder cycle starts fresh from now (an empty schedule = new cycles in syncAll).
  await setItem("schedule", {});
  await syncAll(true);
}

/** Keeps today's goal in step with the water settings (BR-08). */
export async function syncTodayGoal(): Promise<void> {
  const [today, settings] = await Promise.all([ensureToday(), loadSettings()]);
  if (today.goalMl !== settings.water.goalMl) await setItem("today", { ...today, goalMl: settings.water.goalMl });
}

// ---------- F14 centred pop-up window (BR-57 to BR-59, RU-38, RU-39) ----------
const reminderCardId = (occId: string) => `occ:${occId}`;
const moodCardId = (index: number) => `mood:${index}`;

async function loadPopup(): Promise<PopupState> {
  return (await getItem("popup")) ?? { cards: [], windowId: null };
}

/** BR-57 / RU-38: centred on the current Chrome window (or wherever Chrome puts it if there is none). */
async function centredOnChrome(width: number, height: number): Promise<{ left?: number; top?: number }> {
  try {
    const win = await chrome.windows.getLastFocused({ windowTypes: ["normal"] });
    return centredBounds(win, width, height) ?? {};
  } catch {
    return {};
  }
}

async function windowExists(id: number | null): Promise<boolean> {
  if (id === null) return false;
  try {
    await chrome.windows.get(id);
    return true;
  } catch {
    return false;
  }
}

// BR-57 / NFR-05: open the centred window; if Chrome refuses the position (e.g. "Bounds must be at least
// 50% within visible screen space" after the display slept), Chrome places it instead (openWithFallback).
async function openPopupWindow(): Promise<chrome.windows.Window | undefined> {
  const pos = await centredOnChrome(POPUP_WIDTH, POPUP_HEIGHT);
  return openWithFallback(
    (p) =>
      chrome.windows.create({
        url: chrome.runtime.getURL("popup-window.html"),
        type: "popup",
        width: POPUP_WIDTH,
        height: POPUP_HEIGHT,
        focused: true,
        ...p,
      }),
    pos,
  );
}

// BR-57 / BR-58 / RU-39: add a card; open the centred window, or bring the open one to the front.
async function showCard(card: PopupCard): Promise<void> {
  const state = await loadPopup();
  const cards = addCard(state.cards, card);
  if (await windowExists(state.windowId)) {
    await setItem("popup", { cards, windowId: state.windowId });
    await chrome.windows.update(state.windowId as number, { focused: true, drawAttention: true });
  } else {
    await setItem("popup", { cards, windowId: null });
    const win = await openPopupWindow();
    await setItem("popup", { cards, windowId: win?.id ?? null });
  }
  await scheduleCardExpiry(cards);
}

// Removes a card; when the last card is gone the window closes (RU-38).
async function hideCard(id: string): Promise<void> {
  const state = await loadPopup();
  const cards = removeCard(state.cards, id);
  await setItem("popup", { cards, windowId: cards.length ? state.windowId : null });
  if (cards.length === 0 && (await windowExists(state.windowId))) await chrome.windows.remove(state.windowId as number);
  await scheduleCardExpiry(cards);
}

// RU-39: suggestion and quote cards close by themselves after 5 minutes.
async function scheduleCardExpiry(cards: PopupCard[]): Promise<void> {
  const at = nextExpiry(cards);
  if (at === null) await chrome.alarms.clear("popup-expire");
  else await setAlarm("popup-expire", at);
}

async function handlePopupExpire(): Promise<void> {
  const state = await loadPopup();
  const kept = expireCards(state.cards, Date.now());
  for (const c of state.cards) if (!kept.includes(c)) await hideCard(c.id);
}

// RU-38: the user closed the window with X: every break reminder still waiting in it = Skip (RU-04).
// Mood check-ins stay rateable (RU-27); suggestions and quotes just close.
export async function handlePopupClosed(windowId: number): Promise<void> {
  const state = await loadPopup();
  if (state.windowId !== windowId) return;
  await setItem("popup", { cards: [], windowId: null });
  await chrome.alarms.clear("popup-expire");
  for (const occId of remindersToSkipOnClose(state.cards)) await handleSkip(occId);
}

// RU-38: buttons on the cards.
export async function handlePopupAction(cardId: string, action: "start" | "snooze" | "skip" | "close"): Promise<boolean> {
  const card = (await loadPopup()).cards.find((c) => c.id === cardId);
  if (!card) return false;
  if (card.kind === "reminder") {
    if (action === "start") await handleStartBreak(card.occurrenceId);
    else if (action === "snooze") await handleSnooze(card.occurrenceId);
    else await handleSkip(card.occurrenceId);
  } else if (card.kind === "mood" && action === "snooze") {
    await handleMoodSnooze(card.index);
  } else {
    await hideCard(cardId);
  }
  return true;
}

async function showReminder(occ: Occurrence): Promise<void> {
  // BR-04 / RU-38: a break reminder card with Start break, Snooze and Skip.
  await showCard({ kind: "reminder", id: reminderCardId(occ.id), occurrenceId: occ.id, addedAt: Date.now() });
}

async function closeOccurrence(id: string): Promise<void> {
  await chrome.alarms.clear(`missed:${id}`);
  await chrome.alarms.clear(`snooze:${id}`);
  await hideCard(reminderCardId(id));
}

// ---------- F23 / BR-69 / RU-49 away time ----------
export async function handleIdleState(state: IdleState): Promise<void> {
  if (isAway(state)) await handleAway();
  else await handleBack();
}

// RU-49: becoming away drops break reminders still waiting (on screen or snoozed); they are not recorded as Missed.
async function handleAway(): Promise<void> {
  const occs = await loadOccurrences();
  const kept = dropWaitingOnAway(occs);
  await setItem("occurrences", kept);
  for (const id of Object.keys(occs)) if (!(id in kept)) await closeOccurrence(id);
}

// RU-49: back: every reminder cycle starts fresh from now; a mood check-in held while away shows if still open (RU-26).
async function handleBack(): Promise<void> {
  const now = Date.now();
  await setItem("schedule", freshCyclesOnReturn(await loadReminders(), now));
  await syncAll(false);
  const state = await loadMoodNotif(now);
  const held = state.heldWhileAway ?? [];
  if (held.length === 0) return;
  await setItem("moodNotif", { ...state, heldWhileAway: [] });
  const times = moodTimesOf(await loadSettings());
  for (const index of held) if (showMoodOnReturn(checkpointDeadline(index, times, now), now)) await handleMoodAlarm(index);
}

// ---------- alarm handlers ----------
export async function handleAlarm(name: string): Promise<void> {
  if (name === "alive") return setItem("lastAlive", Date.now()); // F17 / RU-42 heartbeat
  const [kind, id] = [name.slice(0, name.indexOf(":")), name.slice(name.indexOf(":") + 1)];
  if (name === "midnight") return handleMidnight();
  if (name === "quote") return handleQuote();
  if (kind === "due") return handleDue(id);
  if (kind === "snooze") return handleSnoozeReturn(id);
  if (kind === "missed") return handleMissed(id);
  if (kind === "task") return handleTask(id);
  if (kind === "mood") return handleMoodAlarm(Number(id));
  if (kind === "mood-close") return hideCard(moodCardId(Number(id))); // RU-27 / RU-03: closes, still rateable
  if (name === "popup-expire") return handlePopupExpire(); // RU-39
}

// F1 + RU-05 + RU-06 + RU-20: a reminder's cycle came due.
async function handleDue(reminderId: string): Promise<void> {
  const now = Date.now();
  const reminder = (await loadReminders()).find((r) => r.id === reminderId);
  if (!reminder || !reminder.enabled) return;
  const [settings, occs, slots, schedule] = await Promise.all([loadSettings(), loadOccurrences(), getItem("slots"), getItem("schedule")]);
  // F17 / RU-42: an old alarm left over from before Chrome closed; the fresh cycle is not due yet.
  const entry = schedule?.[reminderId];
  if (entry && entry.nextDueAt > now + STALE_ALARM_MS) return;
  // F23 / RU-49: while away, a reminder that comes due is not shown and not recorded. Its next cycle is still
  // booked (cycles restart fresh on return anyway), so reminders never stop if the "back" event is missed.
  if (await userAway()) {
    const nextDueAt = now + reminder.cycleMin * MINUTE_MS;
    await setItem("schedule", { ...(schedule ?? {}), [reminderId]: { nextDueAt, cycleMin: reminder.cycleMin } });
    return setAlarm(`due:${reminderId}`, nextDueAt);
  }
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
  // RU-03 / NFR-05: start the Missed timer first, so a window that fails to open never leaves it waiting forever.
  await setAlarm(`missed:${occ.id}`, now + MISSED_MS);
  await showReminder(occ);
}

// RU-02: a snoozed reminder comes back (or is dropped during quiet hours / the tour).
async function handleSnoozeReturn(occId: string): Promise<void> {
  const occs = await loadOccurrences();
  const occ = occs[occId];
  if (!occ) return;
  const now = Date.now();
  const settings = await loadSettings();
  const reminder = (await loadReminders()).find((r) => r.id === occ.reminderId); // RU-46: its active hours
  // F23 / RU-49: a snoozed reminder that comes back while away is dropped, like in quiet hours.
  if (decideSnoozeReturn(now, settings.quietWindows, tourOpen(), reminder) === "drop" || (await userAway())) {
    delete occs[occId];
    await setItem("occurrences", occs);
    return;
  }
  const back = applySnoozeReturn(occ);
  if (!back) return;
  const asked = { ...back, askedAt: now, returnAt: null };
  await setItem("occurrences", { ...occs, [occId]: asked });
  // RU-03 / NFR-05: start the Missed timer first, so a window that fails to open never leaves it waiting forever.
  await setAlarm(`missed:${occId}`, now + MISSED_MS);
  await showReminder(asked);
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
  // F23 / RU-49: no task break suggestion while away.
  if (isOverEstimate(task, now) && !isQuiet(new Date(now), settings.quietWindows) && !tourOpen() && !(await userAway())) {
    // BR-59: a task break suggestion card with Close.
    await showCard({ kind: "suggestion", id: `task:${taskId}`, taskTitle: task.title, addedAt: now });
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
  if (await userAway()) return setAlarm("quote", now + period); // F23 / RU-49: no quote while away
  if (!canShowQuote(current.lastShownAt, now, settings.quotePeriodMin)) {
    return setAlarm("quote", (current.lastShownAt ?? now) + period);
  }
  const pick = pickNextQuote(current, quotes, Math.random);
  // BR-59: a quote card with Close.
  if (pick.quote) await showCard({ kind: "quote", id: `quote:${now}`, text: pick.quote.text, addedAt: now });
  await setItem("quoteState", { ...pick.state, lastShownAt: now });
  await setAlarm("quote", now + period);
}

async function handleMidnight(): Promise<void> {
  await ensureToday();
  await setAlarm("midnight", nextMidnight(Date.now()));
}

// ---------- break reminder actions (from the pop-up window, RU-38) ----------

// RU-01 + Q7c: "Start break" counts as Done right away, then the break window opens with the countdown.
export async function handleStartBreak(occId: string): Promise<void> {
  const occs = await loadOccurrences();
  const occ = occs[occId];
  if (!occ) return;
  const [settings, today, reminders, schedule] = await Promise.all([loadSettings(), ensureToday(), loadReminders(), getItem("schedule")]);
  // BR-40 / RU-24: a water reminder adds the calculated amount (this reminder counts as one of those left).
  const perReminder = amountPerWaterReminder({
    now: Date.now(),
    reminders,
    schedule: schedule ?? {},
    quietWindows: settings.quietWindows,
    waitingCount: Object.values(occs).filter((o) => o.kind === "water" && (o.status === "pending" || o.status === "snoozed")).length,
    goalMl: today.goalMl,
    totalMl: today.waterMl,
    perDrinkMl: settings.water.perDrinkMl,
  });
  const res = applyStartBreak(today, occ, { ...settings.water, perDrinkMl: perReminder });
  if (!res) return;
  await setItem("today", res.day);
  await setItem("occurrences", { ...occs, [occId]: res.occ });
  await closeOccurrence(occId);
  // BR-57: the break countdown window also opens in the middle of the Chrome window.
  await chrome.windows.create({
    url: chrome.runtime.getURL(`break.html?occ=${encodeURIComponent(occId)}`),
    type: "popup",
    width: 400,
    height: 480,
    focused: true,
    ...(await centredOnChrome(400, 480)),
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
  const gate = await reserveAiCall(today, settings, now);
  const ctx = buildNoteContext({
    reminder: { kind },
    stats: today.byReminder[reminderId] ?? { shown: 0, done: 0 },
    water: { waterMl: today.waterMl, goalMl: today.goalMl },
    milestone,
    now: new Date(now),
    language: settings.language,
    mood: latestMood(checkinsOf(today)), // BR-44: today's latest rating only (number 1-5)
  });
  return { ...gate, ctx, kind, userCheer: settings.water.cheerMessage };
}

// NFR-04: reads the key state and, if an AI call will be made, reserves one of today's 20 calls.
async function reserveAiCall(today: DayRecord, settings: Settings, now: number): Promise<AiGate> {
  const [apiKey, keyStatus] = await Promise.all([readApiKey(), getItem("keyStatus")]);
  const gate: AiGate = {
    apiKey,
    keyStatus: keyStatus ?? (apiKey ? "unknown" : "none"),
    aiCallsToday: today.aiCalls,
    quiet: isQuiet(new Date(now), settings.quietWindows), // RU-06
  };
  if (willCallAi(gate)) await setItem("today", { ...today, aiCalls: today.aiCalls + 1 });
  return gate;
}

// F16 / BR-61 / RU-41: cheer-up note after Mark done. Only "task finished", on time / over estimate,
// the number of tasks done today and the time of day go to the AI; never the task name.
export async function handleTaskNote(taskId: string): Promise<NoteReply> {
  const prep = await serial(async (): Promise<TaskNoteRequest | null> => {
    const now = Date.now();
    const tasks = await loadTasks();
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.doneAt === null) return null;
    const [settings, today] = await Promise.all([loadSettings(), ensureToday(now)]);
    const gate = await reserveAiCall(today, settings, now);
    const ctx = buildTaskNoteContext({ onTime: finishedOnTime(task), tasksDoneToday: tasksDoneOn(tasks, today.date), now: new Date(now), language: settings.language });
    return { ...gate, ctx };
  });
  if (!prep) return { note: { text: null, source: "none", usedCall: false, keyRejected: false }, keyProblem: false };
  const note = await getTaskNote(prep, { callModel, random: Math.random });
  if (note.keyRejected) await serial(() => setItem("keyStatus", "rejected"));
  return { note, keyProblem: note.keyRejected || prep.keyStatus === "rejected" };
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

// BR-38 / BR-39 / RU-25: subtract water by hand. Only the total changes (never below 0), and the water
// cycle restarts (RU-23). The amount per reminder is recalculated from the new total (RU-24, BR-40).
export async function handleSubtractWater(amountMl: number): Promise<{ ok: boolean }> {
  if (!isValidDrinkAmount(amountMl)) return { ok: false };
  await serial(async () => {
    const now = Date.now();
    const [reminders, schedule] = await Promise.all([loadReminders(), getItem("schedule")]);
    const today = await ensureToday(now);
    await setItem("today", applySubtractDrink(today, amountMl));
    const next = restartWaterCycles(reminders, schedule ?? {}, now);
    await setItem("schedule", next);
    for (const r of reminders) if (r.kind === "water" && r.enabled) await setAlarm(`due:${r.id}`, next[r.id].nextDueAt);
  });
  return { ok: true };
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
// ---------- F10 mood check-ins (BR-41 to BR-46, RU-26 to RU-29) ----------

async function loadMoodNotif(now: number): Promise<MoodNotifState> {
  const date = dayKey(new Date(now));
  const s = await getItem("moodNotif");
  return s && s.date === date ? s : { date, snoozes: [0, 0, 0], returnAt: [null, null, null] };
}

// BR-42 / RU-27: a check-in comes due (at its time, after a snooze, or when quiet hours end).
async function handleMoodAlarm(index: number): Promise<void> {
  if (!(index >= 0 && index <= 2)) return;
  const now = Date.now();
  const [settings, today] = await Promise.all([loadSettings(), ensureToday(now)]);
  const times = moodTimesOf(settings);
  if (checkpointState(checkinsOf(today)[index], index, times, now) !== "open") return;
  const deadline = checkpointDeadline(index, times, now);
  const d = decideCheckpoint(deadline, quietEndsAt(now, settings.quietWindows), tourOpen());
  const state = await loadMoodNotif(now);
  // F23 / RU-49: while away, the check-in waits until the user is back (handleBack shows it).
  if (d.kind === "show" && (await userAway())) {
    state.heldWhileAway = [...new Set([...(state.heldWhileAway ?? []), index])];
    state.returnAt[index] = null;
    await setItem("moodNotif", state);
    return;
  }
  if (d.kind === "later") {
    state.returnAt[index] = d.at;
    await setItem("moodNotif", state);
    await setAlarm(`mood:${index}`, d.at);
    return;
  }
  if (d.kind === "none") return;
  state.returnAt[index] = null;
  await setItem("moodNotif", state);
  // BR-42 / RU-38: a mood card in the centred window, with the 5 emojis and Snooze.
  await showCard({ kind: "mood", id: moodCardId(index), index, addedAt: now });
  await setAlarm(`mood-close:${index}`, now + MISSED_MS); // RU-27 / RU-03: closes after 5 min, still rateable
}

// RU-27 / RU-02: 1st snooze returns after 5 min; the 2nd snooze only closes the card
// (the check-in can still be rated until its deadline, RU-26).
export async function handleMoodSnooze(index: number): Promise<void> {
  const now = Date.now();
  const state = await loadMoodNotif(now);
  state.snoozes[index] += 1;
  await chrome.alarms.clear(`mood-close:${index}`);
  await hideCard(moodCardId(index));
  if (state.snoozes[index] < MAX_SNOOZES) {
    state.returnAt[index] = now + DEFAULT_SNOOZE_MIN * MINUTE_MS;
    await setAlarm(`mood:${index}`, state.returnAt[index] as number);
  }
  await setItem("moodNotif", state);
}

// RU-26: save a rating 1-5 for an open check-in (from the emoji window or the Summary screen).
export async function handleRateMood(index: number, rating: number): Promise<boolean> {
  const now = Date.now();
  const [settings, today] = await Promise.all([loadSettings(), ensureToday(now)]);
  const next = applyRating(checkinsOf(today), index, rating, now, moodTimesOf(settings));
  if (!next) return false;
  await setItem("today", { ...today, moodCheckins: next });
  await chrome.alarms.clear(`mood-close:${index}`);
  await hideCard(moodCardId(index));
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
