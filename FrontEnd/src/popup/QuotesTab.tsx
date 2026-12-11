import { useState } from "react";
import { MIN_QUOTE_PERIOD_MIN, isValidQuotePeriod, validateQuote } from "../lib/quotes";
import { defaultSettings } from "../lib/settings";
import { newId } from "../lib/time";
import type { Quote } from "../lib/types";
import { BackHeader, Button, Icon, Problems, ScreenBody, Section, inputClass } from "./ui";
import { useStored } from "./useStored";

// F3 "My quotes" screen (opened from Settings): add, edit and delete personal quotes (BR-18).
export function QuotesTab({ onBack }: { onBack: () => void }) {
  const [quotes, saveQuotes] = useStored("quotes", []);
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);

  const submit = async () => {
    const p = validateQuote(draft);
    setProblems(p);
    if (p.length) return;
    const text = draft.trim();
    const next: Quote[] = editingId ? quotes.map((q) => (q.id === editingId ? { ...q, text } : q)) : [...quotes, { id: newId(), text }];
    await saveQuotes(next);
    setDraft("");
    setEditingId(null);
  };

  return (
    <>
      <BackHeader title="My quotes" onBack={onBack} />
      <ScreenBody>
        <Section title={editingId ? "Edit quote" : "Add a quote"}>
          <label htmlFor="q-text" className="sr-only">Quote</label>
          <textarea id="q-text" rows={2} placeholder="Small steps every day add up to big changes." className={`${inputClass} h-auto py-2`} value={draft} onChange={(e) => setDraft(e.target.value)} />
          <Problems items={problems} />
          <div className="flex gap-2">
            <Button className="h-9" onClick={() => void submit()}>{editingId ? "Save" : "Add quote"}</Button>
            {editingId && (
              <Button className="h-9" variant="secondary" onClick={() => { setEditingId(null); setDraft(""); }}>Cancel</Button>
            )}
          </div>
        </Section>

        <ul className="flex flex-col gap-2">
          {quotes.length === 0 && <li className="text-sm text-muted">No quotes yet.</li>}
          {quotes.map((q) => (
            <li key={q.id} className="flex items-start gap-2.5 rounded-field bg-warm-bg px-3 py-2.5 text-[13px] leading-snug text-quote-ink">
              <Icon name="format_quote" fill className="text-[20px] text-warm" />
              <p className="flex-1">{q.text}</p>
              <button type="button" aria-label="Edit quote" onClick={() => { setEditingId(q.id); setDraft(q.text); }} className="grid h-7 w-7 place-items-center rounded-tile text-warm-ink hover:bg-white/60">
                <Icon name="edit" className="text-[18px]" />
              </button>
              <button type="button" aria-label="Delete quote" onClick={() => void saveQuotes(quotes.filter((x) => x.id !== q.id))} className="grid h-7 w-7 place-items-center rounded-tile text-error hover:bg-white/60">
                <Icon name="delete" className="text-[18px]" />
              </button>
            </li>
          ))}
        </ul>
      </ScreenBody>
    </>
  );
}

// RU-08 (user-set period, default 90, minimum 20). Shown as a row in Settings (design 1f).
export function QuotePeriodRow() {
  const [settings, saveSettings] = useStored("settings", defaultSettings("en"));
  const [period, setPeriod] = useState<number | null>(null);
  const [periodProblem, setPeriodProblem] = useState<string[]>([]);

  const savePeriod = async () => {
    const value = period ?? settings.quotePeriodMin;
    if (!isValidQuotePeriod(value)) {
      setPeriodProblem([`Use a whole number of minutes, ${MIN_QUOTE_PERIOD_MIN} or more.`]);
      return;
    }
    setPeriodProblem([]);
    await saveSettings({ ...settings, quotePeriodMin: value });
    setPeriod(null);
  };

  const changed = period !== null && period !== settings.quotePeriodMin;

  return (
    <div className="flex flex-col gap-1 border-b border-divider px-3.5 py-3 text-sm">
      <div className="flex items-center gap-2">
        <label htmlFor="q-period" className="flex-1 font-bold">Show a quote every</label>
        <input id="q-period" type="number" min={MIN_QUOTE_PERIOD_MIN} className="value-input" value={period ?? settings.quotePeriodMin} onChange={(e) => setPeriod(Number(e.target.value))} />
        <span className="font-extrabold">min</span>
        {changed && <Button className="h-8 px-3 text-xs" onClick={() => void savePeriod()}>Save</Button>}
      </div>
      <p className="text-xs text-muted">At least {MIN_QUOTE_PERIOD_MIN} minutes. Never during quiet hours.</p>
      <Problems items={periodProblem} />
    </div>
  );
}
