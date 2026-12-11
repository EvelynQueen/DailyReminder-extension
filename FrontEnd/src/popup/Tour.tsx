import { useEffect, useState } from "react";
import { send } from "../lib/messages";
import { defaultReminders, formatDuration } from "../lib/reminders";
import { TOUR_PORT, TOUR_STEPS, nextStep, prevStep } from "../lib/tour";
import { Icon, IconTile } from "./ui";
import { useStored } from "./useStored";
import { ApiKeySettings, NameSettings, WaterSettingsForm } from "./SettingsTab";

// Design 1g shows step 1; steps 2-5 use the same layout with a shorter hero so their content fits.
const HEADING: Partial<Record<(typeof TOUR_STEPS)[number]["id"], string>> = { name: "Hi! What should we call you?" };

// F7 guided tour: 5 steps (RU-18), skip / back / next (BR-29), never auto-starts again once done or skipped (RU-19).
export function Tour({ onClose }: { onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [, saveTour] = useStored("tour", { completed: false });
  const step = TOUR_STEPS[index];
  const last = index === TOUR_STEPS.length - 1;
  const first = index === 0;

  // RU-20: keep a port open while the tour is on screen, so no reminders fire. Reconnect if the background restarts.
  useEffect(() => {
    let port: chrome.runtime.Port | null = null;
    let closed = false;
    const connect = () => {
      port = chrome.runtime.connect({ name: TOUR_PORT });
      port.onDisconnect.addListener(() => { if (!closed) connect(); });
    };
    connect();
    return () => { closed = true; port?.disconnect(); };
  }, []);

  const finish = async () => {
    await saveTour({ completed: true });
    await send({ type: "tourEnded" });
    onClose();
  };

  return (
    <div className="flex h-full flex-col bg-page" role="dialog" aria-label="Guided tour">
      <div
        className={`relative flex shrink-0 flex-col items-center justify-center ${first ? "h-[250px]" : "h-[150px]"}`}
        style={{ background: "linear-gradient(180deg, var(--color-sky-top) 0%, var(--color-sky-bottom) 58%, var(--color-sea-top) 58%, var(--color-ocean) 100%)" }}
      >
        <p className="absolute left-[18px] top-4 rounded-pill bg-surface px-[11px] py-[5px] text-xs font-extrabold text-deep">
          Step {index + 1} of {TOUR_STEPS.length}
        </p>
        <button type="button" onClick={() => void finish()} className="absolute right-3.5 top-3 px-2 py-1.5 text-[13px] font-bold text-deep hover:underline">
          Skip tour
        </button>
        <span
          aria-hidden="true"
          className={`rounded-full ${first ? "h-[84px] w-[84px]" : "h-14 w-14"}`}
          style={{
            background: "linear-gradient(180deg, #fff 0 52%, var(--color-sky) 52% 100%)",
            boxShadow: "0 0 0 6px rgba(255,255,255,.55), 0 10px 24px rgba(11,47,66,.18)",
          }}
        />
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-auto px-6 pb-3 pt-6">
        <h1 className="font-display text-[27px] font-semibold leading-[1.15]">{HEADING[step.id] ?? step.title}</h1>

        {step.id === "name" && (
          <>
            <p className="text-sm leading-normal text-muted">We'll greet you each time you open DailyReminder. Optional, and it stays on this device.</p>
            <NameSettings variant="tour" />
          </>
        )}
        {step.id === "reminders" && <ReminderStep />}
        {step.id === "water" && (
          <>
            <p className="text-sm leading-normal text-muted">Set your daily water goal and how much you drink each time. Each water break adds to today's total.</p>
            <WaterSettingsForm compact />
          </>
        )}
        {step.id === "ai" && (
          <>
            <p className="text-sm leading-normal text-muted">
              After each break you see a short, friendly note. With your own Claude API key the note is written by AI; without one, a built-in note is shown. Your name, notes and tasks are never sent.
            </p>
            <ApiKeySettings />
          </>
        )}
        {step.id === "extras" && (
          <p className="text-sm leading-normal text-muted">
            Add your favourite quotes in Settings → My quotes. One shows now and then, never during quiet hours. In the Tasks tab, add a task with a time estimate and press Start. If it runs over, you'll get a break suggestion.
          </p>
        )}
      </div>

      <div className="flex items-center gap-1.5 px-6 pb-5 pt-2">
        {TOUR_STEPS.map((s, i) => (
          <span key={s.id} aria-hidden="true" className={`h-2 rounded-pill ${i === index ? "w-[22px] bg-deep" : "w-2 bg-off"}`} />
        ))}
        <div className="flex-1" />
        {!first && (
          <button type="button" onClick={() => setIndex(prevStep(index))} className="h-[46px] rounded-pill bg-tint px-4 text-[15px] font-extrabold text-deep">
            Back
          </button>
        )}
        <button
          type="button"
          onClick={() => (last ? void finish() : setIndex(nextStep(index)))}
          className="flex h-[46px] items-center gap-1.5 rounded-pill bg-sky px-[26px] text-[15px] font-extrabold text-on-sky"
        >
          {last ? "Finish" : "Next"}
          <Icon name={last ? "check" : "arrow_forward"} className="text-[20px]" />
        </button>
      </div>
    </div>
  );
}

function ReminderStep() {
  const [reminders, saveReminders] = useStored("reminders", defaultReminders());
  return (
    <>
      <p className="text-sm leading-normal text-muted">Turn on the breaks you want. You can change times later in the Breaks tab.</p>
      <ul className="flex flex-col gap-2">
        {reminders.map((r) => (
          <li key={r.id} className="flex items-center gap-3 rounded-card bg-surface p-3 shadow-line">
            <IconTile kind={r.kind} />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-extrabold">{r.name}</span>
              <span className="block text-xs text-muted">
                Every {r.cycleMin} min · {formatDuration(r.durationSec)}
              </span>
            </span>
            <input
              type="checkbox"
              role="switch"
              className="switch"
              aria-label={`${r.name} reminder`}
              checked={r.enabled}
              onChange={() => void saveReminders(reminders.map((x) => (x.id === r.id ? { ...x, enabled: !x.enabled } : x)))}
            />
          </li>
        ))}
      </ul>
    </>
  );
}
