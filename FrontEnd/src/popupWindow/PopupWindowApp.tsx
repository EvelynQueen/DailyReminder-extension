import { useState } from "react";
import { send } from "../lib/messages";
import { MOOD_NOTE } from "../lib/mood";
import { formatDuration } from "../lib/reminders";
import { defaultSettings, moodTimesOf } from "../lib/settings";
import type { PopupCard } from "../lib/types";
import { MoodPicker } from "../popup/MoodPicker";
import { Button, Icon, IconTile, Logo } from "../popup/ui";
import { useStored } from "../popup/useStored";

type Action = "start" | "snooze" | "skip" | "close";

// F14: the centred pop-up window (BR-57). Each item is a card stacked in this one window (BR-58).
// The background opens, fills and closes this window; closing it with X = Skip for waiting reminders (RU-38).
export function PopupWindowApp() {
  const [popup] = useStored("popup", { cards: [], windowId: null });
  const [occurrences] = useStored("occurrences", {});
  const [settings] = useStored("settings", defaultSettings("en"));
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const act = async (cardId: string, action: Action) => {
    setBusy(cardId);
    const reply = await send({ type: "popupAction", cardId, action });
    setBusy(null);
    setProblem(reply?.ok ? null : "That didn't work. Try reloading DailyReminder in chrome://extensions.");
  };

  const rate = async (index: number, rating: number, cardId: string) => {
    setBusy(cardId);
    const reply = await send({ type: "rateMood", index, rating });
    setBusy(null);
    setProblem(reply?.ok ? null : "Couldn't save the rating. This check-in may already be closed.");
  };

  return (
    <div className="flex min-h-screen flex-col gap-3 bg-page p-4">
      <header className="flex items-center gap-2">
        <Logo size={22} />
        <span className="font-display text-base font-semibold">DailyReminder</span>
      </header>
      {problem && <p role="alert" className="rounded-field bg-warm-bg px-3 py-2 text-xs font-bold text-warm-ink">{problem}</p>}
      <div className="flex flex-col gap-3" aria-live="polite">
        {popup.cards.map((card) => (
          <Card key={card.id} card={card} busy={busy === card.id} occurrence={card.kind === "reminder" ? occurrences[card.occurrenceId] : undefined} times={moodTimesOf(settings)} onAction={act} onRate={rate} />
        ))}
      </div>
    </div>
  );
}

function Card({
  card,
  busy,
  occurrence,
  times,
  onAction,
  onRate,
}: {
  card: PopupCard;
  busy: boolean;
  occurrence: { name: string; kind: "water" | "stand" | "eyes" | "custom"; durationSec: number; note: string; snoozeCount: number } | undefined;
  times: string[];
  onAction: (id: string, a: Action) => void;
  onRate: (index: number, rating: number, id: string) => void;
}) {
  const box = "flex flex-col gap-3 rounded-hero p-4 shadow-card";

  // BR-04 / RU-38: break reminder with Start break, Snooze, Skip.
  if (card.kind === "reminder") {
    if (!occurrence) return null;
    return (
      <section aria-label={`Reminder: ${occurrence.name}`} className={`${box} bg-surface`}>
        <div className="flex items-center gap-3">
          <IconTile kind={occurrence.kind} />
          <div className="min-w-0 flex-1">
            <h1 className="text-base font-extrabold">{occurrence.name}</h1>
            <p className="text-xs text-muted">Break: {formatDuration(occurrence.durationSec)}</p>
          </div>
        </div>
        {occurrence.note && <p className="rounded-tile bg-field px-3 py-2 text-[13px] text-ink-2">{occurrence.note}</p>}
        <div className="grid grid-cols-3 gap-2">
          <Button className="h-11" disabled={busy} onClick={() => onAction(card.id, "start")} autoFocus>
            Start break
          </Button>
          <Button variant="secondary" className="h-11" disabled={busy} onClick={() => onAction(card.id, "snooze")}>
            Snooze
          </Button>
          <Button variant="secondary" className="h-11" disabled={busy} onClick={() => onAction(card.id, "skip")}>
            Skip
          </Button>
        </div>
        {occurrence.snoozeCount >= 1 && <p className="text-[11px] text-muted">Snoozing again will count as skipped.</p>}
      </section>
    );
  }

  // BR-42 / RU-38: mood check-in with the 5 emojis and Snooze.
  if (card.kind === "mood") {
    return (
      <section
        aria-label="Mood check-in"
        className="flex flex-col gap-3 rounded-hero p-4 shadow-card"
        style={{ background: "linear-gradient(180deg, var(--color-sky-top), var(--color-mood-bottom))" }}
      >
        <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-deep">Mood check-in · {times[card.index]}</p>
        <h1 className="font-display text-xl font-semibold">How are you feeling right now?</h1>
        <MoodPicker label="Your mood from 1 to 5" disabled={busy} onPick={(r) => onRate(card.index, r, card.id)} />
        <div className="flex justify-between text-[11px] font-bold text-ink-2">
          <span>Drained</span>
          <span>Great</span>
        </div>
        <Button variant="outline" className="h-10 self-start" disabled={busy} onClick={() => onAction(card.id, "snooze")}>
          Snooze
        </Button>
        <p className="flex items-start gap-1.5 text-[11px] leading-snug text-ink-2">
          <Icon name="info" className="text-[15px]" />
          {MOOD_NOTE}
        </p>
      </section>
    );
  }

  // BR-59: task break suggestion with Close (closes by itself after 5 minutes, RU-39).
  if (card.kind === "suggestion") {
    return (
      <section aria-label="Time for a break" className={`${box} bg-run-bg`}>
        <div className="flex items-center gap-2">
          <Icon name="timer" fill className="text-[22px] text-warm" />
          <h1 className="font-display text-lg font-semibold">Time for a break</h1>
        </div>
        <p className="text-sm text-warm-ink">“{card.taskTitle}” has run past its estimate. Try a stand-up or look-away break.</p>
        <button
          type="button"
          disabled={busy}
          onClick={() => onAction(card.id, "close")}
          className="h-10 self-end rounded-pill bg-run-button px-4 text-sm font-extrabold text-run-on disabled:opacity-60"
        >
          Close
        </button>
      </section>
    );
  }

  // BR-59: quote with Close (closes by itself after 5 minutes, RU-39).
  return (
    <section aria-label="A quote for you" className={`${box} bg-warm-bg`}>
      <div className="flex items-start gap-2.5">
        <Icon name="format_quote" fill className="text-[24px] text-warm" />
        <p className="font-display text-lg font-medium leading-snug text-quote-ink">{card.text}</p>
      </div>
      <Button variant="secondary" className="h-10 self-end" disabled={busy} onClick={() => onAction(card.id, "close")}>
        Close
      </Button>
    </section>
  );
}
