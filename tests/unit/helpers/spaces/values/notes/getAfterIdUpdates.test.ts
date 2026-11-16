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

describe("NotesHelper.getAfterIdUpdates", () => {
  it("returns empty array for empty notes", () => {
    expect(NotesHelper.getAfterIdUpdates([])).toEqual([]);
  });

  it("returns empty array for a single head note", () => {
    expect(
      NotesHelper.getAfterIdUpdates([
        note("note_1", null),
      ]),
    ).toEqual([]);
  });

  it("returns empty array when order is already consistent", () => {
    const sortedNotes = [
      note("note_1", null),
      note("note_2", "note_1"),
      note("note_3", "note_2"),
    ];

    expect(NotesHelper.getAfterIdUpdates(sortedNotes)).toEqual([]);
  });

  it("returns update for every note diverging from the canonical order", () => {
    // note_2 has a broken afterId, note_3 points to note_2 (correct)
    const sortedNotes = [
      note("note_1", null),
      note("note_2", "missing"),
      note("note_3", "note_2"),
    ];

    expect(NotesHelper.getAfterIdUpdates(sortedNotes)).toEqual([
      {
        noteId: "note_2",
        afterId: "note_1",
      },
    ]);
  });

  it("returns updates for several notes with null afterId", () => {
    // Several heads — every next one must point to its predecessor
    const sortedNotes = [
      note("note_1", null),
      note("note_2", null),
      note("note_3", null),
    ];

    expect(NotesHelper.getAfterIdUpdates(sortedNotes)).toEqual([
      {
        noteId: "note_2",
        afterId: "note_1",
      },
      {
        noteId: "note_3",
        afterId: "note_2",
      },
    ]);
  });

  it("returns update for the first note when it has non-null afterId", () => {
    // note_1 points to note_2 (broken for the first position), note_2
    // already points to note_1 (correct for the second position)
    const sortedNotes = [
      note("note_1", "note_2"),
      note("note_2", "note_1"),
    ];

    expect(NotesHelper.getAfterIdUpdates(sortedNotes)).toEqual([
      {
        noteId: "note_1",
        afterId: null,
      },
    ]);
  });
});
