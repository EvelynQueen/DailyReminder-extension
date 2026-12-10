import { MINUTE_MS } from "./time";
import type { Quote, QuoteState } from "./types";

// RU-08 (as changed by Evelyn, Q28a): the user picks how often a quote shows.
// Default 90 minutes, never less than 20 minutes. NOTE: the BRD still says 90 minutes; Evelyn will update RU-08.
export const DEFAULT_QUOTE_PERIOD_MIN = 90;
export const MIN_QUOTE_PERIOD_MIN = 20;

export function isValidQuotePeriod(min: number): boolean {
  return Number.isInteger(min) && min >= MIN_QUOTE_PERIOD_MIN;
}

// RU-08: at most one quote per period.
export function canShowQuote(lastShownAt: number | null, now: number, periodMin: number): boolean {
  return lastShownAt === null || now - lastShownAt >= periodMin * MINUTE_MS;
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// RU-09: random order, no repeat until every quote has been shown once; then the cycle starts again.
export function pickNextQuote(state: QuoteState, quotes: Quote[], random: () => number): { quote: Quote | null; state: QuoteState } {
  if (quotes.length === 0) return { quote: null, state: { ...state, bag: [] } };
  const ids = new Set(quotes.map((q) => q.id));
  let bag = state.bag.filter((id) => ids.has(id));
  if (bag.length === 0) bag = shuffle([...ids], random);
  const [nextId, ...rest] = bag;
  return { quote: quotes.find((q) => q.id === nextId) ?? null, state: { ...state, bag: rest } };
}

// BR-18: a quote needs some text.
export function validateQuote(text: string): string[] {
  return text.trim() ? [] : ["Type a quote first."];
}
