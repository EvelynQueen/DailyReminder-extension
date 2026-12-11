import { KEY_PROBLEM_MESSAGE } from "../lib/aiNote";
import { newDay } from "../lib/day";
import { greeting } from "../lib/greeting";
import { defaultSettings } from "../lib/settings";
import { dayKey } from "../lib/time";
import { MILESTONES, formatMl } from "../lib/water";
import type { MilestoneId } from "../lib/types";
import { Icon, Logo, Notice } from "./ui";
import { useStored } from "./useStored";

const MILESTONE_LABEL: Record<MilestoneId, string> = { quarter: "¼", third: "⅓", half: "½", goal: "Goal" };

// Design 1a "Today": greeting (BR-25, RU-16) and the water card (BR-08 to BR-10) as a rising "horizon".
export function TodayTab({ onOpenSettings }: { onOpenSettings: () => void }) {
  const [settings] = useStored("settings", defaultSettings("en"));
  const [stored] = useStored("today", newDay(dayKey(new Date()), settings.water.goalMl));
  const [keyStatus] = useStored("keyStatus", "none");
  const [profile] = useStored("profile", { name: null });

  const todayKey = dayKey(new Date());
  // RU-15: if the background hasn't rolled the day over yet, show a fresh day.
  const today = stored.date === todayKey ? stored : newDay(todayKey, settings.water.goalMl);
  const pct = today.goalMl > 0 ? Math.min(100, Math.round((today.waterMl / today.goalMl) * 100)) : 0;

  // RU-16: "Good afternoon, Evelyn" is shown on two lines like the design; "Hello there" on one.
  const hello = greeting(profile.name, new Date());
  const comma = hello.indexOf(", ");
  const smallLine = comma >= 0 ? hello.slice(0, comma + 1) : null;
  const bigLine = comma >= 0 ? hello.slice(comma + 2) : hello;

  return (
    <>
      <header className="flex items-center gap-2.5 px-[var(--gutter)] pb-1 pt-4">
        <Logo />
        <span className="flex-1 font-display text-base font-semibold">DailyReminder</span>
        <button type="button" onClick={onOpenSettings} aria-label="Settings" className="grid h-9 w-9 place-items-center rounded-tile bg-tint text-deep">
          <Icon name="settings" className="text-[20px]" />
        </button>
      </header>

      <div className="flex flex-1 flex-col gap-3.5 overflow-auto px-[var(--gutter)] pb-4 pt-2">
        <div>
          {smallLine && <p className="text-sm text-muted">{smallLine}</p>}
          <p className="font-display text-[30px] font-semibold leading-[1.1]">{bigLine}</p>
        </div>

        {keyStatus === "rejected" && <Notice tone="warn">{KEY_PROBLEM_MESSAGE}</Notice>}

        <section
          aria-label="Water today"
          className="relative h-[176px] shrink-0 overflow-hidden rounded-hero"
          style={{ background: "linear-gradient(180deg, var(--color-sky-top) 0%, var(--color-sky-bottom) 100%)" }}
        >
          <div
            role="progressbar"
            aria-label="Water progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            className="absolute bottom-0 left-[-12%] right-[-12%] transition-[height] duration-700"
            style={{
              height: `${Math.max(10, pct * 0.92)}%`,
              background: "linear-gradient(180deg, var(--color-sea-top) 0%, var(--color-sea-bottom) 100%)",
              borderRadius: "50% 50% 0 0 / 18px 18px 0 0",
            }}
          />
          <div className="absolute inset-0 flex flex-col px-[18px] py-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-deep">Water today</p>
              <p className="mt-0.5 flex items-baseline gap-1.5">
                <span className="font-display text-[40px] font-semibold leading-none">{today.waterMl.toLocaleString("en-US")}</span>
                <span className="text-sm font-bold text-ink-2">/ {formatMl(today.goalMl)}</span>
              </p>
            </div>
            <div className="flex-1" />
            {/* BR-10: milestones 1/4, 1/3, 1/2 and the goal. */}
            <div className="flex items-center gap-1.5">
              {MILESTONES.map((m) => {
                const reached = today.goalMl > 0 && today.waterMl >= today.goalMl * m.fraction;
                return (
                  <span
                    key={m.id}
                    className={`rounded-pill px-2.5 py-1 text-xs font-extrabold transition-colors ${reached ? "bg-ink text-white" : "bg-white/80 text-ink"}`}
                  >
                    {MILESTONE_LABEL[m.id]}
                    <span className="sr-only">{reached ? " reached" : " not reached yet"}</span>
                  </span>
                );
              })}
              <span className="ml-auto font-display text-[15px] font-semibold">{pct}%</span>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
