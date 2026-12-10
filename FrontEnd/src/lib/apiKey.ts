import type { KeyStatus } from "./types";

// F8 / RU-21: the user's own API key. Stored only in chrome.storage.local (never sync),
// shown masked, sent only to the AI provider over HTTPS, never logged.

/** BR-31: clean up a pasted key. Returns null if empty or if it contains spaces inside. */
export function normalizeKey(raw: string): string | null {
  const key = raw.trim();
  if (!key || /\s/.test(key)) return null;
  return key;
}

// RU-21: masked display, e.g. "sk-...a1b2".
export function maskKey(key: string): string {
  if (key.length < 8) return "••••";
  return `${key.slice(0, 3)}...${key.slice(-4)}`;
}

// BR-31 / RU-21: save, replace or delete the key. chrome.storage.local only.
export async function saveApiKey(key: string): Promise<void> {
  await chrome.storage.local.set({ apiKey: key, keyStatus: "unknown" satisfies KeyStatus });
}

export async function deleteApiKey(): Promise<void> {
  await chrome.storage.local.remove("apiKey");
  await chrome.storage.local.set({ keyStatus: "none" satisfies KeyStatus });
}

export async function readApiKey(): Promise<string | null> {
  const res = await chrome.storage.local.get("apiKey");
  return typeof res.apiKey === "string" && res.apiKey ? res.apiKey : null;
}

// BR-34: help link (Evelyn approved this address) and billing note.
export const KEY_HELP_URL = "https://console.anthropic.com/settings/keys";
export const KEY_BILLING_NOTE = "AI notes use your own Anthropic account. Usage is billed to you. Tip: set a spending limit on your key.";

export type KeyTestResult = "ok" | "invalid" | "unreachable";

// BR-32: clear messages for the Test key button.
export const KEY_TEST_MESSAGE: Record<KeyTestResult, string> = {
  ok: "Key works",
  invalid: "Key not valid",
  unreachable: "Couldn't reach Claude right now. Check your internet and try again.",
};
