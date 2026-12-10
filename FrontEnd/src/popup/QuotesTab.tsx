import { useState } from "react";
import { MIN_QUOTE_PERIOD_MIN, isValidQuotePeriod, validateQuote } from "../lib/quotes";
import { defaultSettings } from "../lib/settings";
import { newId } from "../lib/time";
import type { Quote } from "../lib/types";
import { Button, Field, Problems, Section, inputClass } from "./ui";
import { useStored } from "./useStored";

// F3: add, edit and delete personal quotes (BR-18). How often one shows (RU-08 as changed in Q28a).
export function QuotesTab() {
  const [quotes, saveQuotes] = useStored("quotes", []);
  const [settings, saveSettings] = useStored("settings", defaultSettings("en"));
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [period, setPeriod] = useState<number | null>(null);
  const [periodProblem, setPeriodProblem] = useState<string[]>([]);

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

  const savePeriod = async () => {
    const value = period ?? settings.quotePeriodMin;
    if (!isValidQuotePeriod(value)) {
      setPeriodProblem([`Use a whole number of minutes, ${MIN_QUOTE_PERIOD_MIN} or more.`]);
      return;
    }
    setPeriodProblem([]);
    await saveSettings({ ...settings, quotePeriodMin: value });
  };

  return (
    <div className="flex flex-col gap-3">
      <Section title={editingId ? "Edit quote" : "Add a quote"}>
        <Field id="q-text" label="Quote">
          <textarea id="q-text" rows={2} className={inputClass} value={draft} onChange={(e) => setDraft(e.target.value)} />
        </Field>
        <Problems items={problems} />
        <div className="flex gap-2">
          <Button onClick={() => void submit()}>{editingId ? "Save" : "Add quote"}</Button>
          {editingId && (
            <Button variant="secondary" onClick={() => { setEditingId(null); setDraft(""); }}>Cancel</Button>
          )}
        </div>
      </Section>

      <ul className="flex flex-col gap-2">
        {quotes.length === 0 && <li className="text-sm text-slate-600">No quotes yet.</li>}
        {quotes.map((q) => (
          <li key={q.id} className="flex items-start justify-between gap-2 rounded-lg border border-slate-300 p-2">
            <p className="text-sm text-slate-900">“{q.text}”</p>
            <div className="flex shrink-0 gap-1">
              <Button variant="secondary" className="px-2 py-0.5 text-xs" onClick={() => { setEditingId(q.id); setDraft(q.text); }}>Edit</Button>
              <Button variant="danger" className="px-2 py-0.5 text-xs" onClick={() => void saveQuotes(quotes.filter((x) => x.id !== q.id))}>Delete</Button>
            </div>
          </li>
        ))}
      </ul>

      <Section title="How often">
        <Field id="q-period" label="Show a quote every (minutes)" hint={`At least ${MIN_QUOTE_PERIOD_MIN} minutes. Default 90. Never during quiet hours.`}>
          <input id="q-period" type="number" min={MIN_QUOTE_PERIOD_MIN} className={inputClass} value={period ?? settings.quotePeriodMin} onChange={(e) => setPeriod(Number(e.target.value))} />
        </Field>
        <Problems items={periodProblem} />
        <Button onClick={() => void savePeriod()}>Save</Button>
      </Section>
    </div>
  );
}
