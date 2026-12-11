import { useEffect, useState } from "react";
import {
  QUADRANT_LABEL,
  QUICK_WIN_MAX_MIN,
  elapsedMs,
  estimateMinutes,
  groupByQuadrant,
  isOverEstimate,
  isQuickWin,
  isRunning,
  isValidDueDate,
  validateTask,
  type Quadrant,
} from "../lib/tasks";
import { MINUTE_MS, newId } from "../lib/time";
import type { EstimateUnit, Task } from "../lib/types";
import { Button, Icon, Problems, ScreenBody, ScreenHeader, Section, inputClass } from "./ui";
import { useStored } from "./useStored";

const UNIT_LABEL: Record<EstimateUnit, string> = { min: "min", h: "h", d: "days" };
const UNIT_SHORT: Record<EstimateUnit, string> = { min: "m", h: "h", d: "d" };

// Colours per Eisenhower box (design 1d). Box names stay as in RU-10.
const BOX_STYLE: Record<Quadrant, { box: string; sub: string; ring: string; hint: string }> = {
  Q1: { box: "bg-q1", sub: "text-warm-ink", ring: "border-warm", hint: "Urgent · important" },
  Q2: { box: "bg-q2", sub: "text-deep", ring: "border-ocean", hint: "Important" },
  Q3: { box: "bg-q3", sub: "text-q3-ink", ring: "border-q3-ring", hint: "Urgent" },
  Q4: { box: "bg-q4", sub: "text-muted", ring: "border-q4-ring", hint: "Neither" },
};

/** BR-48: "2026-12-14" -> "Dec 14". */
const formatDue = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });

const clock = (ms: number) => {
  const mins = Math.floor(ms / MINUTE_MS);
  return `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, "0")}`;
};

// Design 1d "Tasks": add a task with an estimate (BR-20), urgent / important flags (BR-21, RU-10),
// Start timer and break suggestion (BR-22, RU-13), mark done (BR-23). Four quadrant boxes (RU-10),
// sorted inside each box (BR-49, RU-30), with due dates (BR-48) and "Quick win" labels (BR-50, RU-31).
export function TasksTab() {
  const [tasks, saveTasks] = useStored("tasks", []);
  const [adding, setAdding] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const update = (task: Task) => saveTasks(tasks.map((t) => (t.id === task.id ? task : t)));
  const groups = groupByQuadrant(tasks);
  const running = tasks.filter(isRunning);

  return (
    <>
      <ScreenHeader
        title="Tasks"
        side={
          <Button className="h-9 px-3.5 text-[13px]" aria-expanded={adding} onClick={() => setAdding(!adding)}>
            <Icon name={adding ? "close" : "add"} className="text-[18px]" />
            Task
          </Button>
        }
      />
      <ScreenBody>
        {adding && (
          <AddTask
            onAdd={(t) => {
              void saveTasks([...tasks, t]);
              setAdding(false);
            }}
          />
        )}

        {running.map((t) => (
          <RunningCard key={t.id} task={t} now={now} onDone={() => void update({ ...t, doneAt: Date.now() })} />
        ))}

        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(groups) as Quadrant[]).map((q) => {
            const s = BOX_STYLE[q];
            return (
              <section key={q} aria-label={`${q} ${QUADRANT_LABEL[q]}`} className={`flex min-h-[110px] flex-col gap-2 rounded-row p-2.5 ${s.box}`}>
                <div>
                  <h2 className="font-display text-[15px] font-semibold leading-tight">{QUADRANT_LABEL[q]}</h2>
                  <p className={`text-[11px] font-bold ${s.sub}`}>{s.hint}</p>
                </div>
                {groups[q].length === 0 && <p className="text-xs text-muted">No tasks</p>}
                {groups[q].map((t) => (
                  <div key={t.id} className="flex items-start gap-1.5 text-[13px] leading-snug">
                    <button
                      type="button"
                      onClick={() => void update({ ...t, doneAt: Date.now() })}
                      aria-label={`Mark ${t.title} done`}
                      className={`mt-px h-3.5 w-3.5 shrink-0 rounded-full border-2 ${s.ring} hover:bg-white`}
                    />
                    <span className="min-w-0 flex-1 break-words">
                      {t.title}
                      {isRunning(t) && <Icon name="timer" fill className={`ml-1 align-[-2px] text-[14px] ${s.sub}`} />}
                      {(isQuickWin(t) || t.dueDate) && (
                        <span className="mt-0.5 flex flex-wrap items-center gap-1">
                          {/* BR-50 / RU-31 */}
                          {isQuickWin(t) && (
                            <span className="inline-flex items-center gap-0.5 rounded-pill bg-good-bg px-1.5 py-px text-[10px] font-extrabold text-good-strong">
                              <Icon name="bolt" fill className="text-[12px]" />
                              Quick win
                            </span>
                          )}
                          {/* BR-48 */}
                          {t.dueDate && <span className={`text-[10px] font-bold ${s.sub}`}>Due {formatDue(t.dueDate)}</span>}
                        </span>
                      )}
                    </span>
                    {t.startedAt === null && (
                      <button
                        type="button"
                        onClick={() => void update({ ...t, startedAt: Date.now() })}
                        aria-label={`Start ${t.title}`}
                        className={`grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/70 ${s.sub}`}
                      >
                        <Icon name="play_arrow" fill className="text-[16px]" />
                      </button>
                    )}
                    <span className={`shrink-0 text-[11px] font-extrabold ${s.sub}`}>
                      {t.estimateValue}
                      {UNIT_SHORT[t.estimateUnit]}
                    </span>
                  </div>
                ))}
              </section>
            );
          })}
        </div>
      </ScreenBody>
    </>
  );
}

// BR-22 / RU-13: a running task, with the over-estimate hint. Done = BR-23.
function RunningCard({ task, now, onDone }: { task: Task; now: number; onDone: () => void }) {
  const elapsed = elapsedMs(task, now);
  const over = isOverEstimate(task, now);
  const overBy = Math.floor(elapsed / MINUTE_MS) - estimateMinutes(task.estimateValue, task.estimateUnit);
  return (
    <section aria-label={`Running: ${task.title}`} className="flex flex-col gap-2.5 rounded-[20px] bg-run-bg p-3.5">
      <div className="flex items-start gap-2.5">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.06em] text-warm-label">Running</p>
          <p className="mt-0.5 text-base font-extrabold">{task.title}</p>
          <p className="mt-0.5 text-xs text-warm-ink">
            Estimate {task.estimateValue} {UNIT_LABEL[task.estimateUnit]}
            {over ? ` · over by ${overBy} min, time for a break` : ""}
          </p>
        </div>
        <p className="font-display text-[30px] font-semibold leading-none text-warm-ink" aria-label={`${clock(elapsed)} so far`}>
          {clock(elapsed)}
        </p>
      </div>
      <button type="button" onClick={onDone} className="flex h-[38px] items-center justify-center gap-1.5 rounded-tile bg-run-button text-[13px] font-extrabold text-run-on">
        <Icon name="task_alt" fill className="text-[18px]" />
        Mark done
      </button>
    </section>
  );
}

function AddTask({ onAdd }: { onAdd: (t: Task) => void }) {
  const [title, setTitle] = useState("");
  const [value, setValue] = useState(30);
  const [unit, setUnit] = useState<EstimateUnit>("min");
  const [urgent, setUrgent] = useState(false);
  const [important, setImportant] = useState(false);
  const [due, setDue] = useState("");
  const [problems, setProblems] = useState<string[]>([]);

  const submit = () => {
    const p = validateTask(title, value);
    if (!isValidDueDate(due)) p.push("Pick a real date, or leave the due date empty.");
    setProblems(p);
    if (p.length) return;
    onAdd({ id: newId(), title: title.trim(), estimateValue: value, estimateUnit: unit, urgent, important, startedAt: null, doneAt: null, dueDate: due || null });
    setTitle("");
    setUrgent(false);
    setImportant(false);
    setDue("");
  };

  const chip = (on: boolean) => `cursor-pointer rounded-pill px-3 py-1.5 text-xs font-extrabold ${on ? "bg-deep text-white" : "bg-tint text-deep"}`;

  return (
    <Section title="Add a task">
      <label className="flex flex-col gap-1 text-xs font-bold text-muted">
        Task
        <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <div className="flex flex-col gap-1">
        <label htmlFor="t-est" className="text-xs font-bold text-muted">Time estimate</label>
        <div className="flex gap-2">
          <input id="t-est" type="number" min={1} className={inputClass} value={value} onChange={(e) => setValue(Number(e.target.value))} />
          <select aria-label="Estimate unit" className={inputClass} value={unit} onChange={(e) => setUnit(e.target.value as EstimateUnit)}>
            <option value="min">minutes</option>
            <option value="h">hours</option>
            <option value="d">days</option>
          </select>
        </div>
        <p className="text-xs text-muted">
          = {estimateMinutes(value || 0, unit)} min (1 day = 8 working hours)
          {estimateMinutes(value || 0, unit) > 0 && estimateMinutes(value || 0, unit) <= QUICK_WIN_MAX_MIN && " · Quick win"}
        </p>
      </div>
      {/* BR-48: optional due date, date only. */}
      <label className="flex flex-col gap-1 text-xs font-bold text-muted">
        Due date (optional)
        <input type="date" className={inputClass} value={due} onChange={(e) => setDue(e.target.value)} />
      </label>
      <div className="flex gap-2">
        <label className={chip(urgent)}>
          <input type="checkbox" className="sr-only" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} /> Urgent
        </label>
        <label className={chip(important)}>
          <input type="checkbox" className="sr-only" checked={important} onChange={(e) => setImportant(e.target.checked)} /> Important
        </label>
      </div>
      <Problems items={problems} />
      <Button onClick={submit}>Add task</Button>
    </Section>
  );
}
