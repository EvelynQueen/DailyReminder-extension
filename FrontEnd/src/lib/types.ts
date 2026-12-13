// Shared data shapes. Everything is stored only in chrome.storage.local (NFR-01).

/** BR-01: built-in types plus user-named custom reminders (Q4). */
export type ReminderKind = "water" | "stand" | "eyes" | "custom";

/** BR-02: cycle period, break duration and optional note. RU-02: per-reminder snooze. */
export interface Reminder {
  id: string;
  kind: ReminderKind;
  name: string;
  cycleMin: number;
  durationSec: number;
  note: string;
  snoozeMin: number;
  enabled: boolean;
  /** BR-66 / RU-46: optional active hours (every day); null or missing = all day. */
  activeHours?: ActiveHours | null;
}

/** BR-66: "HH:MM" start and end, start before end, same day. */
export interface ActiveHours {
  from: string;
  to: string;
}

export type OccurrenceStatus = "pending" | "snoozed" | "done" | "skipped" | "missed";

/** One appearance of a reminder (from first notification until Done / Skipped / Missed). */
export interface Occurrence {
  id: string;
  reminderId: string;
  kind: ReminderKind;
  name: string;
  durationSec: number;
  note: string;
  shownAt: number;
  /** When the notification last appeared (first time or after a snooze). RU-03 counts from here. */
  askedAt: number;
  /** When a snoozed reminder comes back (RU-02). */
  returnAt: number | null;
  snoozeCount: number;
  status: OccurrenceStatus;
  /** Set when a water Done crosses a milestone (BR-10). */
  milestone: MilestoneId | null;
}

export type Lang = "en" | "vi";

/** BR-06 / RU-06: several windows, every day or chosen weekdays (Q11a). Days: 0 = Sunday ... 6 = Saturday. */
export interface QuietWindow {
  id: string;
  start: string; // "HH:MM"
  end: string; // "HH:MM"
  days: "every" | number[];
  /** BR-67 / RU-47: set for an "Only today" window: the one day ("YYYY-MM-DD") it applies to; deleted at midnight. */
  onlyDate?: string;
}

/** BR-08, BR-10, BR-11. */
export interface WaterSettings {
  goalMl: number;
  perDrinkMl: number;
  cheerMessage: string;
  weightKg: number | null;
}

export interface Settings {
  language: Lang;
  quietWindows: QuietWindow[];
  water: WaterSettings;
  quotePeriodMin: number;
  /** BR-41: the 3 mood check-in times (missing in settings saved before v0.4). */
  moodTimes?: [string, string, string];
}

export type MilestoneId = "quarter" | "third" | "half" | "goal";

export interface ReminderStat {
  shown: number;
  done: number;
}

/** One day of results (RU-15, BR-16). */
export interface DayRecord {
  date: string; // local "YYYY-MM-DD"
  waterMl: number;
  goalMl: number;
  done: number;
  snoozed: number;
  skipped: number;
  missed: number;
  byReminder: Record<string, ReminderStat>;
  milestonesShown: MilestoneId[];
  aiCalls: number;
  tasksDone: number;
  /** BR-41 / RU-26: the 3 mood check-ins (missing in days saved before v0.4). Replaces the old end-of-day mood (BR-36). */
  moodCheckins?: MoodEntry[];
}

/** RU-26: one mood check-in. rating null and skipped false = not rated yet. */
export interface MoodEntry {
  rating: number | null;
  ratedAt: number | null;
  skipped: boolean;
}

/** F14 (BR-57 to BR-59): one card in the centred pop-up window. */
export type PopupCard =
  | { kind: "reminder"; id: string; occurrenceId: string; addedAt: number }
  | { kind: "mood"; id: string; index: number; addedAt: number }
  | { kind: "suggestion"; id: string; taskTitle: string; addedAt: number }
  | { kind: "quote"; id: string; text: string; addedAt: number };

/** F14: what the pop-up window shows, and which Chrome window it is. */
export interface PopupState {
  cards: PopupCard[];
  windowId: number | null;
}

/** RU-27: snoozes and re-show times of today's mood check-in notifications. */
export interface MoodNotifState {
  date: string;
  snoozes: number[];
  returnAt: (number | null)[];
  /** F23 / RU-49: check-ins that came due while the user was away; shown on return if still open. */
  heldWhileAway?: number[];
}

export type EstimateUnit = "min" | "h" | "d";

/** BR-20 to BR-23. */
export interface Task {
  id: string;
  title: string;
  estimateValue: number;
  estimateUnit: EstimateUnit;
  urgent: boolean;
  important: boolean;
  startedAt: number | null;
  doneAt: number | null;
  /** BR-48: optional due date, date only ("YYYY-MM-DD"). Missing in tasks saved before v0.4. */
  dueDate?: string | null;
  /** RU-32 / RU-33: running time saved before the current run (ms). Missing in tasks saved before v0.5. */
  runMs?: number;
  /** RU-33: when the current run started; null = paused or not running. Missing in tasks saved before v0.5. */
  runningSince?: number | null;
}

/** F24 / BR-71: the 5 sticky-note colours. */
export type NoteColour = "yellow" | "pink" | "blue" | "green" | "purple";

/** F24 / BR-70 to BR-74: a sticky note. `editedAt` = created or last text/colour change (RU-50). */
export interface Note {
  id: string;
  text: string;
  colour: NoteColour;
  pinned: boolean;
  editedAt: number;
}

export interface Quote {
  id: string;
  text: string;
}

/** RU-08 / RU-09 bookkeeping. */
export interface QuoteState {
  bag: string[];
  lastShownAt: number | null;
}

export interface ScheduleEntry {
  nextDueAt: number;
  cycleMin: number;
}

/** RU-21 / RU-22 / BR-32. */
export type KeyStatus = "none" | "unknown" | "ok" | "rejected";

export interface Profile {
  name: string | null;
}

/** RU-19: once finished or skipped, the tour never starts by itself again. */
export interface TourState {
  completed: boolean;
}
