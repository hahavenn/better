import { describe, expect, it } from "vitest";

import { NOTES_VALUES_TYPES } from "~~/shared/constants/workspaces/values/notes/values/notesValues.js";

import NotesValidator from "~~/shared/validators/workspaces/values/notes/index.js";

const WORKSPACE_ID = "0b9287fc-6fab-4d05-a30d-259fc7b7e98d";

const createNoteToCreate = (
  overrides: Partial<Record<string, unknown>> = {},
  noteValueOverrides: Partial<Record<string, unknown>> = {},
) => ({
  afterId: null,
  canBeComplete: false,
  createdAt: null,
  id: null,
  name: "Note",
  updatedAt: null,
  values: [
    {
      complete: false,
      createdAt: null,
      id: null,
      noteId: null,
      type: NOTES_VALUES_TYPES.TEXT,
      updatedAt: null,
      value: "Note value",
      ...noteValueOverrides,
    },
  ],
  workspaceId: WORKSPACE_ID,
  ...overrides,
});

describe("NotesValidator.toCreate", () => {
  it("returns validated data for correct note to create", () => {
    const note = createNoteToCreate();

    expect(NotesValidator.toCreate(note)).toStrictEqual({
      data: note,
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
      "note",
    ],
    [
      "number",
      5,
    ],
    [
      "boolean",
      true,
    ],
  ])("returns error for %s as note", (_name, note) => {
    expect(NotesValidator.toCreate(note)).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns first schema issue message for invalid note data", () => {
    expect(
      NotesValidator.toCreate(
        createNoteToCreate({
          workspaceId: "not-a-uuid",
        }),
      ),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error when note value 'complete' is true while note's 'canBeComplete' is false", () => {
    const note = createNoteToCreate(
      {},
      {
        complete: true,
      },
    );

    expect(NotesValidator.toCreate(note)).toStrictEqual({
      error:
        "Note value 'complete' can't be true when note's 'canBeComplete' is false",
    });
  });

  it("allows note value 'complete' true when note's 'canBeComplete' is true", () => {
    const note = createNoteToCreate(
      {
        canBeComplete: true,
      },
      {
        complete: true,
      },
    );

    expect(NotesValidator.toCreate(note)).toStrictEqual({
      data: note,
    });
  });

  it("returns error when note 'canBeComplete' is non-boolean", () => {
    expect(
      NotesValidator.toCreate(
        createNoteToCreate({
          canBeComplete: "_incorrect",
        }),
      ),
    ).toStrictEqual({
      error: "Note 'canBeComplete' must be boolean",
    });
  });

  it("returns error when note is created without 'canBeComplete'", () => {
    const { canBeComplete: _canBeComplete, ...noteWithoutCanBeComplete } =
      createNoteToCreate();

    expect(NotesValidator.toCreate(noteWithoutCanBeComplete)).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for unknown fields (strict schema)", () => {
    expect(
      NotesValidator.toCreate(
        createNoteToCreate({
          unknown: "field",
        }),
      ),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error when updatedAt is provided without createdAt", () => {
    expect(
      NotesValidator.toCreate(
        createNoteToCreate({
          createdAt: null,
          updatedAt: "2026-04-26T15:49:30.472Z",
        }),
      ),
    ).toStrictEqual({
      error: "Cannot specify updatedAt without createdAt",
    });
  });

  it("returns validated data with client-provided timestamps", () => {
    const note = createNoteToCreate({
      createdAt: "2026-04-26T15:49:30.472Z",
      updatedAt: "2026-04-26T15:49:31.000Z",
    });

    expect(NotesValidator.toCreate(note)).toStrictEqual({
      data: note,
    });
  });

  it("returns error for invalid createdAt", () => {
    expect(
      NotesValidator.toCreate(
        createNoteToCreate({
          createdAt: "123",
        }),
      ),
    ).toStrictEqual({
      error: "Note's createdAt property must be ISO date string",
    });
  });

  it("returns error for invalid updatedAt", () => {
    expect(
      NotesValidator.toCreate(
        createNoteToCreate({
          createdAt: "2026-04-26T15:49:30.472Z",
          updatedAt: "123",
        }),
      ),
    ).toStrictEqual({
      error: "Note's updatedAt property must be ISO date string",
    });
  });
});
