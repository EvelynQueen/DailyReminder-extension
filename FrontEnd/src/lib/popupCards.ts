import { MINUTE_MS } from "./time";
import type { PopupCard } from "./types";

// F14 centred pop-up window (BR-57 to BR-59, RU-38, RU-39).

// RU-39: task break suggestion and quote cards close by themselves after 5 minutes.
export const AUTO_CLOSE_MS = 5 * MINUTE_MS;

// BR-57: window size.
export const POPUP_WIDTH = 400;
export const POPUP_HEIGHT = 560;

// BR-58 / RU-39: a new item is added as a card to the same window (same id = replaced, not doubled).
export function addCard(cards: PopupCard[], card: PopupCard): PopupCard[] {
  return [...cards.filter((c) => c.id !== card.id), card];
}

export function removeCard(cards: PopupCard[], id: string): PopupCard[] {
  return cards.filter((c) => c.id !== id);
}

/** RU-39: does this card close by itself? (suggestion and quote cards) */
export function autoCloses(card: PopupCard): boolean {
  return card.kind === "suggestion" || card.kind === "quote";
}

// RU-39: remove suggestion and quote cards that have been open for 5 minutes.
// Break reminder and mood cards are removed by their own timers (RU-03, RU-27).
export function expireCards(cards: PopupCard[], now: number): PopupCard[] {
  return cards.filter((c) => !autoCloses(c) || now - c.addedAt < AUTO_CLOSE_MS);
}

/** RU-39: when the next suggestion or quote card should close, or null. */
export function nextExpiry(cards: PopupCard[]): number | null {
  const times = cards.filter(autoCloses).map((c) => c.addedAt + AUTO_CLOSE_MS);
  return times.length ? Math.min(...times) : null;
}

// RU-38: closing the window with X = Skip for every break reminder still waiting in it.
// Mood check-ins stay rateable (RU-27); suggestions and quotes just close.
export function remindersToSkipOnClose(cards: PopupCard[]): string[] {
  return cards.flatMap((c) => (c.kind === "reminder" ? [c.occurrenceId] : []));
}

/**
 * BR-57 / NFR-05: open the window at the centred position. If Chrome refuses that position
 * (e.g. the screen layout changed while the display was asleep), open it again without a position
 * and let Chrome place it, so the reminder still appears. With no position to try, a failure is passed on.
 */
export async function openWithFallback<W>(
  open: (pos: { left?: number; top?: number }) => Promise<W>,
  pos: { left?: number; top?: number },
): Promise<W> {
  if (pos.left === undefined && pos.top === undefined) return open({});
  try {
    return await open(pos);
  } catch {
    return open({});
  }
}

// BR-57 / RU-38: place the window in the middle of the current Chrome window.
export function centredBounds(
  chromeWindow: { left?: number; top?: number; width?: number; height?: number } | null,
  width = POPUP_WIDTH,
  height = POPUP_HEIGHT,
): { left: number; top: number } | null {
  if (!chromeWindow || chromeWindow.width === undefined || chromeWindow.height === undefined) return null;
  return {
    left: Math.round((chromeWindow.left ?? 0) + (chromeWindow.width - width) / 2),
    top: Math.round((chromeWindow.top ?? 0) + Math.max(0, (chromeWindow.height - height) / 2)),
  };
}
