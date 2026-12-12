import { describe, expect, it } from "vitest";
import {
  AUTO_CLOSE_MS,
  POPUP_HEIGHT,
  POPUP_WIDTH,
  addCard,
  autoCloses,
  centredBounds,
  expireCards,
  nextExpiry,
  openWithFallback,
  remindersToSkipOnClose,
  removeCard,
} from "../src/lib/popupCards";
import type { PopupCard } from "../src/lib/types";

const M = 60_000;
const t0 = new Date(2026, 11, 11, 10, 0).getTime();
const reminder = (occ: string, addedAt = t0): PopupCard => ({ kind: "reminder", id: `occ:${occ}`, occurrenceId: occ, addedAt });
const mood = (index: number, addedAt = t0): PopupCard => ({ kind: "mood", id: `mood:${index}`, index, addedAt });
const quote = (addedAt = t0): PopupCard => ({ kind: "quote", id: `quote:${addedAt}`, text: "Small steps", addedAt });
const suggestion = (addedAt = t0): PopupCard => ({ kind: "suggestion", id: "task:a", taskTitle: "Report", addedAt });

describe("F14 centred pop-up window", () => {
  it("BR-57 / RU-38 the window is placed in the middle of the current Chrome window", () => {
    expect(centredBounds({ left: 100, top: 50, width: 1400, height: 900 }, 400, 560)).toEqual({ left: 600, top: 220 });
    expect(centredBounds({ left: 0, top: 0, width: 1000, height: 400 }, 400, 560)).toEqual({ left: 300, top: 0 }); // never above the window
    expect(centredBounds(null)).toBeNull();
    expect([POPUP_WIDTH, POPUP_HEIGHT]).toEqual([400, 560]);
  });

  it("BR-58 / RU-39 several items are stacked as cards in one window, in arrival order, never doubled", () => {
    let cards = addCard([], reminder("a"));
    cards = addCard(cards, mood(1));
    cards = addCard(cards, quote());
    expect(cards.map((c) => c.kind)).toEqual(["reminder", "mood", "quote"]);
    expect(addCard(cards, reminder("a", t0 + M)).filter((c) => c.id === "occ:a")).toHaveLength(1);
  });

  it("BR-58 each card is answered on its own", () => {
    const cards = removeCard([reminder("a"), reminder("b")], "occ:a");
    expect(cards.map((c) => c.id)).toEqual(["occ:b"]);
  });

  it("BR-59 / RU-39 suggestion and quote cards close by themselves after 5 minutes; others don't", () => {
    expect(AUTO_CLOSE_MS).toBe(5 * M);
    expect(autoCloses(quote())).toBe(true);
    expect(autoCloses(suggestion())).toBe(true);
    expect(autoCloses(reminder("a"))).toBe(false);
    const cards = [reminder("a"), mood(0), quote(), suggestion(t0 + 2 * M)];
    expect(expireCards(cards, t0 + 5 * M).map((c) => c.kind)).toEqual(["reminder", "mood", "suggestion"]);
    expect(nextExpiry(cards)).toBe(t0 + 5 * M);
    expect(nextExpiry([reminder("a")])).toBeNull();
  });

  it("RU-38 closing the window with X skips every break reminder still in it; mood, quote and suggestion cards are not skipped", () => {
    expect(remindersToSkipOnClose([reminder("a"), mood(2), quote(), reminder("b")])).toEqual(["a", "b"]);
    expect(remindersToSkipOnClose([mood(0)])).toEqual([]);
  });

  describe("BR-57 / NFR-05 opening the window when Chrome refuses the centred position", () => {
    type Pos = { left?: number; top?: number };

    it("BR-57 uses the centred position when Chrome accepts it", async () => {
      const tried: Pos[] = [];
      const win = await openWithFallback(async (p) => (tried.push(p), "window"), { left: 100, top: 50 });
      expect(win).toBe("window");
      expect(tried).toEqual([{ left: 100, top: 50 }]);
    });

    it("NFR-05 opens the window without a position when Chrome refuses the centred one (display was asleep)", async () => {
      const tried: Pos[] = [];
      const open = async (p: Pos) => {
        tried.push(p);
        if (p.left !== undefined) throw new Error("Invalid value for bounds. Bounds must be at least 50% within visible screen space.");
        return "window";
      };
      expect(await openWithFallback(open, { left: 3000, top: 50 })).toBe("window");
      expect(tried).toEqual([{ left: 3000, top: 50 }, {}]);
    });

    it("BR-57 with no centred position, it opens once without a position", async () => {
      const tried: Pos[] = [];
      await openWithFallback(async (p) => (tried.push(p), "window"), {});
      expect(tried).toEqual([{}]);
    });

    it("NFR-05 if the window still cannot open, the error is passed on (the Missed timer is already set, RU-03)", async () => {
      const open = async () => {
        throw new Error("no window");
      };
      await expect(openWithFallback(open, { left: 10, top: 10 })).rejects.toThrow("no window");
    });
  });
});
