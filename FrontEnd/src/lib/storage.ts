import type {
  DayRecord,
  KeyStatus,
  MoodNotifState,
  Note,
  Occurrence,
  PopupState,
  Profile,
  Quote,
  QuoteState,
  Reminder,
  ScheduleEntry,
  Settings,
  Task,
  TourState,
} from "./types";

// NFR-01: all user data lives in chrome.storage.local on this device. Nothing uses chrome.storage.sync.
export interface StoreShape {
  reminders: Reminder[];
  settings: Settings;
  schedule: Record<string, ScheduleEntry>;
  occurrences: Record<string, Occurrence>;
  slots: number[];
  today: DayRecord;
  history: DayRecord[];
  tasks: Task[];
  quotes: Quote[];
  quoteState: QuoteState;
  profile: Profile;
  tour: TourState;
  apiKey: string;
  keyStatus: KeyStatus;
  moodNotif: MoodNotifState;
  popup: PopupState;
  /** F17 / RU-42: last time the background was alive (saved every minute). */
  lastAlive: number;
  /** F24 / BR-70 to BR-74: sticky notes, kept until the user deletes them (RU-50). NFR-01: local only. */
  notes: Note[];
}

export type StoreKey = keyof StoreShape;

const area = () => chrome.storage.local;

export async function getItem<K extends StoreKey>(key: K): Promise<StoreShape[K] | undefined> {
  const res = await area().get(key);
  return res[key] as StoreShape[K] | undefined;
}

export async function setItem<K extends StoreKey>(key: K, value: StoreShape[K]): Promise<void> {
  await area().set({ [key]: value });
}

export async function removeItem(key: StoreKey): Promise<void> {
  await area().remove(key);
}
