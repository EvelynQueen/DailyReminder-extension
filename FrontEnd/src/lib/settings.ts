import { defaultWaterSettings } from "./water";
import { DEFAULT_QUOTE_PERIOD_MIN } from "./quotes";
import type { Lang, Settings } from "./types";

// Q15b: the note language starts as Chrome's language (Vietnamese if Chrome is Vietnamese, else English).
export function languageFromChrome(uiLanguage: string): Lang {
  return uiLanguage.toLowerCase().startsWith("vi") ? "vi" : "en";
}

// Q11: quiet hours have no default. Q12: water 2,000 ml / 250 ml. Q28: quotes every 90 min.
export function defaultSettings(language: Lang): Settings {
  return { language, quietWindows: [], water: defaultWaterSettings(), quotePeriodMin: DEFAULT_QUOTE_PERIOD_MIN };
}
