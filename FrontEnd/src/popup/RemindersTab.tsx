import { useState } from "react";
import { WEEKDAY_SHORT, dropExpiredQuietWindows, validateQuietWindow } from "../lib/quietHours";
import { MAX_PER_WINDOW, MERGE_MS } from "../lib/rateLimit";
import { defaultReminders, formatDuration, newCustomReminder, validateReminder } from "../lib/reminders";
import { defaultSettings } from "../lib/settings";
import { MINUTE_MS, dayKey, newId } from "../lib/time";
import type { QuietWindow, Reminder } from "../lib/types";
import { Button, Icon, IconTile, Problems, ScreenBody, ScreenHeader, inputClass } from "./ui";
import { useStored } from "./useStored";

// Design 1b "Breaks": F1 reminders: create (BR-01), cycle / duration / note (BR-02), on-off and edit (BR-03),
// plus quiet hours (BR-06, RU-06), moved here from Settings to match the design.
export function RemindersTab() {
  const [reminders, saveReminders] = useStored("reminders", defaultReminders());
  const [settings] = useStored("settings", defaultSettings("en"));
  const [editing, setEditing] = useState<Reminder | null>(null);

  const save = async (r: Reminder) => {
    const exists = reminders.some((x) => x.id === r.id);
    await saveReminders(exists ? reminders.map((x) => (x.id === r.id ? r : x)) : [...reminders, r]);
    setEditing(null);
  };

  const subtitle = (r: Reminder) => {
    const hours = r.activeHours ? ` · ${r.activeHours.from}–${r.activeHours.to}` : ""; // BR-66
    const timing = `every ${r.cycleMin} min · ${formatDuration(r.durationSec)}`;
    if (r.kind === "custom") return `Custom · ${timing}${hours}`;
    const base = `Every ${r.cycleMin} min · ${formatDuration(r.durationSec)}`;
    return (r.kind === "water" ? `${base} · ${settings.water.perDrinkMl} ml` : base) + hours;
  };

  const isNew = editing !== null && !reminders.some((x) => x.id === editing.id);

  return (
    <>
      <ScreenHeader
        title="Breaks"
        side={
          <Button className="h-9 px-3.5 text-[13px]" onClick={() => setEditing(newCustomReminder(newId(), "", 30, 60, ""))}>
            <Icon name="add" className="text-[18px]" />
            Custom
          </Button>
        }
      />
      <ScreenBody>
        <p className="flex items-center gap-2 rounded-tile bg-tint px-3 py-2 text-xs text-ink-2">
          <Icon name="tune" className="text-[18px] text-deep" />
          Max {MAX_PER_WINDOW} breaks an hour. Breaks due within {MERGE_MS / MINUTE_MS} min merge.
        </p>

        <ul className="flex flex-col gap-2.5">
          {reminders.map((r) =>
            editing?.id === r.id ? (
              <li key={r.id}>
                <ReminderForm initial={editing} onSave={save} onCancel={() => setEditing(null)} />
              </li>
            ) : (
              <li key={r.id} className="flex items-center gap-3 rounded-card bg-surface p-3 shadow-line">
                <button type="button" onClick={() => setEditing(r)} aria-label={`Edit ${r.name}`} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <IconTile kind={r.kind} />
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-extrabold">{r.name}</span>
                    <span className="block text-xs text-muted">{subtitle(r)}</span>
                  </span>
                </button>
                <input
                  type="checkbox"
                  role="switch"
                  className="switch"
                  aria-label={`${r.name} reminder`}
                  checked={r.enabled}
                  onChange={() => void save({ ...r, enabled: !r.enabled })}
                />
              </li>
            ),
          )}
          {isNew && editing && (
            <li>
              <ReminderForm initial={editing} onSave={save} onCancel={() => setEditing(null)} />
            </li>
          )}
        </ul>

        <QuietHoursSettings />
      </ScreenBody>
    </>
  );
}

function ReminderForm({ initial, onSave, onCancel }: { initial: Reminder; onSave: (r: Reminder) => void; onCancel: () => void }) {
  const [r, setR] = useState(initial);
  const [durUnit, setDurUnit] = useState<"sec" | "min">(initial.durationSec % 60 === 0 ? "min" : "sec");
  const [durValue, setDurValue] = useState(initial.durationSec % 60 === 0 ? initial.durationSec / 60 : initial.durationSec);
  const [problems, setProblems] = useState<string[]>([]);
  const isNew = initial.kind === "custom" && initial.name === "";
  // BR-66: optional active hours; both empty = all day.
  const [from, setFrom] = useState(initial.activeHours?.from ?? "");
  const [to, setTo] = useState(initial.activeHours?.to ?? "");

  const submit = () => {
    const activeHours = from === "" && to === "" ? null : { from, to };
    const next = { ...r, name: r.name.trim(), note: r.note.trim(), durationSec: durUnit === "min" ? durValue * 60 : durValue, activeHours };
    const p = validateReminder(next);
    setProblems(p);
    if (p.length === 0) onSave(next);
  };

  const tile = "flex flex-col rounded-tile bg-field px-2.5 py-2";
  const tileLabel = "text-[11px] font-bold text-muted";
  const tileInput = "w-full min-w-0 bg-transparent font-display text-lg font-semibold text-ink";

  return (
    <section aria-label={isNew ? "New custom reminder" : `Edit ${initial.name}`} className="flex flex-col gap-3 rounded-card bg-surface p-3 shadow-[0_0_0_2px_var(--color-sky)]">
      <div className="flex items-center gap-3">
        <IconTile kind={r.kind} />
        <div className="min-w-0 flex-1">
          {r.kind === "custom" ? (
            <input
              aria-label="Name"
              placeholder="Name, e.g. Stretch wrists"
              className="w-full rounded-tile bg-field px-2 py-1 text-[15px] font-extrabold text-ink"
              value={r.name}
              onChange={(e) => setR({ ...r, name: e.target.value })}
            />
          ) : (
            <p className="text-[15px] font-extrabold">{r.name}</p>
          )}
          <p className="text-xs text-muted">{isNew ? "New custom break" : "Editing"}</p>
        </div>
        <input type="checkbox" role="switch" className="switch" aria-label={`${r.name || "New"} reminder`} checked={r.enabled} onChange={() => setR({ ...r, enabled: !r.enabled })} />
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        <label className={tile}>
          <span className={tileLabel}>Every</span>
          <span className="flex items-baseline gap-1">
            <input type="number" min={1} className={tileInput} value={r.cycleMin} onChange={(e) => setR({ ...r, cycleMin: Number(e.target.value) })} />
            <span className="text-[13px] font-semibold">min</span>
          </span>
        </label>
        <div className={tile}>
          <label htmlFor="r-dur" className={tileLabel}>Break</label>
          <span className="flex items-baseline gap-1">
            <input id="r-dur" type="number" min={1} className={tileInput} value={durValue} onChange={(e) => setDurValue(Number(e.target.value))} />
            <select aria-label="Break unit" className="bg-transparent text-[13px] font-semibold text-ink" value={durUnit} onChange={(e) => setDurUnit(e.target.value as "sec" | "min")}>
              <option value="sec">sec</option>
              <option value="min">min</option>
            </select>
          </span>
        </div>
        <label className={tile}>
          <span className={tileLabel}>Snooze</span>
          <span className="flex items-baseline gap-1">
            <input type="number" min={1} className={tileInput} value={r.snoozeMin} onChange={(e) => setR({ ...r, snoozeMin: Number(e.target.value) })} />
            <span className="text-[13px] font-semibold">min</span>
          </span>
        </label>
      </div>

      <label className="flex h-10 items-center gap-2 rounded-tile bg-field px-3 text-[13px] text-ink-2">
        <Icon name="edit_note" className="text-[18px] text-subtle" />
        <span className="sr-only">Note (optional)</span>
        <input className="min-w-0 flex-1 bg-transparent text-ink-2" placeholder="Note (optional)" value={r.note} onChange={(e) => setR({ ...r, note: e.target.value })} />
      </label>
      <p className="-mt-1.5 text-[11px] text-muted">Snooze must be shorter than the cycle. Your note is never sent to the AI.</p>

      {/* F20 / BR-66 / RU-46: active hours */}
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-xs font-bold text-muted">Active hours (optional, every day)</legend>
        <div className="flex items-end gap-2">
          <label className="flex flex-1 flex-col gap-1 text-[11px] font-bold text-muted">
            From
            <input type="time" className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="flex flex-1 flex-col gap-1 text-[11px] font-bold text-muted">
            To
            <input type="time" className={inputClass} value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          {(from !== "" || to !== "") && (
            <Button variant="secondary" className="h-9 px-3 text-xs" onClick={() => { setFrom(""); setTo(""); }}>
              All day
            </Button>
          )}
        </div>
        <p className="text-[11px] text-muted">
          {from === "" && to === "" ? "Empty = all day." : "Outside these hours this break doesn't appear. The first one comes one cycle after the start."}
        </p>
      </fieldset>

      <Problems items={problems} />
      <div className="flex gap-2">
        <Button className="h-9" onClick={submit}>Save</Button>
        <Button className="h-9" variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </section>
  );
}

// F1: quiet hours (BR-06, RU-06). Several windows, every day or chosen weekdays (Q11a). No default (Q11).
// F21 / BR-67 / RU-47: or "Only today", deleted at midnight.
function QuietHoursSettings() {
  const [settings, saveSettings] = useStored("settings", defaultSettings("en"));
  const [draft, setDraft] = useState<QuietWindow>({ id: "", start: "22:00", end: "07:00", days: "every" });
  const [problems, setProblems] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const todayKey = dayKey(new Date());
  // RU-47: an expired today-only window is hidden even if the background hasn't deleted it yet.
  const windows = dropExpiredQuietWindows(settings.quietWindows, todayKey);

  const add = async () => {
    const p = validateQuietWindow(draft);
    setProblems(p);
    if (p.length) return;
    await saveSettings({ ...settings, quietWindows: [...windows, { ...draft, id: newId() }] });
    setDraft({ id: "", start: "22:00", end: "07:00", days: "every" });
    setAdding(false);
  };
  const remove = (id: string) => saveSettings({ ...settings, quietWindows: windows.filter((w) => w.id !== id) });
  const toggleDay = (d: number) => {
    const days = draft.days === "every" ? [] : draft.days;
    setDraft({ ...draft, days: days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort() });
  };
  const dayText = (w: QuietWindow) => (w.onlyDate ? "Today only" : w.days === "every" ? "Every day" : w.days.map((d) => WEEKDAY_SHORT[d]).join(", "));
  const repeat = draft.onlyDate ? "today" : draft.days === "every" ? "every" : "days";

  return (
    <section aria-labelledby="qh-title" className="mt-2 flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between">
        <h2 id="qh-title" className="font-display text-[17px] font-semibold">Quiet hours</h2>
        <button type="button" onClick={() => setAdding(!adding)} aria-expanded={adding} className="text-[13px] font-bold text-deep hover:underline">
          Add window
        </button>
      </div>
      <p className="-mt-1.5 text-xs text-muted">No reminders, notes or quotes during these times.</p>

      <ul className="flex flex-col rounded-card bg-surface shadow-line">
        {windows.length === 0 && <li className="px-3.5 py-3 text-sm text-muted">No quiet hours set.</li>}
        {windows.map((w, i) => (
          <li key={w.id} className={`flex items-center gap-3 px-3.5 py-3 ${i < windows.length - 1 ? "border-b border-divider" : ""}`}>
            <Icon name="schedule" className="text-[20px] text-subtle" />
            <span className="flex-1 text-sm font-extrabold">
              {w.start} – {w.end}
            </span>
            <span className="text-xs text-muted">{dayText(w)}</span>
            <button
              type="button"
              onClick={() => void remove(w.id)}
              aria-label={`Remove quiet hours ${w.start} to ${w.end}, ${dayText(w)}`}
              className="grid h-7 w-7 place-items-center rounded-tile text-subtle hover:bg-field"
            >
              <Icon name="close" className="text-[18px]" />
            </button>
          </li>
        ))}
      </ul>

      {adding && (
        <div className="flex flex-col gap-2.5 rounded-card bg-surface p-3 shadow-line">
          <div className="flex gap-2">
            <label className="flex flex-1 flex-col gap-1 text-xs font-bold text-muted">
              From
              <input type="time" className={inputClass} value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} />
            </label>
            <label className="flex flex-1 flex-col gap-1 text-xs font-bold text-muted">
              To
              <input type="time" className={inputClass} value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} />
            </label>
          </div>
          <fieldset className="flex flex-col gap-1.5 text-sm">
            <legend className="mb-1 text-xs font-bold text-muted">Repeat</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <label className="flex items-center gap-1.5 font-semibold">
                <input type="radio" name="qh-repeat" className="accent-ocean" checked={repeat === "every"} onChange={() => setDraft({ ...draft, days: "every", onlyDate: undefined })} /> Every day
              </label>
              <label className="flex items-center gap-1.5 font-semibold">
                <input type="radio" name="qh-repeat" className="accent-ocean" checked={repeat === "days"} onChange={() => setDraft({ ...draft, days: [], onlyDate: undefined })} /> Chosen days
              </label>
              <label className="flex items-center gap-1.5 font-semibold">
                <input type="radio" name="qh-repeat" className="accent-ocean" checked={repeat === "today"} onChange={() => setDraft({ ...draft, days: "every", onlyDate: todayKey })} /> Only today
              </label>
            </div>
            {repeat === "today" && <p className="text-xs text-muted">Deleted automatically at midnight. Must end before midnight.</p>}
            {repeat === "days" && (
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAY_SHORT.map((label, d) => {
                  const on = (draft.days as number[]).includes(d);
                  return (
                    <label key={label} className={`cursor-pointer rounded-pill px-2.5 py-1 text-xs font-extrabold ${on ? "bg-deep text-white" : "bg-tint text-deep"}`}>
                      <input type="checkbox" className="sr-only" checked={on} onChange={() => toggleDay(d)} />
                      {label}
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>
          <Problems items={problems} />
          <div className="flex gap-2">
            <Button className="h-9" onClick={() => void add()}>Add quiet hours</Button>
            <Button className="h-9" variant="secondary" onClick={() => setAdding(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </section>
  );
}
