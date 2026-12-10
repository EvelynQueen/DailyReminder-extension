import { useEffect, useState } from "react";
import { send } from "../lib/messages";
import { defaultReminders, formatDuration } from "../lib/reminders";
import { TOUR_PORT, TOUR_STEPS, nextStep, prevStep } from "../lib/tour";
import { Button } from "./ui";
import { useStored } from "./useStored";
import { ApiKeySettings, NameSettings, WaterSettingsForm } from "./SettingsTab";

// F7 guided tour: 5 steps (RU-18), skip / back / next (BR-29), never auto-starts again once done or skipped (RU-19).
export function Tour({ onClose }: { onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [, saveTour] = useStored("tour", { completed: false });
  const step = TOUR_STEPS[index];
  const last = index === TOUR_STEPS.length - 1;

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
    <div className="flex w-[380px] flex-col gap-3 p-3" role="dialog" aria-label="Guided tour">
      <p className="text-xs text-slate-600">Step {index + 1} of {TOUR_STEPS.length}</p>
      <h1 className="text-lg font-semibold text-slate-900">{step.title}</h1>

      {step.id === "name" && (
        <>
          <p className="text-sm text-slate-800">What should we call you? This is optional. It stays on this device.</p>
          <NameSettings />
        </>
      )}
      {step.id === "reminders" && <ReminderStep />}
      {step.id === "water" && (
        <>
          <p className="text-sm text-slate-800">Set your daily water goal and how much you drink each time. Each water break adds to today's total.</p>
          <WaterSettingsForm compact />
        </>
      )}
      {step.id === "ai" && (
        <>
          <p className="text-sm text-slate-800">
            After each break you see a short, friendly note. With your own Claude API key the note is written by AI; without one, a built-in note is shown. Your name, notes and tasks are never sent.
          </p>
          <ApiKeySettings />
        </>
      )}
      {step.id === "extras" && (
        <p className="text-sm text-slate-800">
          Add your favourite quotes in the Quotes tab. One shows now and then, never during quiet hours. In the Tasks tab, add a task with a time estimate and press Start. If it runs over, you'll get a break suggestion.
        </p>
      )}

      <div className="flex justify-between gap-2">
        <Button variant="secondary" onClick={() => void finish()}>Skip tour</Button>
        <div className="flex gap-2">
          <Button variant="secondary" disabled={index === 0} onClick={() => setIndex(prevStep(index))}>Back</Button>
          {last ? <Button onClick={() => void finish()}>Finish</Button> : <Button onClick={() => setIndex(nextStep(index))}>Next</Button>}
        </div>
      </div>
    </div>
  );
}

function ReminderStep() {
  const [reminders, saveReminders] = useStored("reminders", defaultReminders());
  return (
    <>
      <p className="text-sm text-slate-800">Turn on the breaks you want. You can change times later in the Reminders tab.</p>
      <ul className="flex flex-col gap-2">
        {reminders.map((r) => (
          <li key={r.id}>
            <label className="flex items-center gap-2 text-sm text-slate-900">
              <input type="checkbox" checked={r.enabled} onChange={() => void saveReminders(reminders.map((x) => (x.id === r.id ? { ...x, enabled: !x.enabled } : x)))} />
              {r.name} (every {r.cycleMin} min, {formatDuration(r.durationSec)})
            </label>
          </li>
        ))}
      </ul>
    </>
  );
}
