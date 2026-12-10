import { useEffect, useState } from "react";
import { KEY_PROBLEM_MESSAGE } from "../lib/aiNote";
import { send, type NoteReply } from "../lib/messages";
import { getItem } from "../lib/storage";
import type { Occurrence } from "../lib/types";
import { Button, Notice } from "../popup/ui";

const occId = new URLSearchParams(location.search).get("occ") ?? "";

const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

// The small break window (Q7): countdown of the break duration (Q6), then a Done button (Q7a),
// then the note (BR-13, Done only per Q14). The break was already counted as Done when "Start break" was pressed (Q7c).
export function BreakApp() {
  const [occ, setOcc] = useState<Occurrence | null | undefined>(undefined);
  const [left, setLeft] = useState(0);
  const [phase, setPhase] = useState<"countdown" | "ready" | "loading" | "note">("countdown");
  const [reply, setReply] = useState<NoteReply | null>(null);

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

  const done = async () => {
    setPhase("loading");
    const r = await send({ type: "getNote", occurrenceId: occId });
    setReply(r ?? null);
    setPhase("note");
  };

  if (occ === undefined) return null;
  if (occ === null) {
    return (
      <div className="flex flex-col gap-3 p-4">
        <p className="text-base text-slate-900">This break has already finished.</p>
        <Button onClick={() => window.close()}>Close</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 p-4 text-center">
      <h1 className="text-xl font-semibold text-slate-900">{occ.name}</h1>
      {occ.note && <p className="text-sm text-slate-700">{occ.note}</p>}

      {phase === "countdown" && (
        <p role="timer" aria-live="off" className="text-5xl font-bold text-teal-800">{mmss(left)}</p>
      )}
      {phase === "ready" && (
        <>
          <p className="text-base text-slate-900" aria-live="polite">Time's up. Nice break!</p>
          <Button className="px-6 py-2 text-base" onClick={() => void done()} autoFocus>Done</Button>
        </>
      )}
      {phase === "loading" && <p className="text-sm text-slate-700" aria-live="polite">Getting your note…</p>}
      {phase === "note" && (
        <>
          {reply?.note.text && <p className="text-lg text-slate-900" aria-live="polite">{reply.note.text}</p>}
          {reply?.keyProblem && <Notice tone="warn">{KEY_PROBLEM_MESSAGE}</Notice>}
          <Button onClick={() => window.close()} autoFocus>Close</Button>
        </>
      )}
    </div>
  );
}
