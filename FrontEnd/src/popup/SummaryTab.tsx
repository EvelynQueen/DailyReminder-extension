import { goalHit, lastSevenDays, newDay, tasksDoneOn } from "../lib/day";
import { send } from "../lib/messages";
import { defaultSettings } from "../lib/settings";
import { dayKey } from "../lib/time";
import { formatMl } from "../lib/water";
import type { DayRecord } from "../lib/types";
import { Icon, ScreenBody, ScreenHeader } from "./ui";
import { useStored } from "./useStored";

const asDate = (d: DayRecord) => new Date(`${d.date}T12:00:00`);

// Design 1e "Summary": daily summary (BR-16), last 7 days (BR-17), 1-5 mood check (BR-36).
// Same data as before; it used to live on the Today tab.
export function SummaryTab() {
  const [settings] = useStored("settings", defaultSettings("en"));
  const [stored] = useStored("today", newDay(dayKey(new Date()), settings.water.goalMl));
  const [history] = useStored("history", []);
  const [tasks] = useStored("tasks", []);

  const todayKey = dayKey(new Date());
  const today = stored.date === todayKey ? stored : newDay(todayKey, settings.water.goalMl);
  const tasksToday = tasksDoneOn(tasks, todayKey);
  const pct = today.goalMl > 0 ? Math.min(100, Math.round((today.waterMl / today.goalMl) * 100)) : 0;
  const week = lastSevenDays({ ...today, tasksDone: tasksToday }, history);
  const hitCount = week.filter(goalHit).length;
  const dateLabel = new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  const tiles = [
    { label: "Done", value: today.done, strong: true },
    { label: "Snoozed", value: today.snoozed },
    { label: "Skipped", value: today.skipped },
    { label: "Missed", value: today.missed },
  ];

  return (
    <>
      <ScreenHeader title="Summary" side={<span className="text-[13px] font-bold text-muted">{dateLabel}</span>} />
      <ScreenBody>
        <dl className="grid grid-cols-4 gap-1.5">
          {tiles.map((t) => (
            <div key={t.label} className={`flex flex-col-reverse rounded-field px-2 py-2.5 text-center ${t.strong ? "bg-good-bg text-good-strong" : "bg-surface shadow-line"}`}>
              <dt className={`mt-1 text-[11px] ${t.strong ? "font-extrabold" : "font-bold text-muted"}`}>{t.label}</dt>
              <dd className="font-display text-[26px] font-semibold leading-none">{t.value}</dd>
            </div>
          ))}
        </dl>

        <section className="flex flex-col gap-2.5 rounded-card bg-surface p-3.5 shadow-line">
          <div className="flex items-baseline gap-2">
            <h2 className="flex-1 text-sm font-extrabold">Water</h2>
            <span className="font-display text-base font-semibold">{today.waterMl.toLocaleString("en-US")}</span>
            <span className="text-xs text-muted">/ {formatMl(today.goalMl)}</span>
          </div>
          <div role="progressbar" aria-label="Water progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="h-2.5 overflow-hidden rounded-pill bg-track">
            <div className="h-full rounded-pill transition-[width] duration-500" style={{ width: `${pct}%`, background: "linear-gradient(90deg, var(--color-sea-top), var(--color-ocean))" }} />
          </div>
          <div className="flex items-center gap-2 border-t border-divider pt-1 text-[13px]">
            <Icon name="task_alt" fill className="text-[18px] text-good" />
            <span className="flex-1 font-bold">Tasks done</span>
            <span className="font-display text-base font-semibold">{tasksToday}</span>
          </div>
        </section>

        <section className="flex flex-col gap-2.5 rounded-card bg-surface p-3.5 shadow-line">
          <div className="flex items-baseline">
            <h2 className="flex-1 text-sm font-extrabold">Last 7 days</h2>
            <span className="text-xs text-muted">Water goal hit {hitCount} of {week.length}</span>
          </div>
          <div aria-hidden="true" className="grid h-[84px] grid-cols-7 items-end gap-2">
            {week.map((d) => {
              const isToday = d.date === todayKey;
              const h = d.goalMl > 0 ? Math.min(100, (d.waterMl / d.goalMl) * 100) : 0;
              const bg = isToday ? "var(--color-sky)" : goalHit(d) ? "var(--color-ocean)" : "var(--color-bar)";
              return (
                <div key={d.date} className="flex h-full flex-col items-center justify-end gap-[5px]">
                  <div className="w-full rounded-[8px]" style={{ height: `${Math.max(8, h)}%`, background: bg }} />
                  <span className={`text-[11px] font-extrabold ${isToday ? "text-deep" : "text-subtle"}`}>
                    {asDate(d).toLocaleDateString("en-US", { weekday: "narrow" })}
                  </span>
                </div>
              );
            })}
          </div>
          {/* Screen readers get the full numbers for each day (the chart above is visual only). */}
          <ul className="sr-only">
            {week.map((d) => (
              <li key={d.date}>
                {asDate(d).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}: {formatMl(d.waterMl)} of{" "}
                {formatMl(d.goalMl)}, goal {goalHit(d) ? "hit" : "not hit"}, {d.done} done, {d.missed} missed, mood {d.mood ?? "not set"}.
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-2.5 rounded-card p-3.5" style={{ background: "linear-gradient(180deg, var(--color-sky-top), var(--color-mood-bottom))" }}>
          <h2 id="mood-label" className="font-display text-base font-semibold">How's your energy today?</h2>
          <div role="radiogroup" aria-labelledby="mood-label" className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={today.mood === n}
                aria-label={`${n} of 5`}
                onClick={() => void send({ type: "setMood", value: n })}
                className={`h-11 rounded-field font-display text-lg font-semibold transition-colors ${today.mood === n ? "bg-deep text-white" : "bg-surface text-ink"}`}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="flex justify-between text-[11px] font-bold text-ink-2">
            <span>Drained</span>
            <span>Full of energy</span>
          </div>
        </section>
      </ScreenBody>
    </>
  );
}
