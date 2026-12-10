import { afterEach, describe, expect, it, vi } from "vitest";
import { greeting, normalizeName } from "../src/lib/greeting";
import { TOUR_STEPS, nextStep, prevStep, shouldAutoStartTour } from "../src/lib/tour";
import { decideDue } from "../src/lib/scheduler";
import { defaultReminders } from "../src/lib/reminders";
import { KEY_HELP_URL, KEY_TEST_MESSAGE, deleteApiKey, maskKey, normalizeKey, saveApiKey } from "../src/lib/apiKey";
import { languageFromChrome } from "../src/lib/settings";

const at = (h: number, m = 0) => new Date(2026, 11, 11, h, m);

describe("F6 greeting", () => {
  it("RU-16 greeting changes with local time", () => {
    expect(greeting("Evelyn", at(5))).toBe("Good morning, Evelyn");
    expect(greeting("Evelyn", at(11, 59))).toBe("Good morning, Evelyn");
    expect(greeting("Evelyn", at(12))).toBe("Good afternoon, Evelyn");
    expect(greeting("Evelyn", at(17, 59))).toBe("Good afternoon, Evelyn");
    expect(greeting("Evelyn", at(18))).toBe("Good evening, Evelyn");
    expect(greeting("Evelyn", at(4, 59))).toBe("Good evening, Evelyn");
  });

  it("RU-16 with no name saved it says Hello there", () => {
    expect(greeting(null, at(9))).toBe("Hello there");
  });

  it("RU-17 a name is 1 to 30 characters with outer spaces removed; empty clears it", () => {
    expect(normalizeName("  Evelyn  ")).toEqual({ ok: true, name: "Evelyn" });
    expect(normalizeName("x".repeat(30))).toEqual({ ok: true, name: "x".repeat(30) });
    expect(normalizeName("x".repeat(31)).ok).toBe(false);
    expect(normalizeName("   ")).toEqual({ ok: true, name: null });
  });
});

describe("F7 guided tour", () => {
  it("RU-18 the tour has at most 5 steps, in the BRD order", () => {
    expect(TOUR_STEPS.length).toBeLessThanOrEqual(5);
    expect(TOUR_STEPS.map((s) => s.id)).toEqual(["name", "reminders", "water", "ai", "extras"]);
  });

  it("RU-19 the tour starts by itself only until it is finished or skipped", () => {
    expect(shouldAutoStartTour(undefined)).toBe(true);
    expect(shouldAutoStartTour({ completed: false })).toBe(true);
    expect(shouldAutoStartTour({ completed: true })).toBe(false);
  });

  it("BR-29 back and next stay inside the steps", () => {
    expect(prevStep(0)).toBe(0);
    expect(nextStep(4)).toBe(4);
    expect(nextStep(1)).toBe(2);
  });

  it("RU-20 no reminders fire while the tour is open", () => {
    const reminder = { ...defaultReminders()[0], enabled: true };
    const d = decideDue({ reminder, now: at(9).getTime(), quietWindows: [], slots: [], tourOpen: true, hasOpenOccurrence: false });
    expect(d.kind).toBe("tour");
  });
});

describe("F8 your own API key", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("RU-21 the key is shown masked", () => {
    expect(maskKey("sk-fake-for-tests-a1b2")).toBe("sk-...a1b2");
    expect(maskKey("short")).toBe("••••");
  });

  it("RU-21 the key is saved only in local storage, never in sync", async () => {
    const local = { set: vi.fn(async () => {}), remove: vi.fn(async () => {}), get: vi.fn(async () => ({})) };
    const sync = { set: vi.fn(async () => {}), remove: vi.fn(async () => {}), get: vi.fn(async () => ({})) };
    vi.stubGlobal("chrome", { storage: { local, sync } });
    await saveApiKey("fake-key-for-tests");
    expect(local.set).toHaveBeenCalledWith({ apiKey: "fake-key-for-tests", keyStatus: "unknown" });
    await deleteApiKey();
    expect(local.remove).toHaveBeenCalledWith("apiKey");
    expect(sync.set).not.toHaveBeenCalled();
    expect(sync.remove).not.toHaveBeenCalled();
  });

  it("BR-31 a pasted key is trimmed; keys with spaces inside are refused", () => {
    expect(normalizeKey("  sk-abc123  ")).toBe("sk-abc123");
    expect(normalizeKey("sk abc")).toBeNull();
    expect(normalizeKey("   ")).toBeNull();
  });

  it("BR-32 / BR-34 clear test messages and an HTTPS help link", () => {
    expect(KEY_TEST_MESSAGE.ok).toBe("Key works");
    expect(KEY_TEST_MESSAGE.invalid).toBe("Key not valid");
    expect(KEY_HELP_URL.startsWith("https://")).toBe(true);
  });

  it("Q15b the note language starts as Chrome's language", () => {
    expect(languageFromChrome("vi")).toBe("vi");
    expect(languageFromChrome("vi-VN")).toBe("vi");
    expect(languageFromChrome("en-US")).toBe("en");
    expect(languageFromChrome("fr")).toBe("en");
  });
});
