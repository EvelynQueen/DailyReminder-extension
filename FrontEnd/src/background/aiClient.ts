import Anthropic from "@anthropic-ai/sdk";
import { AI_MODEL, AI_TIMEOUT_MS, type ModelResult } from "../lib/aiNote";
import type { KeyTestResult } from "../lib/apiKey";

// F4 / F8: calls Claude directly from the extension with the USER'S OWN key (no shared server).
// RU-21: the key is only sent to api.anthropic.com over HTTPS; it is never logged or put in error text.
// dangerouslyAllowBrowser adds the header Anthropic requires for calls from a browser extension.
function clientFor(apiKey: string, timeout: number): Anthropic {
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 0, timeout });
}

function isKeyRejected(err: unknown): boolean {
  return err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError;
}

// BR-13 / NFR-03: one short note. maxRetries 0 + 3-second timeout keeps us inside the NFR-03 limit.
export async function callModel(prompt: { system: string; user: string }, apiKey: string): Promise<ModelResult> {
  try {
    const res = await clientFor(apiKey, AI_TIMEOUT_MS).messages.create({
      model: AI_MODEL,
      max_tokens: 1000,
      system: prompt.system,
      messages: [{ role: "user", content: prompt.user }],
      output_config: { effort: "low" },
    });
    if (res.stop_reason === "refusal") return { ok: false, reason: "refused" };
    const text = res.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join(" ")
      .trim();
    return text ? { ok: true, text } : { ok: false, reason: "error" };
  } catch (err) {
    if (isKeyRejected(err)) return { ok: false, reason: "key_rejected" }; // RU-22
    if (err instanceof Anthropic.APIConnectionTimeoutError) return { ok: false, reason: "timeout" }; // RU-12
    return { ok: false, reason: "error" };
  }
}

// BR-32 / Q23: test a key with the free "list models" call (no tokens used, not counted in the 20/day cap).
export async function testKey(apiKey: string): Promise<KeyTestResult> {
  try {
    await clientFor(apiKey, 10_000).models.list({ limit: 1 });
    return "ok";
  } catch (err) {
    return isKeyRejected(err) ? "invalid" : "unreachable";
  }
}
