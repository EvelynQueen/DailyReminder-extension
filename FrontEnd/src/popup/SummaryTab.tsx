import { useEffect, useState } from "react";
import { HISTORY_DAYS, SUMMARY_DAYS, goalHit, taskWeekStats, hasWaterStar, lastSevenDays, newDay, tasksDoneOn, waterLog } from "../lib/day";
import { send } from "../lib/messages";
import { MOOD_EMOJI, MOOD_NOTE, canRate, checkinsOf, checkpointState, moodAverage, moodTrend, nearestEmoji, type Trend } from "../lib/mood";
import { defaultSettings, moodTimesOf } from "../lib/settings";
import { dayKey, dayKeyDaysAgo } from "../lib/time";
import { formatMl } from "../lib/water";
import type { DayRecord } from "../lib/types";
import { MoodPicker } from "./MoodPicker";
import { Icon, ScreenBody, ScreenHeader } from "./ui";
import { useStored } from "./useStored";

const asDate = (d: DayRecord) => new Date(`${d.date}T12:00:00`);

// Design 1e "Summary": daily summary (BR-16), last 7 days (BR-17), mood check-ins (BR-43, replaces BR-36).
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
        </section>

        <TasksDone todayKey={todayKey} tasksToday={tasksToday} history={history} />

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
          {/* BR-43: each day's mood average under the bars. */}
          <div aria-hidden="true" className="-mt-1.5 grid grid-cols-7 gap-2 text-center text-[10px] font-bold text-ink-2">
            {week.map((d) => {
              const a = moodAverage(checkinsOf(d));
              return <span key={d.date}>{a === null ? "–" : nearestEmoji(a)}</span>;
            })}
          </div>
          {/* Screen readers get the full numbers for each day (the chart above is visual only). */}
          <ul className="sr-only">
            {week.map((d) => (
              <li key={d.date}>
                {asDate(d).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}: {formatMl(d.waterMl)} of{" "}
                {formatMl(d.goalMl)}, goal {goalHit(d) ? "hit" : "not hit"}, {d.done} done, {d.missed} missed, mood average {moodAverage(checkinsOf(d))?.toFixed(1) ?? "not rated"}.
              </li>
            ))}
          </ul>
        </section>

        <WaterLog today={today} history={history} />

        <MoodCheckins
          today={today}
          yesterday={history.find((d) => d.date === dayKeyDaysAgo(new Date(), 1)) ?? null}
          times={moodTimesOf(settings)}
        />
      </ScreenBody>
    </>
  );
}

// F22 / BR-68 / RU-48: tasks done today, this week (Mon to today), last week, and per day Mon-Sun.
function TasksDone({ todayKey, tasksToday, history }: { todayKey: string; tasksToday: number; history: DayRecord[] }) {
  const s = taskWeekStats(todayKey, tasksToday, history);
  const rows = [
    { label: "Today", value: s.today },
    { label: "This week", value: s.thisWeek },
    { label: "Last week", value: s.lastWeek },
  ];
  return (
    <section aria-labelledby="tasks-done-title" className="flex flex-col gap-2.5 rounded-card bg-surface p-3.5 shadow-line">
      <h2 id="tasks-done-title" className="flex items-center gap-1.5 text-sm font-extrabold">
        <Icon name="task_alt" fill className="text-[18px] text-good" />
        Tasks done
      </h2>
      <dl className="grid grid-cols-3 gap-1.5">
        {rows.map((r) => (
          <div key={r.label} className="flex flex-col-reverse rounded-field bg-field px-2 py-2 text-center">
            <dt className="mt-1 text-[11px] font-bold text-muted">{r.label}</dt>
            <dd className="font-display text-[22px] font-semibold leading-none">{r.value}</dd>
          </div>
        ))}
      </dl>
      <ul aria-label="This week, per day" className="grid grid-cols-7 gap-1 text-center">
        {s.days.map((d) => {
          const isToday = d.date === todayKey;
          const name = new Date(`${d.date}T12:00:00`).toLocaleDateString("en-US", { weekday: "short" });
          return (
            <li key={d.date} className={`flex flex-col gap-0.5 rounded-field py-1 ${isToday ? "bg-tint" : ""}`}>
              <span className={`text-[10px] font-extrabold ${isToday ? "text-deep" : "text-subtle"}`}>{name}</span>
              <span className="text-sm font-extrabold">{d.count ?? "·"}</span>
              {d.count === null && <span className="sr-only">not yet</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// F19 / BR-65: water log, newest first, 7 days by default, up to 30; star on goal-hit days (RU-45).
function WaterLog({ today, history }: { today: DayRecord; history: DayRecord[] }) {
  const [all, setAll] = useState(false);
  const full = waterLog(today, history, HISTORY_DAYS);
  const rows = all ? full : full.slice(0, SUMMARY_DAYS);
  return (
    <section aria-labelledby="water-log-title" className="flex flex-col gap-2 rounded-card bg-surface p-3.5 shadow-line">
      <div className="flex items-baseline">
        <h2 id="water-log-title" className="flex-1 text-sm font-extrabold">Water log</h2>
        <span className="text-xs text-muted">⭐ = goal hit</span>
      </div>
      <ul className="flex flex-col">
        {rows.map((d) => (
          <li key={d.date} className="flex items-center gap-2 border-b border-line py-1.5 text-[13px] last:border-b-0">
            <span className="w-[92px] font-bold text-ink-2">
              {d.date === today.date ? "Today" : asDate(d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
            </span>
            <span className="flex-1 text-right">
              <span className="font-extrabold">{d.waterMl.toLocaleString("en-US")}</span>
              <span className="text-muted"> / {formatMl(d.goalMl)}</span>
            </span>
            <span className="w-5 text-center">
              {hasWaterStar(d) ? <span role="img" aria-label="Goal hit">⭐</span> : <span className="sr-only">Goal not hit</span>}
            </span>
          </li>
        ))}
      </ul>
      {full.length > SUMMARY_DAYS && (
        <button type="button" onClick={() => setAll(!all)} aria-expanded={all} className="self-center rounded-pill bg-tint px-3 py-1.5 text-xs font-extrabold text-deep">
          {all ? "Show less" : `Show ${HISTORY_DAYS} days`}
        </button>
      )}
    </section>
  );
}

const TREND: Record<Trend, { icon: string; text: string }> = {
  up: { icon: "trending_up", text: "Up from yesterday" },
  down: { icon: "trending_down", text: "Down from yesterday" },
  same: { icon: "trending_flat", text: "Same as yesterday" },
};

// F10: today's 3 check-ins (BR-42, RU-26; BR-64 / RU-44: rate a missed one or change a rating until midnight), average + emoji (RU-28), trend (RU-29), note (BR-45). Replaces BR-36.
function MoodCheckins({ today, yesterday, times }: { today: DayRecord; yesterday: DayRecord | null; times: string[] }) {
  const [now, setNow] = useState(Date.now());
  const [picking, setPicking] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const entries = checkinsOf(today);
  const avg = moodAverage(entries);
  const trend = moodTrend(avg, yesterday ? moodAverage(checkinsOf(yesterday)) : null);

  const rate = async (index: number, rating: number) => {
    const reply = await send({ type: "rateMood", index, rating });
    setPicking(null);
    setProblem(reply?.ok ? null : "Couldn't save the rating. Try reloading DailyReminder in chrome://extensions.");
  };

  return (
    <section
      aria-labelledby="mood-title"
      className="flex flex-col gap-2.5 rounded-card p-3.5"
      style={{ background: "linear-gradient(180deg, var(--color-sky-top), var(--color-mood-bottom))" }}
    >
      <div className="flex items-baseline gap-2">
        <h2 id="mood-title" className="flex-1 font-display text-base font-semibold">Mood check-ins</h2>
        {avg !== null ? (
          <span className="font-display text-base font-semibold">
            {avg.toFixed(1)} <span aria-hidden="true">{nearestEmoji(avg)}</span>
            <span className="sr-only"> average today</span>
          </span>
        ) : (
          <span className="text-xs font-bold text-ink-2">No ratings yet</span>
        )}
      </div>
      {trend && (
        <p className="-mt-1.5 flex items-center gap-1 text-xs font-bold text-deep">
          <Icon name={TREND[trend].icon} className="text-[18px]" />
          {TREND[trend].text}
        </p>
      )}

      <ul className="grid grid-cols-3 gap-1.5">
        {entries.map((e, i) => {
          const state = checkpointState(e, i, times, now);
          const rateable = canRate(e, i, times, now); // RU-44
          const toggle = () => setPicking(picking === i ? null : i);
          return (
            <li key={times[i]} className="flex flex-col items-center gap-1 rounded-field bg-surface px-2 py-2 text-center">
              <span className="text-[11px] font-bold text-muted">{times[i]}</span>
              {/* RU-44: tap a rating to change it */}
              {state === "rated" && e.rating !== null && (
                <button
                  type="button"
                  onClick={toggle}
                  disabled={!rateable}
                  aria-expanded={picking === i}
                  aria-label={`Rated ${e.rating} of 5. Change rating for ${times[i]}`}
                  title="Tap to change"
                  className="rounded-tile px-1 text-2xl leading-none hover:bg-tint"
                >
                  {MOOD_EMOJI[e.rating - 1]}
                </button>
              )}
              {state === "skipped" && <span className="text-xs font-extrabold text-subtle">Skipped</span>}
              {/* RU-44: a missed check-in can still be rated until midnight */}
              {state === "skipped" && rateable && (
                <button
                  type="button"
                  onClick={toggle}
                  aria-expanded={picking === i}
                  aria-label={`Rate the missed ${times[i]} check-in`}
                  className="rounded-pill bg-tint px-3 py-1 text-xs font-extrabold text-deep"
                >
                  Rate
                </button>
              )}
              {state === "upcoming" && <span className="text-xs font-extrabold text-subtle">Not yet</span>}
              {state === "open" && (
                <button
                  type="button"
                  onClick={toggle}
                  aria-expanded={picking === i}
                  className="rounded-pill bg-sky px-3 py-1 text-xs font-extrabold text-on-sky"
                >
                  Rate
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {picking !== null && <MoodPicker label={`Your mood for ${times[picking]}`} onPick={(r) => void rate(picking, r)} />}
      {problem && <p role="alert" className="text-xs font-bold text-error">{problem}</p>}
      <p className="text-[11px] leading-snug text-ink-2">{MOOD_NOTE}</p>
    </section>
  );
}
