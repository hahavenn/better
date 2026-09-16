import { describe, expect, it } from "vitest";

import { NOTES_VALUES_TYPES } from "~~/shared/constants/workspaces/values/notes/values/notesValues.js";

import NotesValuesValidator from "~~/shared/validators/workspaces/values/notes/values/notesValues/index.js";

const NOTE_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";

const createNoteValueToCreate = (
  overrides: Partial<Record<string, unknown>> = {},
) => ({
  canBeComplete: false,
  complete: false,
  createdAt: null,
  id: null,
  noteId: NOTE_ID,
  type: NOTES_VALUES_TYPES.TEXT,
  updatedAt: null,
  value: "Note value",
  ...overrides,
});

describe("NotesValuesValidator.toCreate", () => {
  it("returns validated data for correct note value to create", () => {
    const noteValue = createNoteValueToCreate();

    expect(NotesValuesValidator.toCreate(noteValue)).toStrictEqual({
      data: noteValue,
    });
  });

  it.each([
    [
      "null",
      null,
    ],
    [
      "undefined",
      undefined,
    ],
    [
      "string",
      "note value",
    ],
    [
      "number",
      5,
    ],
    [
      "boolean",
      true,
    ],
  ])("returns error for %s as note value", (_name, noteValue) => {
    expect(NotesValuesValidator.toCreate(noteValue)).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns first schema issue message for invalid note value data", () => {
    expect(
      NotesValuesValidator.toCreate(
        createNoteValueToCreate({
          type: "wrong",
        }),
      ),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error when 'complete' is true while 'canBeComplete' is false", () => {
    expect(
      NotesValuesValidator.toCreate(
        createNoteValueToCreate({
          canBeComplete: false,
          complete: true,
        }),
      ),
    ).toStrictEqual({
      error:
        "Note value 'complete' can't be true when 'canBeComplete' is false",
    });
  });

  it("allows 'complete' true when 'canBeComplete' is true", () => {
    const noteValue = createNoteValueToCreate({
      canBeComplete: true,
      complete: true,
    });

    expect(NotesValuesValidator.toCreate(noteValue)).toStrictEqual({
      data: noteValue,
    });
  });

  it("returns error for unknown fields (strict schema)", () => {
    expect(
      NotesValuesValidator.toCreate(
        createNoteValueToCreate({
          unknown: "field",
        }),
      ),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error when updatedAt is provided without createdAt", () => {
    expect(
      NotesValuesValidator.toCreate(
        createNoteValueToCreate({
          createdAt: null,
          updatedAt: "2026-04-26T15:49:30.472Z",
        }),
      ),
    ).toStrictEqual({
      error: "Cannot specify updatedAt without createdAt",
    });
  });

  it("returns validated data with client-provided timestamps", () => {
    const noteValue = createNoteValueToCreate({
      createdAt: "2026-04-26T15:49:30.472Z",
      updatedAt: "2026-04-26T15:49:31.000Z",
    });

    expect(NotesValuesValidator.toCreate(noteValue)).toStrictEqual({
      data: noteValue,
    });
  });

  it("returns error for invalid createdAt", () => {
    expect(
      NotesValuesValidator.toCreate(
        createNoteValueToCreate({
          createdAt: "123",
        }),
      ),
    ).toStrictEqual({
      error: "Note value's createdAt property must be ISO date string",
    });
  });

  it("returns error for invalid updatedAt", () => {
    expect(
      NotesValuesValidator.toCreate(
        createNoteValueToCreate({
          createdAt: "2026-04-26T15:49:30.472Z",
          updatedAt: "123",
        }),
      ),
    ).toStrictEqual({
      error: "Note value's updatedAt property must be ISO date string",
    });
  });
});
