import { useEffect, useState } from "react";
import { KEY_PROBLEM_MESSAGE } from "../lib/aiNote";
import { KEY_BILLING_NOTE, KEY_HELP_URL, KEY_TEST_MESSAGE, deleteApiKey, maskKey, normalizeKey, readApiKey, saveApiKey, type KeyTestResult } from "../lib/apiKey";
import { normalizeName } from "../lib/greeting";
import { send } from "../lib/messages";
import { WEEKDAY_SHORT, validateQuietWindow } from "../lib/quietHours";
import { defaultSettings } from "../lib/settings";
import { newId } from "../lib/time";
import type { Lang, QuietWindow } from "../lib/types";
import { WATER_DISCLAIMER, isValidWeight, recommendGoal, validateWaterSettings } from "../lib/water";
import { Button, Field, Notice, Problems, Section, inputClass } from "./ui";
import { useStored } from "./useStored";

export function SettingsTab({ onReplayTour }: { onReplayTour: () => void }) {
  return (
    <div className="flex flex-col gap-3">
      <NameSettings />
      <ApiKeySettings />
      <LanguageSettings />
      <WaterSettingsForm />
      <QuietHoursSettings />
      <Section title="Guided tour">
        {/* BR-30: replay the tour at any time. */}
        <Button variant="secondary" onClick={onReplayTour}>Replay tour</Button>
      </Section>
    </div>
  );
}

// F6: enter, edit or clear a display name (BR-24, RU-17). Stored only on this device (BR-26).
export function NameSettings() {
  const [profile, saveProfile] = useStored("profile", { name: null });
  const [draft, setDraft] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const value = draft ?? profile.name ?? "";

  const save = async (raw: string) => {
    const res = normalizeName(raw);
    if (!res.ok) return setProblems([res.error]);
    setProblems([]);
    setDraft(null);
    await saveProfile({ name: res.name });
  };

  return (
    <Section title="Your name">
      <Field id="s-name" label="Display name (optional)" hint="1 to 30 characters. Stays on this device, never sent to the AI.">
        <input id="s-name" className={inputClass} value={value} onChange={(e) => setDraft(e.target.value)} />
      </Field>
      <Problems items={problems} />
      <div className="flex gap-2">
        <Button onClick={() => void save(value)}>Save</Button>
        <Button variant="secondary" onClick={() => void save("")}>Clear</Button>
      </div>
    </Section>
  );
}

// F8: paste, replace or delete the key (BR-31), test it (BR-32), help link + billing note (BR-34).
// RU-21: only ever shown masked; saved in chrome.storage.local only.
export function ApiKeySettings() {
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

  return (
    <Section title="AI notes (your own API key)">
      {keyStatus === "rejected" && <Notice tone="warn">{KEY_PROBLEM_MESSAGE}</Notice>}
      <p className="text-sm text-slate-800">{masked ? `Saved key: ${masked}` : "No key saved. Built-in notes are shown instead."}</p>
      <Field id="s-key" label={masked ? "Replace key" : "Paste your Claude API key"}>
        <input id="s-key" type="password" autoComplete="off" className={inputClass} value={draft} onChange={(e) => setDraft(e.target.value)} />
      </Field>
      <Problems items={problems} />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void save()} disabled={!draft.trim()}>{masked ? "Replace" : "Save"}</Button>
        <Button variant="secondary" onClick={() => void runTest()} disabled={!masked || test === "testing"}>Test key</Button>
        {masked && <Button variant="danger" onClick={() => void remove()}>Delete key</Button>}
      </div>
      {test === "testing" && <p className="text-sm text-slate-700" aria-live="polite">Testing…</p>}
      {test && test !== "testing" && (
        <Notice tone={test === "ok" ? "info" : "warn"}>{KEY_TEST_MESSAGE[test]}</Notice>
      )}
      <p className="text-xs text-slate-600">
        <a className="text-teal-800 underline" href={KEY_HELP_URL} target="_blank" rel="noreferrer">How to get a key</a> · {KEY_BILLING_NOTE}
      </p>
    </Section>
  );
}

// Q15 (new requirement): language of AI and built-in notes. Default follows Chrome (Q15b).
function LanguageSettings() {
  const [settings, saveSettings] = useStored("settings", defaultSettings("en"));
  return (
    <Section title="Note language">
      <Field id="s-lang" label="Language of the notes after a break">
        <select id="s-lang" className={inputClass} value={settings.language} onChange={(e) => void saveSettings({ ...settings, language: e.target.value as Lang })}>
          <option value="en">English</option>
          <option value="vi">Tiếng Việt (Vietnamese)</option>
        </select>
      </Field>
    </Section>
  );
}

// F1a / F1b: amount per drink and goal (BR-08), cheer-up message (BR-10), recommendation + disclaimer (BR-11, BR-12, RU-07).
export function WaterSettingsForm({ compact = false }: { compact?: boolean }) {
  const [settings, saveSettings] = useStored("settings", defaultSettings("en"));
  const [form, setForm] = useState(settings.water);
  const [weight, setWeight] = useState<string>(settings.water.weightKg?.toString() ?? "");
  const [suggested, setSuggested] = useState<number | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  useEffect(() => setForm(settings.water), [settings.water]);

  const weightKg = weight.trim() === "" ? null : Number(weight);

  const save = async (water = form) => {
    const next = { ...water, weightKg: isValidWeight(weightKg) ? weightKg : null };
    const p = validateWaterSettings(next);
    setProblems(p);
    if (p.length) return;
    await saveSettings({ ...settings, water: next });
    setSaved(true);
  };

  return (
    <Section title="Water">
      <Field id="w-goal" label="Daily goal (ml)">
        <input id="w-goal" type="number" min={1} className={inputClass} value={form.goalMl} onChange={(e) => { setSaved(false); setForm({ ...form, goalMl: Number(e.target.value) }); }} />
      </Field>
      <Field id="w-drink" label="Amount per drink (ml)">
        <input id="w-drink" type="number" min={1} className={inputClass} value={form.perDrinkMl} onChange={(e) => { setSaved(false); setForm({ ...form, perDrinkMl: Number(e.target.value) }); }} />
      </Field>
      {!compact && (
        <>
          <Field id="w-cheer" label="Your own cheer-up message (optional)" hint="Shown at 1/4, 1/3, 1/2 and the full goal when there is no AI note.">
            <input id="w-cheer" className={inputClass} value={form.cheerMessage} onChange={(e) => { setSaved(false); setForm({ ...form, cheerMessage: e.target.value }); }} />
          </Field>
          <Field id="w-weight" label="Body weight (kg), for a suggested goal" hint="Optional. Stays on this device.">
            <input id="w-weight" type="number" min={1} className={inputClass} value={weight} onChange={(e) => { setSuggested(null); setWeight(e.target.value); }} />
          </Field>
          <Button variant="secondary" disabled={!isValidWeight(weightKg)} onClick={() => isValidWeight(weightKg) && setSuggested(recommendGoal(weightKg))}>
            Recommend a goal
          </Button>
          {suggested !== null && (
            <div className="flex flex-col gap-1 rounded-md border border-slate-300 p-2">
              <p className="text-sm text-slate-900">Suggested daily goal: {suggested.toLocaleString("en-US")} ml (35 ml × {weightKg} kg)</p>
              <p className="text-xs text-slate-700">{WATER_DISCLAIMER}</p>
              <Button variant="secondary" onClick={() => { const w = { ...form, goalMl: suggested }; setForm(w); void save(w); }}>Use this goal</Button>
            </div>
          )}
        </>
      )}
      <Problems items={problems} />
      <Button onClick={() => void save()}>Save water settings</Button>
      {saved && <p className="text-xs text-teal-800" aria-live="polite">Saved.</p>}
    </Section>
  );
}

// F1: quiet hours (BR-06, RU-06). Several windows, every day or chosen weekdays (Q11a). No default (Q11).
function QuietHoursSettings() {
  const [settings, saveSettings] = useStored("settings", defaultSettings("en"));
  const [draft, setDraft] = useState<QuietWindow>({ id: "", start: "22:00", end: "07:00", days: "every" });
  const [problems, setProblems] = useState<string[]>([]);
  const windows = settings.quietWindows;

  const add = async () => {
    const p = validateQuietWindow(draft);
    setProblems(p);
    if (p.length) return;
    await saveSettings({ ...settings, quietWindows: [...windows, { ...draft, id: newId() }] });
  };
  const remove = (id: string) => saveSettings({ ...settings, quietWindows: windows.filter((w) => w.id !== id) });
  const toggleDay = (d: number) => {
    const days = draft.days === "every" ? [] : draft.days;
    setDraft({ ...draft, days: days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort() });
  };
  const describe = (w: QuietWindow) => `${w.start}–${w.end}, ${w.days === "every" ? "every day" : w.days.map((d) => WEEKDAY_SHORT[d]).join(", ")}`;

  return (
    <Section title="Quiet hours">
      <p className="text-xs text-slate-600">No reminders, notes or quotes during these times.</p>
      <ul className="flex flex-col gap-1">
        {windows.length === 0 && <li className="text-sm text-slate-700">No quiet hours set.</li>}
        {windows.map((w) => (
          <li key={w.id} className="flex items-center justify-between text-sm text-slate-900">
            {describe(w)}
            <Button variant="danger" className="px-2 py-0.5 text-xs" onClick={() => void remove(w.id)} aria-label={`Remove ${describe(w)}`}>Remove</Button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Field id="qh-start" label="From">
          <input id="qh-start" type="time" className={inputClass} value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} />
        </Field>
        <Field id="qh-end" label="To">
          <input id="qh-end" type="time" className={inputClass} value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} />
        </Field>
      </div>
      <fieldset className="flex flex-col gap-1 text-sm text-slate-800">
        <legend className="font-medium">Repeat</legend>
        <label className="flex items-center gap-1">
          <input type="radio" name="qh-repeat" checked={draft.days === "every"} onChange={() => setDraft({ ...draft, days: "every" })} /> Every day
        </label>
        <label className="flex items-center gap-1">
          <input type="radio" name="qh-repeat" checked={draft.days !== "every"} onChange={() => setDraft({ ...draft, days: [] })} /> Chosen days
        </label>
        {draft.days !== "every" && (
          <div className="flex flex-wrap gap-2">
            {WEEKDAY_SHORT.map((label, d) => (
              <label key={label} className="flex items-center gap-1">
                <input type="checkbox" checked={(draft.days as number[]).includes(d)} onChange={() => toggleDay(d)} /> {label}
              </label>
            ))}
          </div>
        )}
      </fieldset>
      <Problems items={problems} />
      <Button onClick={() => void add()}>Add quiet hours</Button>
    </Section>
  );
}
