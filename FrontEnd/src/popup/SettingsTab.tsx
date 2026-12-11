import { useEffect, useState, type ReactNode } from "react";
import { KEY_PROBLEM_MESSAGE } from "../lib/aiNote";
import { KEY_BILLING_NOTE, KEY_HELP_URL, KEY_TEST_MESSAGE, deleteApiKey, maskKey, normalizeKey, readApiKey, saveApiKey, type KeyTestResult } from "../lib/apiKey";
import { normalizeName } from "../lib/greeting";
import { send } from "../lib/messages";
import { MOOD_NOTE, validateMoodTimes } from "../lib/mood";
import { defaultSettings, moodTimesOf } from "../lib/settings";
import type { Lang } from "../lib/types";
import { WATER_DISCLAIMER, isValidHeight, isValidWeight, recommendGoal, validateWaterSettings } from "../lib/water";
import { QuotePeriodRow } from "./QuotesTab";
import { BackHeader, Button, GroupLabel, Icon, Problems, ScreenBody, inputClass } from "./ui";
import { useStored } from "./useStored";

const card = "flex flex-col rounded-row bg-surface shadow-line";
const row = "flex items-center gap-2 px-3.5 py-3 text-sm";

// Design 1f "Settings". Quiet hours now live on the Breaks screen; My quotes opens its own screen.
export function SettingsTab({ onReplayTour, onBack, onOpenQuotes }: { onReplayTour: () => void; onBack: () => void; onOpenQuotes: () => void }) {
  const [quotes] = useStored("quotes", []);
  return (
    <>
      <BackHeader title="Settings" onBack={onBack} />
      <ScreenBody>
        <GroupLabel>You</GroupLabel>
        <NameSettings />

        <GroupLabel>AI notes</GroupLabel>
        <ApiKeySettings>
          <LanguageSettings />
        </ApiKeySettings>

        <GroupLabel>Water</GroupLabel>
        <WaterSettingsForm />

        <GroupLabel>Mood check-ins</GroupLabel>
        <MoodTimesSettings />

        <GroupLabel>Quotes</GroupLabel>
        <div className={card}>
          <QuotePeriodRow />
          <button type="button" onClick={onOpenQuotes} className={`${row} text-left`}>
            <span className="flex-1 font-bold">My quotes</span>
            <span className="font-bold text-muted">{quotes.length}</span>
            <Icon name="chevron_right" className="text-[20px] text-subtle" />
          </button>
        </div>

        {/* BR-30: replay the tour at any time. */}
        <Button variant="outline" className="mt-1.5 h-11 rounded-field" onClick={onReplayTour}>
          <Icon name="replay" className="text-[20px]" />
          Replay tour
        </Button>
      </ScreenBody>
    </>
  );
}

// BR-41: the 3 mood check-in times (default 09:00, 14:00, 20:00), in order and all different.
function MoodTimesSettings() {
  const [settings, saveSettings] = useStored("settings", defaultSettings("en"));
  const saved = moodTimesOf(settings);
  const [draft, setDraft] = useState<string[] | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const times = draft ?? saved;
  const labels = ["First", "Second", "Third"];

  const save = async () => {
    const p = validateMoodTimes(times);
    setProblems(p);
    if (p.length) return;
    await saveSettings({ ...settings, moodTimes: [times[0], times[1], times[2]] });
    setDraft(null);
    setDone(true);
  };

  return (
    <div className={card}>
      {times.map((t, i) => (
        <label key={labels[i]} className={`${row} border-b border-divider`}>
          <span className="flex-1 font-bold">{labels[i]} check-in</span>
          <input
            type="time"
            className="value-input w-[6.5em]"
            value={t}
            onChange={(e) => {
              setDone(false);
              setDraft(times.map((x, j) => (j === i ? e.target.value : x)));
            }}
          />
        </label>
      ))}
      <div className="flex items-center gap-2 px-3.5 py-2.5">
        <Button className="h-9" disabled={draft === null} onClick={() => void save()}>Save times</Button>
        {done && <span className="flex items-center gap-1 text-xs font-bold text-good" aria-live="polite"><Icon name="check_circle" fill className="text-[16px]" />Saved</span>}
      </div>
      {problems.length > 0 && <div className="px-3.5 pb-3"><Problems items={problems} /></div>}
      <p className="px-3.5 pb-3 text-xs text-muted">{MOOD_NOTE}</p>
    </div>
  );
}

// F6: enter, edit or clear a display name (BR-24, RU-17). Stored only on this device (BR-26).
// variant "row" = Settings row with an edit button (design 1f); "tour" = big input (design 1g).
export function NameSettings({ variant = "row" }: { variant?: "row" | "tour" }) {
  const [profile, saveProfile] = useStored("profile", { name: null });
  const [draft, setDraft] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [editing, setEditing] = useState(false);
  const value = draft ?? profile.name ?? "";

  const save = async (raw: string) => {
    const res = normalizeName(raw);
    if (!res.ok) return setProblems([res.error]);
    setProblems([]);
    setDraft(null);
    setEditing(false);
    await saveProfile({ name: res.name });
  };

  if (variant === "tour") {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex gap-2">
          <label htmlFor="s-name" className="sr-only">Your name (optional)</label>
          <input
            id="s-name"
            placeholder="Your name"
            className="h-12 min-w-0 flex-1 rounded-field border-2 border-sky bg-surface px-4 text-base font-semibold text-ink"
            value={value}
            onChange={(e) => setDraft(e.target.value)}
          />
          <Button variant="secondary" className="h-12 rounded-field" onClick={() => void save(value)}>Save</Button>
        </div>
        {profile.name && draft === null && <p className="text-xs font-bold text-good">Saved: {profile.name}</p>}
        <Problems items={problems} />
      </div>
    );
  }

  return (
    <div className={card}>
      {editing ? (
        <div className="flex flex-col gap-2 p-3.5">
          <label htmlFor="s-name" className="text-xs font-bold text-muted">Your name (optional, 1 to 30 characters)</label>
          <input id="s-name" className={inputClass} value={value} onChange={(e) => setDraft(e.target.value)} />
          <p className="text-xs text-muted">Stays on this device, never sent to the AI.</p>
          <Problems items={problems} />
          <div className="flex gap-2">
            <Button className="h-9" onClick={() => void save(value)}>Save</Button>
            <Button className="h-9" variant="secondary" onClick={() => void save("")}>Clear</Button>
            <Button className="h-9" variant="secondary" onClick={() => { setDraft(null); setProblems([]); setEditing(false); }}>Cancel</Button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setEditing(true)} aria-label="Edit your name" className={`${row} text-left`}>
          <span className="flex-1 font-bold">Your name</span>
          <span className={profile.name ? "font-extrabold" : "font-bold text-muted"}>{profile.name ?? "Not set"}</span>
          <Icon name="edit" className="text-[18px] text-subtle" />
        </button>
      )}
    </div>
  );
}

// F8: paste, replace or delete the key (BR-31), test it (BR-32), help link + billing note (BR-34).
// RU-21: only ever shown masked; saved in chrome.storage.local only.
export function ApiKeySettings({ children }: { children?: ReactNode }) {
  const [keyStatus] = useStored("keyStatus", "none");
  const [masked, setMasked] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const [test, setTest] = useState<KeyTestResult | "testing" | null>(null);

  const refresh = () => readApiKey().then((k) => setMasked(k ? maskKey(k) : null));
  useEffect(() => void refresh(), [keyStatus]);

  const save = async () => {
    const key = normalizeKey(draft);
    if (!key) return setProblems(["Paste a key without spaces."]);
    setProblems([]);
    setDraft("");
    setTest(null);
    await saveApiKey(key);
    await refresh();
  };

  const remove = async () => {
    await deleteApiKey();
    setTest(null);
    await refresh();
  };

  const runTest = async () => {
    setTest("testing");
    const reply = await send({ type: "testKey" });
    setTest(reply?.result ?? "unreachable");
  };

  const status =
    test && test !== "testing"
      ? { ok: test === "ok", text: KEY_TEST_MESSAGE[test] }
      : keyStatus === "rejected"
        ? { ok: false, text: KEY_PROBLEM_MESSAGE }
        : null;

  return (
    <div className="flex flex-col gap-2.5 rounded-row bg-surface p-3.5 shadow-line">
      <div className="flex gap-2">
        <div className="flex h-10 min-w-0 flex-1 items-center rounded-tile bg-field px-3 font-mono text-sm font-semibold text-ink-2">
          <span className="truncate">{masked ?? "No key saved"}</span>
        </div>
        <Button className="h-10 rounded-tile px-3.5 text-[13px]" onClick={() => void runTest()} disabled={!masked || test === "testing"}>
          Test
        </Button>
      </div>
      {!masked && <p className="text-xs text-muted">Without a key, built-in notes are shown instead.</p>}
      {test === "testing" && <p className="text-[13px] font-bold text-muted" aria-live="polite">Testing…</p>}
      {status && (
        <p role={status.ok ? "status" : "alert"} className={`flex items-center gap-1.5 text-[13px] font-extrabold ${status.ok ? "text-good" : "text-error"}`}>
          <Icon name={status.ok ? "check_circle" : "error"} fill className="text-[18px]" />
          {status.text}
        </p>
      )}

      <div className="flex gap-2">
        <label htmlFor="s-key" className="sr-only">{masked ? "Replace key" : "Paste your Claude API key"}</label>
        <input
          id="s-key"
          type="password"
          autoComplete="off"
          placeholder={masked ? "Paste a new key to replace it" : "Paste your Claude API key"}
          className="h-10 min-w-0 flex-1 rounded-tile border-2 border-outline bg-surface px-3 text-sm text-ink"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <Button variant="secondary" className="h-10 rounded-tile px-3.5 text-[13px]" onClick={() => void save()} disabled={!draft.trim()}>
          {masked ? "Replace" : "Save"}
        </Button>
      </div>
      <Problems items={problems} />

      <p className="text-xs leading-relaxed text-muted">
        {KEY_BILLING_NOTE}{" "}
        <a className="font-bold text-deep hover:underline" href={KEY_HELP_URL} target="_blank" rel="noreferrer">How to get a key</a>
      </p>
      {masked && (
        <button type="button" onClick={() => void remove()} className="self-start text-xs font-extrabold text-error hover:underline">
          Delete key
        </button>
      )}
      {children}
    </div>
  );
}

// BR-35: language of AI and built-in notes. Default follows Chrome.
function LanguageSettings() {
  const [settings, saveSettings] = useStored("settings", defaultSettings("en"));
  const options: { value: Lang; label: string }[] = [
    { value: "en", label: "English" },
    { value: "vi", label: "Tiếng Việt" },
  ];
  return (
    <div className="flex items-center gap-2.5 border-t border-divider pt-2.5">
      <span id="lang-label" className="flex-1 text-sm font-bold">Note language</span>
      <div role="group" aria-labelledby="lang-label" className="flex gap-0.5 rounded-pill bg-tint p-[3px]">
        {options.map((o) => {
          const on = settings.language === o.value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => void saveSettings({ ...settings, language: o.value })}
              className={`h-[30px] rounded-pill px-3 text-xs font-extrabold ${on ? "bg-surface text-ink" : "text-muted"}`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// F1a / F1b: amount per drink and goal (BR-08), cheer-up message (BR-10), recommendation + disclaimer (BR-11, BR-12, RU-07).
export function WaterSettingsForm({ compact = false }: { compact?: boolean }) {
  const [settings, saveSettings] = useStored("settings", defaultSettings("en"));
  const [form, setForm] = useState(settings.water);
  const [weight, setWeight] = useState<string>(settings.water.weightKg?.toString() ?? "");
  const [height, setHeight] = useState<string>(settings.water.heightCm?.toString() ?? "");
  const [suggested, setSuggested] = useState<number | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  useEffect(() => setForm(settings.water), [settings.water]);

  const weightKg = weight.trim() === "" ? null : Number(weight);
  const heightCm = height.trim() === "" ? null : Number(height);
  // BR-11 (v0.9): Recommend works only once both weight and height are entered.
  const canRecommend = isValidWeight(weightKg) && isValidHeight(heightCm);

  const save = async (water = form) => {
    const next = { ...water, weightKg: isValidWeight(weightKg) ? weightKg : null, heightCm: isValidHeight(heightCm) ? heightCm : null };
    const p = validateWaterSettings(next);
    setProblems(p);
    if (p.length) return;
    await saveSettings({ ...settings, water: next });
    setSaved(true);
  };

  return (
    <div className={card}>
      <label className={`${row} border-b border-divider`}>
        <span className="flex-1 font-bold">Daily goal</span>
        <input type="number" min={1} className="value-input" value={form.goalMl} onChange={(e) => { setSaved(false); setForm({ ...form, goalMl: Number(e.target.value) }); }} />
        <span className="font-extrabold">ml</span>
      </label>
      <label className={`${row} border-b border-divider`}>
        <span className="flex-1 font-bold">Per drink</span>
        <input type="number" min={1} className="value-input" value={form.perDrinkMl} onChange={(e) => { setSaved(false); setForm({ ...form, perDrinkMl: Number(e.target.value) }); }} />
        <span className="font-extrabold">ml</span>
      </label>
      {!compact && (
        <>
          <label className="flex flex-col gap-1 border-b border-divider px-3.5 py-3 text-sm">
            <span className="font-bold">Cheer-up message <span className="font-normal text-muted">(optional)</span></span>
            <input className="h-9 rounded-tile bg-field px-3 text-sm text-ink" value={form.cheerMessage} onChange={(e) => { setSaved(false); setForm({ ...form, cheerMessage: e.target.value }); }} />
            <span className="text-xs text-muted">Shown at ¼, ⅓, ½ and the full goal when there is no AI note.</span>
          </label>
          <div className="flex items-center gap-2 px-3.5 py-2.5 text-sm">
            <label htmlFor="w-weight" className="flex-1 font-bold">
              Weight <span className="font-normal text-muted">(optional)</span>
            </label>
            <input id="w-weight" type="number" min={1} placeholder="—" className="value-input w-[3.5em]" value={weight} onChange={(e) => { setSuggested(null); setWeight(e.target.value); }} />
            <span className="font-bold text-subtle">kg</span>
          </div>
          <div className="flex items-center gap-2 border-t border-divider px-3.5 py-2.5 text-sm">
            <label htmlFor="w-height" className="flex-1 font-bold">
              Height <span className="font-normal text-muted">(optional)</span>
            </label>
            <input id="w-height" type="number" min={1} placeholder="—" className="value-input w-[3.5em]" value={height} onChange={(e) => { setSuggested(null); setHeight(e.target.value); }} />
            <span className="font-bold text-subtle">cm</span>
            <button
              type="button"
              disabled={!canRecommend}
              title={canRecommend ? undefined : "Enter weight and height first"}
              onClick={() => isValidWeight(weightKg) && isValidHeight(heightCm) && setSuggested(recommendGoal(weightKg, heightCm))}
              className="h-8 rounded-[10px] bg-tint px-2.5 text-xs font-extrabold text-deep disabled:cursor-not-allowed disabled:bg-q4 disabled:text-subtle"
            >
              Recommend
            </button>
          </div>
          {suggested !== null && (
            <div className="mx-3.5 mb-3 flex flex-col gap-1.5 rounded-tile bg-field p-3">
              <p className="text-sm font-bold">Suggested daily goal: {suggested.toLocaleString("en-US")} ml</p>
              <p className="text-xs text-ink-2">Body surface area method: 1,500 ml × √({heightCm} cm × {weightKg} kg ÷ 3600)</p>
              <p className="text-xs text-muted">{WATER_DISCLAIMER}</p>
              <Button variant="secondary" className="h-9 self-start" onClick={() => { const w = { ...form, goalMl: suggested }; setForm(w); void save(w); }}>
                Use this goal
              </Button>
            </div>
          )}
        </>
      )}
      <div className="flex items-center gap-2 border-t border-divider px-3.5 py-2.5">
        <Button className="h-9" onClick={() => void save()}>Save water settings</Button>
        {saved && <span className="flex items-center gap-1 text-xs font-bold text-good" aria-live="polite"><Icon name="check_circle" fill className="text-[16px]" />Saved</span>}
      </div>
      {problems.length > 0 && <div className="px-3.5 pb-3"><Problems items={problems} /></div>}
    </div>
  );
}
