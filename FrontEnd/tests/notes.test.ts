import { describe, expect, it } from "vitest";
import {
  DEFAULT_NOTE_COLOUR,
  MAX_NOTES,
  NOTE_COLOURS,
  NOTE_MAX_CHARS,
  NOTES_FULL_MESSAGE,
  addNote,
  canAddNote,
  deleteNote,
  editNote,
  searchNotes,
  sortNotes,
  togglePin,
  validateNote,
} from "../src/lib/notes";
import type { Note } from "../src/lib/types";

const note = (id: string, editedAt: number, over: Partial<Note> = {}): Note => ({
  id,
  text: `Note ${id}`,
  colour: "yellow",
  pinned: false,
  editedAt,
  ...over,
});
const ids = (notes: Note[]) => notes.map((n) => n.id);
const many = (count: number) => Array.from({ length: count }, (_, i) => note(`n${i}`, i));

describe("F24 sticky notes", () => {
  it("BR-71 5 colours, yellow by default", () => {
    expect(NOTE_COLOURS).toEqual(["yellow", "pink", "blue", "green", "purple"]);
    expect(DEFAULT_NOTE_COLOUR).toBe("yellow");
  });

  it("RU-51 a note is at most 1,000 characters after trimming; empty or only spaces cannot be saved", () => {
    expect(NOTE_MAX_CHARS).toBe(1000);
    expect(validateNote("")).toHaveLength(1);
    expect(validateNote("    ")).toHaveLength(1);
    expect(validateNote("x".repeat(1000))).toEqual([]);
    expect(validateNote(`  ${"x".repeat(1000)}  `)).toEqual([]);
    expect(validateNote("x".repeat(1001))).toHaveLength(1);
  });

  it("RU-51 at most 100 notes; the 101st cannot be added", () => {
    expect(MAX_NOTES).toBe(100);
    expect(NOTES_FULL_MESSAGE).toBe("You have 100 notes. Delete one to add a new note.");
    expect(canAddNote(many(99))).toBe(true);
    expect(canAddNote(many(100))).toBe(false);
    expect(addNote(many(100), "new", "Hello", "yellow", 500)).toBeNull();
  });

  it("BR-71 adding saves the trimmed text, the colour, unpinned, edited now", () => {
    const next = addNote([], "a", "  Buy milk  ", "pink", 1000);
    expect(next).toEqual([{ id: "a", text: "Buy milk", colour: "pink", pinned: false, editedAt: 1000 }]);
    expect(addNote([], "a", "   ", "pink", 1000)).toBeNull();
  });

  it("BR-72 / RU-50 editing text or colour counts as an edit (editedAt moves)", () => {
    const next = editNote([note("a", 1), note("b", 2)], "a", " New text ", "blue", 50);
    expect(next?.find((n) => n.id === "a")).toEqual({ id: "a", text: "New text", colour: "blue", pinned: false, editedAt: 50 });
    expect(next?.find((n) => n.id === "b")).toEqual(note("b", 2));
    expect(editNote([note("a", 1)], "a", "", "blue", 50)).toBeNull();
  });

  it("RU-50 pinning or unpinning is not an edit (editedAt does not change)", () => {
    const pinned = togglePin([note("a", 7)], "a");
    expect(pinned[0]).toEqual({ ...note("a", 7), pinned: true });
    expect(togglePin(pinned, "a")[0]).toEqual(note("a", 7));
  });

  it("BR-73 deleting removes only that note", () => {
    expect(ids(deleteNote([note("a", 1), note("b", 2)], "a"))).toEqual(["b"]);
  });

  it("RU-50 pinned notes first, then the others; newest edit first inside each group", () => {
    const notes = [note("old", 1), note("pinOld", 2, { pinned: true }), note("new", 9), note("pinNew", 5, { pinned: true })];
    expect(ids(sortNotes(notes))).toEqual(["pinNew", "pinOld", "new", "old"]);
  });

  it("RU-52 search: contains the text, any case, outer spaces ignored, in RU-50 order", () => {
    const notes = [
      note("a", 1, { text: "Call the Dentist" }),
      note("b", 3, { text: "dentist at 3pm", pinned: true }),
      note("c", 5, { text: "Buy milk" }),
      note("d", 4, { text: "DENTIST bill" }),
    ];
    expect(ids(searchNotes(notes, "  dentist "))).toEqual(["b", "d", "a"]);
    expect(ids(searchNotes(notes, "xyz"))).toEqual([]);
  });

  it("BR-74 an empty search shows all notes again", () => {
    const notes = [note("a", 1), note("b", 2)];
    expect(ids(searchNotes(notes, ""))).toEqual(["b", "a"]);
    expect(ids(searchNotes(notes, "   "))).toEqual(["b", "a"]);
  });
});
