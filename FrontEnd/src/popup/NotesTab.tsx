import { useState } from "react";
import {
  DEFAULT_NOTE_COLOUR,
  NOTE_COLOURS,
  NOTE_MAX_CHARS,
  NOTES_FULL_MESSAGE,
  addNote,
  canAddNote,
  deleteNote,
  editNote,
  searchNotes,
  togglePin,
  validateNote,
} from "../lib/notes";
import { newId } from "../lib/time";
import type { Note, NoteColour } from "../lib/types";
import { Button, Icon, Notice, Problems, ScreenBody, ScreenHeader, inputClass } from "./ui";
import { useStored } from "./useStored";

// F24 sticky notes (BR-70 to BR-74). All rules live in src/lib/notes.ts (RU-50 to RU-52); this screen only shows them.

const COLOUR_STYLE: Record<NoteColour, { card: string; dot: string; label: string }> = {
  yellow: { card: "bg-sticky-yellow", dot: "bg-sticky-yellow-dot", label: "Yellow" },
  pink: { card: "bg-sticky-pink", dot: "bg-sticky-pink-dot", label: "Pink" },
  blue: { card: "bg-sticky-blue", dot: "bg-sticky-blue-dot", label: "Blue" },
  green: { card: "bg-sticky-green", dot: "bg-sticky-green-dot", label: "Green" },
  purple: { card: "bg-sticky-purple", dot: "bg-sticky-purple-dot", label: "Purple" },
};

export function NotesTab() {
  const [notes, saveNotes] = useStored("notes", []);
  const [query, setQuery] = useState("");
  // "new" = the Add editor is open; a note id = that note is being edited.
  const [editing, setEditing] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const full = !canAddNote(notes);
  const shown = searchNotes(notes, query); // RU-50 order, RU-52 search

  // BR-71 / BR-72: returns the problems to show; an empty list means it was saved.
  const save = async (id: string, text: string, colour: NoteColour): Promise<string[]> => {
    const now = Date.now();
    const next = id === "new" ? addNote(notes, newId(), text, colour, now) : editNote(notes, id, text, colour, now);
    if (!next) return id === "new" && full ? [NOTES_FULL_MESSAGE] : validateNote(text);
    await saveNotes(next);
    setEditing(null);
    return [];
  };

  return (
    <>
      <ScreenHeader
        title="Notes"
        side={
          <Button className="h-9" disabled={full || editing !== null} onClick={() => setEditing("new")}>
            <Icon name="add" className="text-[18px]" />
            Add note
          </Button>
        }
      />
      <ScreenBody>
        {full && <Notice tone="warn">{NOTES_FULL_MESSAGE}</Notice>}

        {/* BR-74 / RU-52 */}
        <label className="relative block">
          <span className="sr-only">Search notes</span>
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-subtle" />
          <input type="search" placeholder="Search notes" className={`${inputClass} pl-9`} value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>

        {editing === "new" && <NoteEditor initialText="" initialColour={DEFAULT_NOTE_COLOUR} onSave={(t, c) => save("new", t, c)} onCancel={() => setEditing(null)} />}

        {notes.length === 0 && editing !== "new" && <p className="text-sm text-muted">No notes yet.</p>}
        {notes.length > 0 && shown.length === 0 && <p className="text-sm text-muted">No notes match your search.</p>}

        {shown.map((n) =>
          editing === n.id ? (
            <NoteEditor key={n.id} initialText={n.text} initialColour={n.colour} onSave={(t, c) => save(n.id, t, c)} onCancel={() => setEditing(null)} />
          ) : confirmId === n.id ? (
            // BR-73: confirm in place; no undo.
            <ConfirmDeleteNote
              key={n.id}
              onDelete={() => {
                void saveNotes(deleteNote(notes, n.id));
                setConfirmId(null);
              }}
              onCancel={() => setConfirmId(null)}
            />
          ) : (
            <NoteCard
              key={n.id}
              note={n}
              busy={editing !== null}
              onPin={() => void saveNotes(togglePin(notes, n.id))}
              onEdit={() => {
                setConfirmId(null);
                setEditing(n.id);
              }}
              onDelete={() => setConfirmId(n.id)}
            />
          ),
        )}
      </ScreenBody>
    </>
  );
}

function NoteCard({ note: n, busy, onPin, onEdit, onDelete }: { note: Note; busy: boolean; onPin: () => void; onEdit: () => void; onDelete: () => void }) {
  const iconButton = "grid h-8 w-8 place-items-center rounded-tile text-deep hover:bg-white/60 disabled:cursor-not-allowed disabled:text-subtle";
  return (
    <article className={`flex flex-col gap-1.5 rounded-card p-3 shadow-line ${COLOUR_STYLE[n.colour].card}`}>
      <p className="whitespace-pre-wrap break-words text-sm text-ink">{n.text}</p>
      <div className="flex items-center justify-end gap-1">
        {/* BR-72: pin or unpin (not an edit, RU-50). */}
        <button type="button" onClick={onPin} aria-pressed={n.pinned} aria-label={n.pinned ? "Unpin note" : "Pin note"} title={n.pinned ? "Unpin" : "Pin to top"} className={iconButton}>
          <Icon name="push_pin" fill={n.pinned} className="text-[18px]" />
        </button>
        <button type="button" onClick={onEdit} disabled={busy} aria-label="Edit note" title="Edit" className={iconButton}>
          <Icon name="edit" className="text-[18px]" />
        </button>
        <button type="button" onClick={onDelete} aria-label="Delete note" title="Delete" className={iconButton}>
          <Icon name="delete" className="text-[18px]" />
        </button>
      </div>
    </article>
  );
}

// BR-71 / BR-72: text with a counter, 5 colours, Save and Cancel.
function NoteEditor({
  initialText,
  initialColour,
  onSave,
  onCancel,
}: {
  initialText: string;
  initialColour: NoteColour;
  onSave: (text: string, colour: NoteColour) => Promise<string[]>;
  onCancel: () => void;
}) {
  const [text, setText] = useState(initialText);
  const [colour, setColour] = useState<NoteColour>(initialColour);
  const [problems, setProblems] = useState<string[]>([]);
  const length = text.trim().length; // RU-51 counts after trimming
  const over = length > NOTE_MAX_CHARS;

  return (
    <div className={`flex flex-col gap-2 rounded-card p-3 shadow-line ${COLOUR_STYLE[colour].card}`}>
      <label className="flex flex-col gap-1">
        <span className="sr-only">Note text</span>
        <textarea
          autoFocus
          rows={4}
          className="w-full resize-y rounded-field border-2 border-outline bg-surface px-3 py-2 text-sm text-ink focus:border-sky"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setProblems([]);
          }}
        />
        <span className={`self-end text-xs font-bold ${over ? "text-error" : "text-muted"}`}>
          {length.toLocaleString("en-US")} / {NOTE_MAX_CHARS.toLocaleString("en-US")}
        </span>
      </label>
      <div role="radiogroup" aria-label="Note colour" className="flex items-center gap-2">
        {NOTE_COLOURS.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={colour === c}
            aria-label={COLOUR_STYLE[c].label}
            title={COLOUR_STYLE[c].label}
            onClick={() => setColour(c)}
            className={`h-7 w-7 rounded-full ${COLOUR_STYLE[c].dot} ${colour === c ? "ring-2 ring-ink ring-offset-2" : ""}`}
          />
        ))}
      </div>
      <Problems items={problems} />
      <div className="flex gap-2">
        <Button className="h-9" onClick={async () => setProblems(await onSave(text, colour))}>
          Save
        </Button>
        <Button variant="secondary" className="h-9" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function ConfirmDeleteNote({ onDelete, onCancel }: { onDelete: () => void; onCancel: () => void }) {
  return (
    <div role="alertdialog" aria-label="Delete this note?" className="flex flex-col gap-2 rounded-tile border-2 border-error/30 bg-surface p-2.5">
      <p className="text-[13px] font-bold text-ink">Delete this note?</p>
      <p className="text-[11px] text-muted">This can't be undone.</p>
      <div className="flex gap-1.5">
        <button type="button" onClick={onDelete} autoFocus className="h-8 rounded-pill bg-error px-3 text-xs font-extrabold text-white">
          Delete
        </button>
        <button type="button" onClick={onCancel} className="h-8 rounded-pill bg-tint px-3 text-xs font-extrabold text-deep">
          Cancel
        </button>
      </div>
    </div>
  );
}
