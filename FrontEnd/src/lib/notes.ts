import type { Note, NoteColour } from "./types";

// F24 sticky notes (BR-70 to BR-74, RU-50 to RU-52). Notes are kept until the user deletes them.

// BR-71: 5 colours, yellow by default.
export const NOTE_COLOURS: NoteColour[] = ["yellow", "pink", "blue", "green", "purple"];
export const DEFAULT_NOTE_COLOUR: NoteColour = "yellow";

// RU-51: limits.
export const NOTE_MAX_CHARS = 1000;
export const MAX_NOTES = 100;
export const NOTES_FULL_MESSAGE = "You have 100 notes. Delete one to add a new note.";

/** RU-51: plain-English checks before saving a note's text (counted after trimming). */
export function validateNote(text: string): string[] {
  const length = text.trim().length;
  if (length === 0) return ["Write something before saving."];
  if (length > NOTE_MAX_CHARS) return [`A note can be at most 1,000 characters (now ${length.toLocaleString("en-US")}).`];
  return [];
}

/** RU-51: at most 100 notes. */
export function canAddNote(notes: Note[]): boolean {
  return notes.length < MAX_NOTES;
}

/** BR-71: a new note (unpinned). Returns null if the text is not valid or there are already 100 notes. */
export function addNote(notes: Note[], id: string, text: string, colour: NoteColour, now: number): Note[] | null {
  if (!canAddNote(notes) || validateNote(text).length > 0) return null;
  return [...notes, { id, text: text.trim(), colour, pinned: false, editedAt: now }];
}

/** BR-72 / RU-50: a text or colour change counts as an edit. Returns null if the text is not valid. */
export function editNote(notes: Note[], id: string, text: string, colour: NoteColour, now: number): Note[] | null {
  if (validateNote(text).length > 0) return null;
  return notes.map((n) => (n.id === id ? { ...n, text: text.trim(), colour, editedAt: now } : n));
}

/** BR-72 / RU-50: pin or unpin; this is not an edit, so `editedAt` does not change. */
export function togglePin(notes: Note[], id: string): Note[] {
  return notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n));
}

/** BR-73: delete for good (the screen asks "Delete this note?" first). */
export function deleteNote(notes: Note[], id: string): Note[] {
  return notes.filter((n) => n.id !== id);
}

/** RU-50: pinned first, then the others; inside each group the most recently edited first. */
export function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.editedAt - a.editedAt);
}

/** RU-52: notes whose text contains the search (case does not matter, outer spaces ignored), in RU-50 order. */
export function searchNotes(notes: Note[], query: string): Note[] {
  const q = query.trim().toLowerCase();
  const sorted = sortNotes(notes);
  return q ? sorted.filter((n) => n.text.toLowerCase().includes(q)) : sorted;
}
