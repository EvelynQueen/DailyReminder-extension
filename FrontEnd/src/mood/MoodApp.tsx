import { useEffect, useState } from "react";
import { newDay } from "../lib/day";
import { send } from "../lib/messages";
import { MOOD_EMOJI, MOOD_NOTE, checkinsOf, checkpointState, type CheckpointState } from "../lib/mood";
import { defaultSettings, moodTimesOf } from "../lib/settings";
import { getItem } from "../lib/storage";
import { dayKey } from "../lib/time";
import { MoodPicker } from "../popup/MoodPicker";
import { Button, Icon } from "../popup/ui";

const index = Number(new URLSearchParams(location.search).get("i") ?? "-1");

// BR-42 / BR-45: the small window opened by "Rate mood" on a check-in notification.
export function MoodApp() {
  const [time, setTime] = useState<string | null>(null);
  const [state, setState] = useState<CheckpointState | null>(null);
  const [saved, setSaved] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Promise.all([getItem("settings"), getItem("today")]).then(([settings, stored]) => {
      const times = moodTimesOf(settings ?? defaultSettings("en"));
      const key = dayKey(new Date());
      const today = stored && stored.date === key ? stored : newDay(key, 0);
      if (index < 0 || index > 2) return setState("skipped");
      setTime(times[index]);
      setState(checkpointState(checkinsOf(today)[index], index, times, Date.now()));
    });
  }, []);

  const rate = async (rating: number) => {
    const reply = await send({ type: "rateMood", index, rating });
    if (reply?.ok) setSaved(rating);
    else setFailed(true);
  };

  if (state === null) return null;

  return (
    <div className="flex min-h-screen flex-col justify-center gap-4 bg-page p-5">
      <section
        className="flex flex-col gap-3.5 rounded-hero p-5"
        style={{ background: "linear-gradient(180deg, var(--color-sky-top), var(--color-mood-bottom))" }}
      >
        <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-deep">Mood check-in{time ? ` · ${time}` : ""}</p>
        {saved !== null ? (
          <p className="font-display text-xl font-medium" aria-live="polite">
            Thanks! Saved {MOOD_EMOJI[saved - 1]}
          </p>
        ) : state === "open" && !failed ? (
          <>
            <h1 className="font-display text-xl font-semibold">How are you feeling right now?</h1>
            <MoodPicker label="Your mood from 1 to 5" onPick={(r) => void rate(r)} />
            <div className="flex justify-between text-[11px] font-bold text-ink-2">
              <span>Drained</span>
              <span>Great</span>
            </div>
          </>
        ) : (
          <p className="font-display text-lg font-medium" aria-live="polite">
            {state === "rated" ? "This check-in is already rated." : state === "upcoming" ? "This check-in isn't open yet." : "This check-in can't be rated any more."}
          </p>
        )}
        <p className="flex items-start gap-1.5 text-xs leading-snug text-ink-2">
          <Icon name="info" className="text-[16px]" />
          {MOOD_NOTE}
        </p>
      </section>
      <Button variant="secondary" className="self-center" onClick={() => window.close()} autoFocus={saved !== null}>
        Close
      </Button>
    </div>
  );
}
