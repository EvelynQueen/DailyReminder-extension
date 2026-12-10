import type { KeyTestResult } from "./apiKey";
import type { NoteResult } from "./aiNote";

// Messages from the popup / break window to the background service worker.
export type Request =
  | { type: "getNote"; occurrenceId: string }
  | { type: "testKey" }
  | { type: "setMood"; value: number }
  | { type: "tourEnded" };

export interface NoteReply {
  note: NoteResult;
  keyProblem: boolean;
}

export type Reply<R extends Request> = R extends { type: "getNote" }
  ? NoteReply
  : R extends { type: "testKey" }
    ? { result: KeyTestResult }
    : { ok: boolean };

export function send<R extends Request>(req: R): Promise<Reply<R>> {
  return chrome.runtime.sendMessage(req) as Promise<Reply<R>>;
}
