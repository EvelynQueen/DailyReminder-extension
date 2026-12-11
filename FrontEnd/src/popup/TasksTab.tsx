import { Fragment, useEffect, useState, type ReactNode } from "react";
import {
  QUADRANT_LABEL,
  canEdit,
  deleteTask,
  editTask,
  shortTitle,
  type TaskFields,
  QUICK_WIN_MAX_MIN,
  countdownMs,
  estimateMinutes,
  finishTask,
  isPaused,
  isQuickWin,
  isRunning,
  isValidDueDate,
  pauseTask,
  quadrant,
  redoTask,
  startTask,
  taskBoard,
  validateTask,
  type Quadrant,
} from "../lib/tasks";
import { KEY_PROBLEM_MESSAGE } from "../lib/aiNote";
import { send, type NoteReply } from "../lib/messages";
import { dayKey, newId } from "../lib/time";
import type { EstimateUnit, Task } from "../lib/types";
import { Button, Icon, Notice, Problems, ScreenBody, ScreenHeader, Section, inputClass } from "./ui";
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

/** RU-32: 25:30, 1:05:00; "over" time is shown with a + by the caller. */
const clockText = (ms: number) => {
  const total = Math.floor(Math.abs(ms) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
};

// Design 1d "Tasks": add a task with an estimate (BR-20), urgent / important flags (BR-21, RU-10),
// sorted inside each box (BR-49, RU-30), due dates (BR-48), "Quick win" (BR-50, RU-31).
// F12: countdown (BR-51, RU-32), pause / resume, one task at a time (BR-52, RU-33), done tasks crossed out
// until midnight (BR-53, RU-34), Redo (BR-54, RU-35), "Overdue or no due date" list (BR-55, RU-36).
export function TasksTab() {
  const [tasks, saveTasks] = useStored("tasks", []);
  const [adding, setAdding] = useState(false);
  const [now, setNow] = useState(Date.now());
  const anyRunning = tasks.some(isRunning);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), anyRunning ? 1000 : 30_000);
    return () => clearInterval(t);
  }, [anyRunning]);

  // BR-56: the task waiting for "Delete <task>?" confirmation.
  const [confirmId, setConfirmId] = useState<string | null>(null);
  // BR-63: the task whose details panel is open; BR-60: the task being edited in that panel.
  const [openId, setOpenId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);

  // BR-61: the cheer-up note shown after Mark done, until the user closes it.
  const [cheer, setCheer] = useState<NoteReply | null>(null);

  const update = (task: Task) => saveTasks(tasks.map((t) => (t.id === task.id ? task : t)));
  // BR-23 + F16 / RU-41: save the task as done, then ask the background for a cheer-up note.
  const markDone = async (task: Task) => {
    if (task.doneAt !== null) return;
    await update(finishTask(task, Date.now()));
    const reply = await send({ type: "taskNote", taskId: task.id }).catch(() => undefined);
    if (reply?.note.text) setCheer(reply);
  };
  const actions: RowActions = {
    start: (t) => void saveTasks(startTask(tasks, t.id, Date.now())),
    pause: (t) => void update(pauseTask(t, Date.now())),
    done: (t) => void markDone(t),
    redo: (t) => void update(redoTask(t)),
    askDelete: (t) => setConfirmId(t.id),
    toggle: (t) => {
      setOpenId(openId === t.id ? null : t.id);
      setEditId(null);
    },
    edit: (t) => setEditId(t.id),
  };
  // BR-56 / RU-37: shows the confirmation in place of the task; Cancel keeps it as it was.
  // BR-63: the details panel (or the edit form, BR-60) opens right below the task.
  const confirmable = (t: Task, row: ReactNode) =>
    confirmId === t.id ? (
      <ConfirmDelete
        key={t.id}
        title={t.title}
        onDelete={() => {
          void saveTasks(deleteTask(tasks, t.id));
          setConfirmId(null);
        }}
        onCancel={() => setConfirmId(null)}
      />
    ) : (
      <Fragment key={t.id}>
        {row}
        {openId === t.id &&
          (editId === t.id && canEdit(t) ? (
            <TaskForm
              heading="Edit task"
              initial={t}
              submitLabel="Save changes"
              onSave={(fields) => {
                // RU-40: the clock is kept; the task moves to its new box or list.
                void update(editTask(t, fields));
                setEditId(null);
              }}
              onCancel={() => setEditId(null)}
            />
          ) : (
            <TaskDetails task={t} now={now} today={today} actions={actions} />
          ))}
      </Fragment>
    );
  const today = dayKey(new Date(now));
  const board = taskBoard(tasks, today);
  // Running first, then paused tasks.
  const active = tasks.filter((t) => isRunning(t) || isPaused(t)).sort((a, b) => Number(isRunning(b)) - Number(isRunning(a)));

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
          <TaskForm
            heading="Add a task"
            submitLabel="Add task"
            onSave={(f) => {
              void saveTasks([...tasks, { id: newId(), ...f, startedAt: null, doneAt: null }]);
              setAdding(false);
            }}
          />
        )}

        {cheer?.note.text && <TaskCheer cheer={cheer} onClose={() => setCheer(null)} />}

        {active.map((t) => confirmable(t, <ClockCard key={t.id} task={t} now={now} actions={actions} />))}

        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(board.boxes) as Quadrant[]).map((q) => {
            const s = BOX_STYLE[q];
            const box = board.boxes[q];
            return (
              <section key={q} aria-label={`${q} ${QUADRANT_LABEL[q]}`} className={`flex min-h-[110px] flex-col gap-2 rounded-row p-2.5 ${s.box}`}>
                <div>
                  <h2 className="font-display text-[15px] font-semibold leading-tight">{QUADRANT_LABEL[q]}</h2>
                  <p className={`text-[11px] font-bold ${s.sub}`}>{s.hint}</p>
                </div>
                {box.open.length === 0 && box.done.length === 0 && <p className="text-xs text-muted">No tasks</p>}
                {box.open.map((t) => confirmable(t, <TaskRow key={t.id} task={t} q={q} today={today} actions={actions} />))}
                {box.done.map((t) => confirmable(t, <DoneRow key={t.id} task={t} q={q} actions={actions} />))}
              </section>
            );
          })}
        </div>

        {/* BR-55 / RU-36 */}
        {board.below.length > 0 && (
          <section aria-labelledby="below-title" className="flex flex-col gap-2 rounded-card bg-surface p-3 shadow-line">
            <h2 id="below-title" className="font-display text-[15px] font-semibold">Overdue or no due date</h2>
            {board.below.map((t) =>
              confirmable(t, <TaskRow key={t.id} task={t} q={quadrant(t.urgent, t.important)} today={today} actions={actions} showQuadrant />),
            )}
          </section>
        )}
      </ScreenBody>
    </>
  );
}

// F16 / BR-61: the cheer-up note card (same look as the water cheer-up note).
function TaskCheer({ cheer, onClose }: { cheer: NoteReply; onClose: () => void }) {
  const ai = cheer.note.source === "ai";
  return (
    <section
      aria-label="Cheer-up note"
      className="flex flex-col gap-2.5 rounded-hero p-4"
      style={{ background: "linear-gradient(180deg, var(--color-sky-top), var(--color-note-bottom))" }}
    >
      <div className="flex items-center gap-2">
        <span className={`flex items-center gap-1 rounded-pill px-[9px] py-1 text-[11px] font-extrabold ${ai ? "bg-deep text-white" : "bg-surface text-deep"}`}>
          <Icon name={ai ? "auto_awesome" : "chat_bubble"} fill className="text-[14px]" />
          {ai ? "AI note" : "Note"}
        </span>
        <button type="button" onClick={onClose} aria-label="Close note" className="ml-auto grid h-7 w-7 place-items-center rounded-tile text-deep hover:bg-white/60">
          <Icon name="close" className="text-[18px]" />
        </button>
      </div>
      <p className="font-display text-lg font-medium leading-[1.35]" aria-live="polite">{cheer.note.text}</p>
      {cheer.keyProblem && <Notice tone="warn">{KEY_PROBLEM_MESSAGE}</Notice>}
    </section>
  );
}

interface RowActions {
  start: (t: Task) => void;
  pause: (t: Task) => void;
  done: (t: Task) => void;
  redo: (t: Task) => void;
  askDelete: (t: Task) => void;
  toggle: (t: Task) => void;
  edit: (t: Task) => void;
}

// BR-63 / RU-43: the task name, shortened to 3 words; clicking it opens or closes the details panel.
function TaskName({ task, actions, className = "" }: { task: Task; actions: RowActions; className?: string }) {
  const { text } = shortTitle(task.title);
  return (
    <button
      type="button"
      onClick={() => actions.toggle(task)}
      aria-label={`Details: ${task.title}`}
      title={task.title}
      className={`text-left underline-offset-2 hover:underline ${className}`}
    >
      {text}
    </button>
  );
}

// BR-63: full name, estimate, quadrant, due date, time left, and Start / Pause / Resume, Mark done, Edit, Delete.
// A done task shows Redo and Delete (RU-40: Redo it before editing).
function TaskDetails({ task: t, now, today, actions }: { task: Task; now: number; today: string; actions: RowActions }) {
  const q = quadrant(t.urgent, t.important);
  const done = t.doneAt !== null;
  const left = countdownMs(t, now);
  const running = isRunning(t);
  const btn = "flex h-8 items-center gap-1 rounded-pill px-2.5 text-xs font-extrabold";
  return (
    <div role="region" aria-label={`Details of ${t.title}`} className="flex flex-col gap-2 rounded-tile bg-surface p-2.5 shadow-line">
      <p className="break-words text-[13px] font-extrabold text-ink">{t.title}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-[11px]">
        <dt className="font-bold text-muted">Estimate</dt>
        <dd>
          {t.estimateValue} {UNIT_LABEL[t.estimateUnit]}
          {isQuickWin(t) && " · Quick win"}
        </dd>
        <dt className="font-bold text-muted">Quadrant</dt>
        <dd>
          {q} · {QUADRANT_LABEL[q]}
        </dd>
        <dt className="font-bold text-muted">Due</dt>
        <dd className={t.dueDate && t.dueDate < today && !done ? "text-warm-label" : ""}>{t.dueDate ? formatDue(t.dueDate) : "No due date"}</dd>
        <dt className="font-bold text-muted">Time left</dt>
        <dd>{done ? "Done" : left < 0 ? `+${clockText(left)} over` : clockText(left)}</dd>
      </dl>
      <div className="flex flex-wrap gap-1.5">
        {done ? (
          <button type="button" onClick={() => actions.redo(t)} className={`${btn} bg-tint text-deep`}>
            <Icon name="replay" className="text-[15px]" />
            Redo
          </button>
        ) : (
          <>
            <button type="button" onClick={() => (running ? actions.pause(t) : actions.start(t))} className={`${btn} bg-sky text-on-sky`}>
              <Icon name={running ? "pause" : "play_arrow"} fill className="text-[15px]" />
              {running ? "Pause" : isPaused(t) ? "Resume" : "Start"}
            </button>
            <button type="button" onClick={() => actions.done(t)} className={`${btn} bg-tint text-deep`}>
              <Icon name="task_alt" className="text-[15px]" />
              Mark done
            </button>
            <button type="button" onClick={() => actions.edit(t)} className={`${btn} bg-tint text-deep`}>
              <Icon name="edit" className="text-[15px]" />
              Edit
            </button>
          </>
        )}
        <button type="button" onClick={() => actions.askDelete(t)} className={`${btn} bg-tint text-error`}>
          <Icon name="delete" className="text-[15px]" />
          Delete
        </button>
      </div>
    </div>
  );
}

// BR-56: small 🗑 button on every task.
function DeleteButton({ task, actions, className = "" }: { task: Task; actions: RowActions; className?: string }) {
  return (
    <button
      type="button"
      onClick={() => actions.askDelete(task)}
      aria-label={`Delete ${task.title}`}
      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-subtle hover:bg-white/70 hover:text-error ${className}`}
    >
      <Icon name="delete" className="text-[15px]" />
    </button>
  );
}

// BR-56 / RU-37: "Delete <task>?" with Delete and Cancel.
function ConfirmDelete({ title, onDelete, onCancel }: { title: string; onDelete: () => void; onCancel: () => void }) {
  return (
    <div role="alertdialog" aria-label={`Delete ${title}?`} className="flex flex-col gap-2 rounded-tile border-2 border-error/30 bg-surface p-2.5">
      <p className="text-[13px] font-bold text-ink">Delete “{title}”?</p>
      <p className="text-[11px] text-muted">This can't be undone.</p>
      <div className="flex gap-1.5">
        <button type="button" onClick={onDelete} autoFocus className="h-8 rounded-pill bg-error px-3 text-xs font-extrabold text-white">
          Delete
        </button>
        <button type="button" onClick={onCancel} className="h-8 rounded-pill bg-tint px-3 text-xs font-extrabold text-deep">
          Cancel
        </button>
      </div>
    </div>
  );
}

// One unfinished task in a box or in the list below.
function TaskRow({ task: t, q, today, actions, showQuadrant = false }: { task: Task; q: Quadrant; today: string; actions: RowActions; showQuadrant?: boolean }) {
  const s = BOX_STYLE[q];
  const overdue = !!t.dueDate && t.dueDate < today;
  return (
    <div className="flex items-start gap-1.5 text-[13px] leading-snug">
      <button
        type="button"
        onClick={() => actions.done(t)}
        aria-label={`Mark ${t.title} done`}
        className={`mt-px h-3.5 w-3.5 shrink-0 rounded-full border-2 ${s.ring} hover:bg-white`}
      />
      <span className="min-w-0 flex-1 break-words">
        <TaskName task={t} actions={actions} />
        {isRunning(t) && <Icon name="timer" fill className={`ml-1 align-[-2px] text-[14px] ${s.sub}`} />}
        {isPaused(t) && <Icon name="pause_circle" fill className={`ml-1 align-[-2px] text-[14px] ${s.sub}`} />}
        {(showQuadrant || isQuickWin(t) || t.dueDate) && (
          <span className="mt-0.5 flex flex-wrap items-center gap-1">
            {showQuadrant && <span className={`rounded-pill px-1.5 py-px text-[10px] font-extrabold ${s.box} ${s.sub}`}>{q} · {QUADRANT_LABEL[q]}</span>}
            {/* BR-50 / RU-31 */}
            {isQuickWin(t) && (
              <span className="inline-flex items-center gap-0.5 rounded-pill bg-good-bg px-1.5 py-px text-[10px] font-extrabold text-good-strong">
                <Icon name="bolt" fill className="text-[12px]" />
                Quick win
              </span>
            )}
            {/* BR-48 / RU-36 */}
            {t.dueDate && (
              <span className={`text-[10px] font-bold ${overdue ? "text-warm-label" : s.sub}`}>
                {overdue ? "Overdue · " : "Due "}
                {formatDue(t.dueDate)}
              </span>
            )}
          </span>
        )}
      </span>
      {!isRunning(t) && (
        <button
          type="button"
          onClick={() => actions.start(t)}
          aria-label={`${isPaused(t) ? "Resume" : "Start"} ${t.title}`}
          className={`grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/70 ${s.sub}`}
        >
          <Icon name="play_arrow" fill className="text-[16px]" />
        </button>
      )}
      <span className={`shrink-0 text-[11px] font-extrabold ${s.sub}`}>
        {t.estimateValue}
        {UNIT_SHORT[t.estimateUnit]}
      </span>
      <DeleteButton task={t} actions={actions} />
    </div>
  );
}

// BR-53 / BR-54: a task finished today, crossed out, with Redo.
function DoneRow({ task: t, q, actions }: { task: Task; q: Quadrant; actions: RowActions }) {
  const s = BOX_STYLE[q];
  return (
    <div className="flex items-start gap-1.5 text-[13px] leading-snug">
      <Icon name="check_circle" fill className={`mt-px text-[15px] ${s.sub}`} />
      <span className="min-w-0 flex-1 break-words text-muted line-through">
        <TaskName task={t} actions={actions} className="line-through" />
        <span className="sr-only"> (done)</span>
      </span>
      <button
        type="button"
        onClick={() => actions.redo(t)}
        aria-label={`Redo ${t.title}`}
        className={`flex h-5 shrink-0 items-center gap-0.5 rounded-pill bg-white/70 px-1.5 text-[10px] font-extrabold ${s.sub}`}
      >
        <Icon name="replay" className="text-[13px]" />
        Redo
      </button>
      <DeleteButton task={t} actions={actions} />
    </div>
  );
}

// BR-51 / BR-52 / RU-32 / RU-33: countdown clock for a running or paused task, with Pause / Resume and Mark done.
function ClockCard({ task, now, actions }: { task: Task; now: number; actions: RowActions }) {
  const left = countdownMs(task, now);
  const over = left < 0;
  const running = isRunning(task);
  const text = over ? `+${clockText(left)}` : clockText(left);
  return (
    <section aria-label={`${running ? "Running" : "Paused"}: ${task.title}`} className={`flex flex-col gap-2.5 rounded-[20px] p-3.5 ${over ? "bg-run-bg" : "bg-q2"}`}>
      <div className="flex items-start gap-2.5">
        <div className="min-w-0 flex-1">
          <p className={`text-[11px] font-extrabold uppercase tracking-[0.06em] ${over ? "text-warm-label" : "text-deep"}`}>{running ? "Running" : "Paused"}</p>
          <TaskName task={task} actions={actions} className="mt-0.5 block text-base font-extrabold" />
          <p className={`mt-0.5 text-xs ${over ? "text-warm-ink" : "text-ink-2"}`}>
            Estimate {task.estimateValue} {UNIT_LABEL[task.estimateUnit]}
            {over ? " · over time, time for a break" : ""}
          </p>
        </div>
        <DeleteButton task={task} actions={actions} className="order-last" />
        <div className="text-right">
          <p role="timer" aria-live="off" className={`font-display text-[30px] font-semibold leading-none ${over ? "text-warm-ink" : "text-deep"}`}>
            {text}
          </p>
          <p className={`mt-1 text-[11px] font-bold ${over ? "text-warm-ink" : "text-ink-2"}`}>{over ? "over" : "left"}</p>
        </div>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => (running ? actions.pause(task) : actions.start(task))}
          className="flex h-[38px] flex-1 items-center justify-center gap-1.5 rounded-tile bg-surface text-[13px] font-extrabold text-ink"
        >
          <Icon name={running ? "pause" : "play_arrow"} fill className="text-[18px]" />
          {running ? "Pause" : "Resume"}
        </button>
        <button
          type="button"
          onClick={() => actions.done(task)}
          className={`flex h-[38px] flex-1 items-center justify-center gap-1.5 rounded-tile text-[13px] font-extrabold ${over ? "bg-run-button text-run-on" : "bg-sky text-on-sky"}`}
        >
          <Icon name="task_alt" fill className="text-[18px]" />
          Mark done
        </button>
      </div>
    </section>
  );
}

// BR-20 / BR-48: add a task; BR-60 / RU-40: the same form edits an unfinished task (same checks, Cancel keeps it).
function TaskForm({
  heading,
  initial,
  submitLabel,
  onSave,
  onCancel,
}: {
  heading: string;
  initial?: Task;
  submitLabel: string;
  onSave: (fields: TaskFields) => void;
  onCancel?: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [value, setValue] = useState(initial?.estimateValue ?? 30);
  const [unit, setUnit] = useState<EstimateUnit>(initial?.estimateUnit ?? "min");
  const [urgent, setUrgent] = useState(initial?.urgent ?? false);
  const [important, setImportant] = useState(initial?.important ?? false);
  const [due, setDue] = useState(initial?.dueDate ?? "");
  const [problems, setProblems] = useState<string[]>([]);
  const idBase = initial ? `t-${initial.id}` : "t-new";

  const submit = () => {
    const p = validateTask(title, value);
    if (!isValidDueDate(due)) p.push("Pick a real date, or leave the due date empty.");
    setProblems(p);
    if (p.length) return;
    onSave({ title: title.trim(), estimateValue: value, estimateUnit: unit, urgent, important, dueDate: due || null });
    if (initial) return;
    setTitle("");
    setUrgent(false);
    setImportant(false);
    setDue("");
  };

  const chip = (on: boolean) => `cursor-pointer rounded-pill px-3 py-1.5 text-xs font-extrabold ${on ? "bg-deep text-white" : "bg-tint text-deep"}`;

  return (
    <Section title={heading}>
      <label className="flex flex-col gap-1 text-xs font-bold text-muted">
        Task
        <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${idBase}-est`} className="text-xs font-bold text-muted">Time estimate</label>
        <div className="flex flex-wrap gap-2">
          <input id={`${idBase}-est`} type="number" min={1} className={`${inputClass} min-w-0`} value={value} onChange={(e) => setValue(Number(e.target.value))} />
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
      <div className="flex flex-wrap gap-2">
        <label className={chip(urgent)}>
          <input type="checkbox" className="sr-only" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} /> Urgent
        </label>
        <label className={chip(important)}>
          <input type="checkbox" className="sr-only" checked={important} onChange={(e) => setImportant(e.target.checked)} /> Important
        </label>
      </div>
      <Problems items={problems} />
      <div className="flex flex-wrap gap-2">
        <Button onClick={submit}>{submitLabel}</Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </Section>
  );
}
