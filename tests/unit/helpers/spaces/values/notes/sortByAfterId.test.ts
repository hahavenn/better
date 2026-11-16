/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NotesHelper from "~~/shared/helpers/spaces/values/notes/index.js";

/**
 * Build a note with the given id and afterId
 */
function note(id: string, afterId: string | null) {
  return {
    id,
    afterId,
  };
}

describe("NotesHelper.sortByAfterId", () => {
  it("returns empty array for empty notes", () => {
    expect(NotesHelper.sortByAfterId([])).toEqual([]);
  });

  it("keeps arrival order for notes without afterId only", () => {
    const notes = [
      note("note_1", null),
      note("note_2", null),
      note("note_3", null),
    ];

    expect(NotesHelper.sortByAfterId(notes)).toEqual(notes);
  });

  it("follows the afterId chain for notes with afterId only", () => {
    // note_2 goes after note_1, note_3 goes after note_2 — but they arrive
    // in reverse order
    const notes = [
      note("note_3", "note_2"),
      note("note_2", "note_1"),
      note("note_1", null),
    ];

    expect(NotesHelper.sortByAfterId(notes)).toEqual([
      note("note_1", null),
      note("note_2", "note_1"),
      note("note_3", "note_2"),
    ]);
  });

  it("puts notes without afterId first, then linked ones", () => {
    // note_2 arrives before head note_1, but follows it
    const notes = [
      note("note_2", "note_1"),
      note("note_1", null),
    ];

    expect(NotesHelper.sortByAfterId(notes)).toEqual([
      note("note_1", null),
      note("note_2", "note_1"),
    ]);
  });

  it("puts heads in arrival order, then their followers", () => {
    // Two heads arrive (note_2 first, note_1 second), note_3 follows note_1
    const notes = [
      note("note_3", "note_1"),
      note("note_2", null),
      note("note_1", null),
    ];

    expect(NotesHelper.sortByAfterId(notes)).toEqual([
      note("note_2", null),
      note("note_1", null),
      note("note_3", "note_1"),
    ]);
  });

  it("keeps broken chains after linked notes in arrival order", () => {
    // note_2 points to a missing note, note_3 follows head note_1
    const notes = [
      note("note_2", "missing"),
      note("note_3", "note_1"),
      note("note_1", null),
    ];

    expect(NotesHelper.sortByAfterId(notes)).toEqual([
      note("note_1", null),
      note("note_3", "note_1"),
      note("note_2", "missing"),
    ]);
  });

  it("keeps cycle members after linked notes in arrival order", () => {
    // note_2 and note_3 point to each other — unreachable from the head
    const notes = [
      note("note_3", "note_2"),
      note("note_1", null),
      note("note_2", "note_3"),
    ];

    expect(NotesHelper.sortByAfterId(notes)).toEqual([
      note("note_1", null),
      note("note_3", "note_2"),
      note("note_2", "note_3"),
    ]);
  });

  it("does not mutate the input array", () => {
    const notes = [
      note("note_2", "note_1"),
      note("note_1", null),
    ];
    const notesCopy = [
      ...notes,
    ];

    NotesHelper.sortByAfterId(notes);

    expect(notes).toEqual(notesCopy);
  });
});
