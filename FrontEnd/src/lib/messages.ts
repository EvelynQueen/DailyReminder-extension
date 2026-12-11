import type { KeyTestResult } from "./apiKey";
import type { NoteResult } from "./aiNote";

// Messages from the popup / break window to the background service worker.
export type Request =
  | { type: "getNote"; occurrenceId: string }
  | { type: "testKey" }
  | { type: "rateMood"; index: number; rating: number }
  | { type: "popupAction"; cardId: string; action: "start" | "snooze" | "skip" | "close" }
  | { type: "tourEnded" }
  | { type: "logWater"; amountMl: number }
  | { type: "subtractWater"; amountMl: number }
  | { type: "taskNote"; taskId: string };

export interface NoteReply {
  note: NoteResult;
  keyProblem: boolean;
}

/** BR-37 / RU-23: `note` is only set when the drink reached a milestone (BR-10). */
export interface LogWaterReply {
  ok: boolean;
  note: NoteReply | null;
}

export type Reply<R extends Request> = R extends { type: "getNote" | "taskNote" }
  ? NoteReply
  : R extends { type: "testKey" }
    ? { result: KeyTestResult }
    : R extends { type: "logWater" }
      ? LogWaterReply
      : { ok: boolean };

export function send<R extends Request>(req: R): Promise<Reply<R>> {
  return chrome.runtime.sendMessage(req) as Promise<Reply<R>>;
}
