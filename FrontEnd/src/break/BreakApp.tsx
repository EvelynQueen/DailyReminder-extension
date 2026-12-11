import { useEffect, useState } from "react";
import { KEY_PROBLEM_MESSAGE } from "../lib/aiNote";
import { send, type NoteReply } from "../lib/messages";
import { getItem } from "../lib/storage";
import { formatMl } from "../lib/water";
import type { Occurrence, ReminderKind } from "../lib/types";
import { Button, Icon, Notice } from "../popup/ui";

const occId = new URLSearchParams(location.search).get("occ") ?? "";

const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

// Design 1c: the label and its colour for each break type.
const BREAK_LABEL: Record<Exclude<ReminderKind, "custom">, string> = { water: "Water break", stand: "Stand-up break", eyes: "Look-away break" };
const LABEL_COLOUR: Record<ReminderKind, string> = { water: "text-deep", stand: "text-good", eyes: "text-deep", custom: "text-warm" };
const PROGRESS_NOUN: Record<Exclude<ReminderKind, "water">, string> = { stand: "stand-ups", eyes: "look-away breaks", custom: "done" };

// The small break window (Q7): countdown of the break duration (Q6), then a Done button (Q7a),
// then the note (BR-13, Done only per Q14). The break was already counted as Done when "Start break" was pressed (Q7c).
export function BreakApp() {
  const [occ, setOcc] = useState<Occurrence | null | undefined>(undefined);
  const [left, setLeft] = useState(0);
  const [phase, setPhase] = useState<"countdown" | "ready" | "loading" | "note">("countdown");
  const [reply, setReply] = useState<NoteReply | null>(null);
  // Display only (design 1c): note language and today's progress, read from what the app already saved.
  const [langLabel, setLangLabel] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);

  useEffect(() => {
    getItem("occurrences").then((all) => {
      const found = all?.[occId] ?? null;
      setOcc(found);
      if (found) setLeft(found.durationSec);
    });
  }, []);

  useEffect(() => {
    if (!occ || phase !== "countdown") return;
    if (left <= 0) {
      setPhase("ready");
      return;
    }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [occ, left, phase]);

  const readProgress = async (o: Occurrence) => {
    const [settings, today] = await Promise.all([getItem("settings"), getItem("today")]);
    setLangLabel(settings?.language === "vi" ? "Tiếng Việt" : "English");
    if (!today) return;
    if (o.kind === "water") {
      setProgress(`${formatMl(today.waterMl)} of ${formatMl(today.goalMl)} today`);
    } else {
      const s = today.byReminder[o.reminderId] ?? { done: 0, shown: 0 };
      setProgress(o.kind === "custom" ? `${s.done} of ${s.shown} done today` : `${s.done} of ${s.shown} ${PROGRESS_NOUN[o.kind]} today`);
    }
  };

  const done = async () => {
    setPhase("loading");
    const r = await send({ type: "getNote", occurrenceId: occId });
    setReply(r ?? null);
    if (occ) await readProgress(occ);
    setPhase("note");
  };

  if (occ === undefined) return null;
  if (occ === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-page p-6 text-center">
        <p className="font-display text-xl font-medium text-ink">This break has already finished.</p>
        <Button onClick={() => window.close()}>Close</Button>
      </div>
    );
  }

  const label = occ.kind === "custom" ? occ.name : BREAK_LABEL[occ.kind];
  const deg = occ.durationSec > 0 ? Math.round((left / occ.durationSec) * 360) : 0;
  const isAi = reply?.note.source === "ai";

  return (
    <div className="flex min-h-screen flex-col justify-center bg-page p-4">
      {phase === "countdown" || phase === "ready" ? (
        <section className="flex flex-col items-center gap-3.5 rounded-hero bg-surface p-[22px] text-center shadow-card">
          <h1 className={`text-xs font-extrabold uppercase tracking-[0.08em] ${LABEL_COLOUR[occ.kind]}`}>{label}</h1>

          {/* Q6: the ring empties as the break runs. */}
          <div
            className="grid h-[184px] w-[184px] place-items-center rounded-full"
            style={{ background: `conic-gradient(var(--color-sky) ${deg}deg, var(--color-track) 0)` }}
          >
            <div className="flex h-[154px] w-[154px] flex-col items-center justify-center gap-1 rounded-full bg-surface">
              <p role="timer" aria-live="off" className="font-display text-[46px] font-semibold leading-none text-ink">{mmss(left)}</p>
              <p className="text-xs text-muted">of {mmss(occ.durationSec)}</p>
            </div>
          </div>

          {occ.note && <p className="max-w-[250px] text-sm leading-snug text-ink-2">Your note: “{occ.note}”</p>}

          {phase === "countdown" ? (
            <p className="flex items-center gap-1.5 text-xs font-bold text-good">
              <Icon name="check_circle" fill className="text-[16px]" />
              Already counted as done. Done button appears at 0:00.
            </p>
          ) : (
            <>
              <p className="flex items-center gap-1.5 text-[13px] font-bold text-good" aria-live="polite">
                <Icon name="check_circle" fill className="text-[16px]" />
                Time's up. Nice break!
              </p>
              <Button className="h-11 w-full text-[15px]" onClick={() => void done()} autoFocus>
                Done
              </Button>
            </>
          )}
        </section>
      ) : (
        <section
          className="flex flex-col gap-3 rounded-hero p-5"
          style={{ background: "linear-gradient(180deg, var(--color-sky-top), var(--color-note-bottom))" }}
        >
          <div className="flex items-center gap-2">
            <span className={`flex items-center gap-1 rounded-pill px-[9px] py-1 text-[11px] font-extrabold ${isAi ? "bg-deep text-white" : "bg-surface text-deep"}`}>
              <Icon name={isAi ? "auto_awesome" : "chat_bubble"} fill className="text-[14px]" />
              {isAi ? "AI note" : "Note"}
            </span>
            {langLabel && <span className="text-xs text-ink-2">{langLabel}</span>}
          </div>

          {phase === "loading" && <p className="font-display text-xl font-medium text-ink-2" aria-live="polite">Getting your note…</p>}
          {phase === "note" && reply?.note.text && (
            <p className="font-display text-xl font-medium leading-[1.35] text-ink" aria-live="polite">{reply.note.text}</p>
          )}
          {phase === "note" && reply?.keyProblem && <Notice tone="warn">{KEY_PROBLEM_MESSAGE}</Notice>}

          {phase === "note" && (
            <div className="flex items-center justify-between gap-2.5">
              <span className="text-[13px] font-extrabold text-deep">{progress}</span>
              <button type="button" onClick={() => window.close()} autoFocus className="h-[38px] rounded-pill bg-surface px-4 text-sm font-extrabold text-ink">
                Back to work
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
