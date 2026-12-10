import { dayPeriod } from "./time";

// RU-17: a name is 1 to 30 characters; spaces at the start and end are removed.
export const NAME_MAX = 30;

/** BR-24: an empty name clears it (the name is optional). */
export function normalizeName(raw: string): { ok: true; name: string | null } | { ok: false; error: string } {
  const name = raw.normalize("NFC").trim();
  if (name.length === 0) return { ok: true, name: null };
  if ([...name].length > NAME_MAX) return { ok: false, error: `Use ${NAME_MAX} characters or fewer.` };
  return { ok: true, name };
}

// RU-16: greeting by local time; "Hello there" when no name is saved.
export function greeting(name: string | null, now: Date): string {
  if (!name) return "Hello there";
  const period = dayPeriod(now);
  const word = period === "morning" ? "Good morning" : period === "afternoon" ? "Good afternoon" : "Good evening";
  return `${word}, ${name}`;
}
