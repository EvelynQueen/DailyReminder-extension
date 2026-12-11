import { useState } from "react";
import { KEY_PROBLEM_MESSAGE } from "../lib/aiNote";
import { newDay } from "../lib/day";
import { greeting } from "../lib/greeting";
import { send, type NoteReply } from "../lib/messages";
import { defaultSettings } from "../lib/settings";
import { amountPerWaterReminder } from "../lib/scheduler";
import { dayKey } from "../lib/time";
import { MILESTONES, formatMl, isValidDrinkAmount } from "../lib/water";
import type { MilestoneId } from "../lib/types";
import { Button, Icon, Logo, Notice, Problems } from "./ui";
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

  // BR-37 / RU-23: log a drink by hand. The background adds it, restarts the water cycle,
  // and returns a cheer-up note when a milestone is reached (BR-10).
  const [busy, setBusy] = useState(false);
  const [other, setOther] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const [cheer, setCheer] = useState<NoteReply | null>(null);
  const [added, setAdded] = useState<string | null>(null);

  const logWater = async (amountMl: number) => {
    if (!isValidDrinkAmount(amountMl)) return setProblems(["Type a whole number of ml, more than 0."]);
    setProblems([]);
    setBusy(true);
    const reply = await send({ type: "logWater", amountMl });
    setBusy(false);
    if (!reply?.ok) return setProblems(["Couldn't add the water. Try reloading DailyReminder in chrome://extensions."]);
    setAdded(`Added ${formatMl(amountMl)}.`);
    setOther("");
    setCheer(reply.note?.note.text ? reply.note : null);
  };

  // BR-38 / BR-39 / RU-25: subtract water by hand (never below 0; the water cycle restarts, RU-23).
  const subtractWater = async (amountMl: number) => {
    if (!isValidDrinkAmount(amountMl)) return setProblems(["Type a whole number of ml, more than 0."]);
    setProblems([]);
    setBusy(true);
    const reply = await send({ type: "subtractWater", amountMl });
    setBusy(false);
    if (!reply?.ok) return setProblems(["Couldn't subtract the water. Try reloading DailyReminder in chrome://extensions."]);
    setAdded(`Subtracted ${formatMl(amountMl)}.`);
    setOther("");
  };

  // BR-40 / RU-24: what the next water reminder will add, recalculated whenever the total or schedule changes.
  const [reminders] = useStored("reminders", []);
  const [schedule] = useStored("schedule", {});
  const [occurrences] = useStored("occurrences", {});
  const waterOn = reminders.some((r) => r.kind === "water" && r.enabled);
  const perReminder = amountPerWaterReminder({
    now: Date.now(),
    reminders,
    schedule,
    quietWindows: settings.quietWindows,
    waitingCount: Object.values(occurrences).filter((o) => o.kind === "water" && (o.status === "pending" || o.status === "snoozed")).length,
    goalMl: today.goalMl,
    totalMl: today.waterMl,
    perDrinkMl: settings.water.perDrinkMl,
  });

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
            <div className="flex items-start justify-between gap-2.5">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-deep">Water today</p>
                <p className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="font-display text-[40px] font-semibold leading-none">{today.waterMl.toLocaleString("en-US")}</span>
                  <span className="text-sm font-bold text-ink-2">/ {formatMl(today.goalMl)}</span>
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                {/* BR-37: one tap adds the amount per drink (design 1a). */}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void logWater(settings.water.perDrinkMl)}
                  aria-label={`Add ${formatMl(settings.water.perDrinkMl)} of water`}
                  className="flex h-10 items-center gap-1 rounded-pill bg-surface px-3.5 text-sm font-extrabold text-ink shadow-float active:scale-95 disabled:opacity-60"
                >
                  <Icon name="water_drop" fill className="text-[18px] text-ocean" />+{settings.water.perDrinkMl} ml
                </button>
                {/* BR-38: one tap subtracts the amount per drink. */}
                <button
                  type="button"
                  disabled={busy || today.waterMl === 0}
                  onClick={() => void subtractWater(settings.water.perDrinkMl)}
                  aria-label={`Subtract ${formatMl(settings.water.perDrinkMl)} of water`}
                  className="flex h-8 items-center rounded-pill bg-white/70 px-3 text-xs font-extrabold text-deep active:scale-95 disabled:opacity-50"
                >
                  −{settings.water.perDrinkMl} ml
                </button>
              </div>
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

        {/* BR-37: or type a different amount. */}
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void logWater(Number(other));
          }}
        >
          <label htmlFor="other-ml" className="text-[13px] font-bold text-ink-2">Other amount</label>
          <input
            id="other-ml"
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            placeholder="ml"
            className="h-9 w-20 rounded-tile border-2 border-outline bg-surface px-2 text-right text-sm font-bold text-ink"
            value={other}
            onChange={(e) => setOther(e.target.value)}
          />
          <span className="text-[13px] font-bold text-ink-2">ml</span>
          <Button type="submit" variant="secondary" className="ml-auto h-9 px-3" disabled={busy || other.trim() === ""}>
            Add
          </Button>
          {/* BR-38: subtract a typed amount. */}
          <Button variant="secondary" className="h-9 px-3" disabled={busy || other.trim() === "" || today.waterMl === 0} onClick={() => void subtractWater(Number(other))}>
            Subtract
          </Button>
        </form>
        {/* BR-40 / RU-24: amount the next water reminder will add. */}
        {waterOn && (
          <p className="-mt-1.5 flex items-center gap-1.5 text-[13px] text-ink-2">
            <Icon name="water_drop" fill className="text-[16px] text-ocean" />
            Next water reminder: about <span className="font-extrabold text-ink">{formatMl(perReminder)}</span>
          </p>
        )}
        <Problems items={problems} />
        <p className="sr-only" aria-live="polite">{added}</p>

        {/* RU-23 / BR-10: cheer-up note when a manual drink reaches a milestone. */}
        {cheer?.note.text && (
          <section
            aria-label="Cheer-up note"
            className="relative flex flex-col gap-2.5 rounded-hero p-4"
            style={{ background: "linear-gradient(180deg, var(--color-sky-top), var(--color-note-bottom))" }}
          >
            <div className="flex items-center gap-2">
              <span
                className={`flex items-center gap-1 rounded-pill px-[9px] py-1 text-[11px] font-extrabold ${cheer.note.source === "ai" ? "bg-deep text-white" : "bg-surface text-deep"}`}
              >
                <Icon name={cheer.note.source === "ai" ? "auto_awesome" : "chat_bubble"} fill className="text-[14px]" />
                {cheer.note.source === "ai" ? "AI note" : "Note"}
              </span>
              <button type="button" onClick={() => setCheer(null)} aria-label="Close note" className="ml-auto grid h-7 w-7 place-items-center rounded-tile text-deep hover:bg-white/60">
                <Icon name="close" className="text-[18px]" />
              </button>
            </div>
            <p className="font-display text-lg font-medium leading-[1.35]" aria-live="polite">{cheer.note.text}</p>
            {cheer.keyProblem && <Notice tone="warn">{KEY_PROBLEM_MESSAGE}</Notice>}
          </section>
        )}
      </div>
    </>
  );
}
