import { describe, expect, it } from "vitest";

import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import prepareToCreate from "~~/server/services/workspaces/values/notes/values/notesValues/__prepareToCreate.js";

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

type NoteValueToPrepare = Omit<DbNoteValue, "id"> & {
  tempId?: string | undefined;
};

const __createBaseNoteValue = (
  overrides: Partial<NoteValueToPrepare> = {},
): NoteValueToPrepare =>
  ({
    canBeComplete: true,
    complete: false,
    noteId: "note-id",
    tempId: "temp-value",
    type: "text",
    value: "value",
    ...overrides,
  }) as NoteValueToPrepare;

describe("notesValues service prepareToCreate", () => {
  it("strips tempId and generates uuid v4 ids", () => {
    const result = prepareToCreate([
      __createBaseNoteValue(),
      __createBaseNoteValue({
        tempId: undefined,
        value: "another",
      }),
    ]);

    expect(result).toHaveLength(2);
    for (const noteValue of result) {
      expect(noteValue.id).toMatch(UUID_V4_REGEX);
      expect("tempId" in noteValue).toBe(false);
    }
    expect(result[0]?.value).toBe("value");
    expect(result[1]?.value).toBe("another");
  });

  it("keeps the original order and other fields", () => {
    const result = prepareToCreate([
      __createBaseNoteValue({
        noteId: "note-1",
        value: "first",
      }),
      __createBaseNoteValue({
        noteId: "note-2",
        value: "second",
      }),
    ]);

    expect(result.map((v) => v.value)).toEqual([
      "first",
      "second",
    ]);
    expect(result.map((v) => v.noteId)).toEqual([
      "note-1",
      "note-2",
    ]);
    expect(result.map((v) => v.canBeComplete)).toEqual([
      true,
      true,
    ]);
    expect(result.map((v) => v.complete)).toEqual([
      false,
      false,
    ]);
    expect(result.map((v) => v.type)).toEqual([
      "text",
      "text",
    ]);
  });

  it("generates unique ids", () => {
    const result = prepareToCreate([
      __createBaseNoteValue(),
      __createBaseNoteValue(),
      __createBaseNoteValue(),
    ]);

    expect(new Set(result.map((v) => v.id)).size).toBe(3);
  });
});
