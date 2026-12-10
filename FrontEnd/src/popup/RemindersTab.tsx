import { useState } from "react";
import { KIND_LABEL, defaultReminders, formatDuration, newCustomReminder, validateReminder } from "../lib/reminders";
import { newId } from "../lib/time";
import type { Reminder } from "../lib/types";
import { Button, Field, Problems, Section, inputClass } from "./ui";
import { useStored } from "./useStored";

// F1: create (BR-01), set cycle / duration / note (BR-02), turn on or off and edit at any time (BR-03).
export function RemindersTab() {
  const [reminders, saveReminders] = useStored("reminders", defaultReminders());
  const [editing, setEditing] = useState<Reminder | null>(null);

  const save = async (r: Reminder) => {
    const exists = reminders.some((x) => x.id === r.id);
    await saveReminders(exists ? reminders.map((x) => (x.id === r.id ? r : x)) : [...reminders, r]);
    setEditing(null);
  };

  if (editing) return <ReminderForm initial={editing} onSave={save} onCancel={() => setEditing(null)} />;

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {reminders.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-300 p-2">
            <div>
              <p className="text-sm font-semibold text-slate-900">{r.name}</p>
              <p className="text-xs text-slate-600">
                {KIND_LABEL[r.kind]} · every {r.cycleMin} min · {formatDuration(r.durationSec)} break
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 text-sm text-slate-800">
                <input type="checkbox" checked={r.enabled} onChange={() => void save({ ...r, enabled: !r.enabled })} />
                {r.enabled ? "On" : "Off"}
              </label>
              <Button variant="secondary" onClick={() => setEditing(r)} aria-label={`Edit ${r.name}`}>
                Edit
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <Button onClick={() => setEditing(newCustomReminder(newId(), "", 30, 60, ""))}>Add a custom reminder</Button>
    </div>
  );
}

function ReminderForm({ initial, onSave, onCancel }: { initial: Reminder; onSave: (r: Reminder) => void; onCancel: () => void }) {
  const [r, setR] = useState(initial);
  const [durUnit, setDurUnit] = useState<"sec" | "min">(initial.durationSec % 60 === 0 ? "min" : "sec");
  const [durValue, setDurValue] = useState(initial.durationSec % 60 === 0 ? initial.durationSec / 60 : initial.durationSec);
  const [problems, setProblems] = useState<string[]>([]);
  const isNew = initial.kind === "custom" && initial.name === "";

  const submit = () => {
    const next = { ...r, name: r.name.trim(), note: r.note.trim(), durationSec: durUnit === "min" ? durValue * 60 : durValue };
    const p = validateReminder(next);
    setProblems(p);
    if (p.length === 0) onSave(next);
  };

  return (
    <Section title={isNew ? "New custom reminder" : `Edit: ${initial.name}`}>
      {r.kind === "custom" && (
        <Field id="r-name" label="Name">
          <input id="r-name" className={inputClass} value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} />
        </Field>
      )}
      <Field id="r-cycle" label="Cycle (how often), minutes">
        <input id="r-cycle" type="number" min={1} className={inputClass} value={r.cycleMin} onChange={(e) => setR({ ...r, cycleMin: Number(e.target.value) })} />
      </Field>
      <Field id="r-dur" label="Break duration (how long)">
        <div className="flex gap-2">
          <input id="r-dur" type="number" min={1} className={inputClass} value={durValue} onChange={(e) => setDurValue(Number(e.target.value))} />
          <select aria-label="Duration unit" className={inputClass} value={durUnit} onChange={(e) => setDurUnit(e.target.value as "sec" | "min")}>
            <option value="sec">seconds</option>
            <option value="min">minutes</option>
          </select>
        </div>
      </Field>
      <Field id="r-snooze" label="Snooze time, minutes" hint="Must be shorter than the cycle. Default 5 minutes.">
        <input id="r-snooze" type="number" min={1} className={inputClass} value={r.snoozeMin} onChange={(e) => setR({ ...r, snoozeMin: Number(e.target.value) })} />
      </Field>
      <Field id="r-note" label="Note (optional)" hint="Shown on the reminder. Never sent to the AI.">
        <input id="r-note" className={inputClass} value={r.note} onChange={(e) => setR({ ...r, note: e.target.value })} />
      </Field>
      <Problems items={problems} />
      <div className="flex gap-2">
        <Button onClick={submit}>Save</Button>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </Section>
  );
}
