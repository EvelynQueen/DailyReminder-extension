import { KEY_PROBLEM_MESSAGE } from "../lib/aiNote";
import { goalHit, lastSevenDays, newDay, tasksDoneOn } from "../lib/day";
import { send } from "../lib/messages";
import { defaultSettings } from "../lib/settings";
import { dayKey } from "../lib/time";
import { formatMl } from "../lib/water";
import { Notice, Section } from "./ui";
import { useStored } from "./useStored";

// F5 Daily summary (BR-16), last 7 days (BR-17), 1-5 mood check (new requirement from Q26b).
export function TodayTab() {
  const [settings] = useStored("settings", defaultSettings("en"));
  const [stored] = useStored("today", newDay(dayKey(new Date()), settings.water.goalMl));
  const [history] = useStored("history", []);
  const [tasks] = useStored("tasks", []);
  const [keyStatus] = useStored("keyStatus", "none");

  const todayKey = dayKey(new Date());
  // RU-15: if the background hasn't rolled the day over yet, show a fresh day.
  const today = stored.date === todayKey ? stored : newDay(todayKey, settings.water.goalMl);
  const tasksToday = tasksDoneOn(tasks, todayKey);
  const pct = today.goalMl > 0 ? Math.min(100, Math.round((today.waterMl / today.goalMl) * 100)) : 0;
  const week = lastSevenDays({ ...today, tasksDone: tasksToday }, history);

  return (
    <div className="flex flex-col gap-3">
      {keyStatus === "rejected" && <Notice tone="warn">{KEY_PROBLEM_MESSAGE}</Notice>}

      <Section title="Water today">
        <p className="text-sm text-slate-800">
          {formatMl(today.waterMl)} of {formatMl(today.goalMl)} {goalHit(today) && "· Goal reached!"}
        </p>
        <div role="progressbar" aria-label="Water progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="h-3 w-full rounded bg-slate-200">
          <div className="h-3 rounded bg-teal-700" style={{ width: `${pct}%` }} />
        </div>
      </Section>

      <Section title="Today's summary">
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm text-slate-800">
          <dt>Done</dt><dd className="font-semibold">{today.done}</dd>
          <dt>Snoozed</dt><dd className="font-semibold">{today.snoozed}</dd>
          <dt>Skipped</dt><dd className="font-semibold">{today.skipped}</dd>
          <dt>Missed</dt><dd className="font-semibold">{today.missed}</dd>
          <dt>Tasks done</dt><dd className="font-semibold">{tasksToday}</dd>
        </dl>
      </Section>

      <Section title="How was your energy today?">
        <div role="radiogroup" aria-label="Energy from 1 (low) to 5 (high)" className="flex gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={today.mood === n}
              onClick={() => void send({ type: "setMood", value: n })}
              className={`h-9 w-9 rounded-full border text-sm font-semibold ${today.mood === n ? "border-teal-700 bg-teal-700 text-white" : "border-slate-400 text-slate-900 hover:bg-slate-100"}`}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-600">1 = very low, 5 = great. Saved on this device only.</p>
      </Section>

      <Section title="Last 7 days">
        <table className="w-full text-left text-xs text-slate-800">
          <thead>
            <tr className="border-b border-slate-300">
              <th scope="col" className="py-1">Day</th>
              <th scope="col">Done</th>
              <th scope="col">Missed</th>
              <th scope="col">Water</th>
              <th scope="col">Goal</th>
              <th scope="col">Mood</th>
            </tr>
          </thead>
          <tbody>
            {week.map((d) => (
              <tr key={d.date} className="border-b border-slate-200">
                <th scope="row" className="py-1 font-normal">{d.date.slice(5)}</th>
                <td>{d.done}</td>
                <td>{d.missed}</td>
                <td>{formatMl(d.waterMl)}</td>
                <td>{goalHit(d) ? "Yes" : "No"}</td>
                <td>{d.mood ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
    </div>
  );
}
