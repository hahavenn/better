/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import { NOTE_ITEMS_TYPES } from "~~/shared/constants/spaces/values/notes/items/noteItems.js";

import NoteItemsValidator from "~~/shared/validators/spaces/values/notes/items/noteItems/index.js";

const NOTE_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";

const createNoteItemToCreate = (
  overrides: Partial<Record<string, unknown>> = {},
) => ({
  complete: false,
  createdAt: null,
  id: null,
  noteId: NOTE_ID,
  file: null,
  fileId: null,
  type: NOTE_ITEMS_TYPES.TEXT,
  updatedAt: null,
  value: "Note item",
  ...overrides,
});

describe("NoteItemsValidator.toCreate", () => {
  it("returns validated data for correct note item to create", () => {
    const noteItem = createNoteItemToCreate();

    expect(NoteItemsValidator.toCreate(noteItem)).toStrictEqual({
      data: noteItem,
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
      "note item",
    ],
    [
      "number",
      5,
    ],
    [
      "boolean",
      true,
    ],
  ])("returns error for %s as note item", (_name, noteItem) => {
    expect(NoteItemsValidator.toCreate(noteItem)).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns first schema issue message for invalid note item data", () => {
    expect(
      NoteItemsValidator.toCreate(
        createNoteItemToCreate({
          type: "wrong",
        }),
      ),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("allows 'complete' true", () => {
    const noteItem = createNoteItemToCreate({
      complete: true,
    });

    expect(NoteItemsValidator.toCreate(noteItem)).toStrictEqual({
      data: noteItem,
    });
  });

  it("returns error for unknown fields (strict schema)", () => {
    expect(
      NoteItemsValidator.toCreate(
        createNoteItemToCreate({
          unknown: "field",
        }),
      ),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error when updatedAt is provided without createdAt", () => {
    expect(
      NoteItemsValidator.toCreate(
        createNoteItemToCreate({
          createdAt: null,
          updatedAt: "2026-04-26T15:49:30.472Z",
        }),
      ),
    ).toStrictEqual({
      error: "Cannot specify updatedAt without createdAt",
    });
  });

  it("returns validated data with client-provided timestamps", () => {
    const noteItem = createNoteItemToCreate({
      createdAt: "2026-04-26T15:49:30.472Z",
      updatedAt: "2026-04-26T15:49:31.000Z",
    });

    expect(NoteItemsValidator.toCreate(noteItem)).toStrictEqual({
      data: noteItem,
    });
  });

  it("returns error for invalid createdAt", () => {
    expect(
      NoteItemsValidator.toCreate(
        createNoteItemToCreate({
          createdAt: "123",
        }),
      ),
    ).toStrictEqual({
      error: "Note item's createdAt property must be ISO date string",
    });
  });

  it("returns error for invalid updatedAt", () => {
    expect(
      NoteItemsValidator.toCreate(
        createNoteItemToCreate({
          createdAt: "2026-04-26T15:49:30.472Z",
          updatedAt: "123",
        }),
      ),
    ).toStrictEqual({
      error: "Note item's updatedAt property must be ISO date string",
    });
  });
});
