import { useEffect, useState } from "react";
import { QUADRANT_LABEL, elapsedMs, estimateMinutes, formatElapsed, groupByQuadrant, isOverEstimate, validateTask, type Quadrant } from "../lib/tasks";
import { tasksDoneOn } from "../lib/day";
import { dayKey, newId } from "../lib/time";
import type { EstimateUnit, Task } from "../lib/types";
import { Button, Field, Problems, Section, inputClass } from "./ui";
import { useStored } from "./useStored";

const UNIT_LABEL: Record<EstimateUnit, string> = { min: "min", h: "h", d: "days" };

// F2 / F2a: add a task with an estimate (BR-20), urgent / important flags (BR-21, RU-10),
// Start timer and break suggestion (BR-22, RU-13), mark done (BR-23). Shown as 4 quadrant boxes (Q29).
export function TasksTab() {
  const [tasks, saveTasks] = useStored("tasks", []);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const update = (task: Task) => saveTasks(tasks.map((t) => (t.id === task.id ? task : t)));
  const groups = groupByQuadrant(tasks);

  return (
    <div className="flex flex-col gap-3">
      <AddTask onAdd={(t) => void saveTasks([...tasks, t])} />
      <p className="text-sm text-slate-800">Tasks done today: {tasksDoneOn(tasks, dayKey(new Date(now)))}</p>
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(groups) as Quadrant[]).map((q) => (
          <section key={q} aria-label={`${q} ${QUADRANT_LABEL[q]}`} className="flex flex-col gap-1 rounded-lg border border-slate-300 p-2">
            <h3 className="text-xs font-semibold text-slate-900">
              {q} · {QUADRANT_LABEL[q]}
            </h3>
            {groups[q].length === 0 && <p className="text-xs text-slate-600">No tasks</p>}
            {groups[q].map((t) => (
              <TaskCard key={t.id} task={t} now={now} onChange={(x) => void update(x)} />
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}

function TaskCard({ task, now, onChange }: { task: Task; now: number; onChange: (t: Task) => void }) {
  const over = isOverEstimate(task, now);
  return (
    <div className="flex flex-col gap-1 rounded border border-slate-200 p-1">
      <p className="text-xs font-medium text-slate-900">{task.title}</p>
      <p className="text-xs text-slate-600">
        Estimate {task.estimateValue} {UNIT_LABEL[task.estimateUnit]}
        {task.startedAt !== null && ` · ${formatElapsed(elapsedMs(task, now))} so far`}
      </p>
      {over && <p className="text-xs font-semibold text-amber-900">Over estimate: time for a break</p>}
      <div className="flex gap-1">
        {task.startedAt === null && (
          <Button className="px-2 py-0.5 text-xs" onClick={() => onChange({ ...task, startedAt: Date.now() })}>Start</Button>
        )}
        <Button variant="secondary" className="px-2 py-0.5 text-xs" onClick={() => onChange({ ...task, doneAt: Date.now() })}>Done</Button>
      </div>
    </div>
  );
}

function AddTask({ onAdd }: { onAdd: (t: Task) => void }) {
  const [title, setTitle] = useState("");
  const [value, setValue] = useState(30);
  const [unit, setUnit] = useState<EstimateUnit>("min");
  const [urgent, setUrgent] = useState(false);
  const [important, setImportant] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);

  const submit = () => {
    const p = validateTask(title, value);
    setProblems(p);
    if (p.length) return;
    onAdd({ id: newId(), title: title.trim(), estimateValue: value, estimateUnit: unit, urgent, important, startedAt: null, doneAt: null });
    setTitle("");
    setUrgent(false);
    setImportant(false);
  };

  return (
    <Section title="Add a task">
      <Field id="t-title" label="Task">
        <input id="t-title" className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field id="t-est" label="Time estimate" hint={`= ${estimateMinutes(value || 0, unit)} min (1 day = 8 working hours)`}>
        <div className="flex gap-2">
          <input id="t-est" type="number" min={1} className={inputClass} value={value} onChange={(e) => setValue(Number(e.target.value))} />
          <select aria-label="Estimate unit" className={inputClass} value={unit} onChange={(e) => setUnit(e.target.value as EstimateUnit)}>
            <option value="min">minutes</option>
            <option value="h">hours</option>
            <option value="d">days</option>
          </select>
        </div>
      </Field>
      <div className="flex gap-4 text-sm text-slate-800">
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} /> Urgent
        </label>
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={important} onChange={(e) => setImportant(e.target.checked)} /> Important
        </label>
      </div>
      <Problems items={problems} />
      <Button onClick={submit}>Add task</Button>
    </Section>
  );
}
