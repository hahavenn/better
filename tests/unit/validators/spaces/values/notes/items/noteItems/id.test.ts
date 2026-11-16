/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NoteItemsValidator from "~~/shared/validators/spaces/values/notes/items/noteItems/index.js";

const NOTE_ITEM_ID = "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d";

describe("NoteItemsValidator.id", () => {
  it("returns validated note item id", () => {
    expect(NoteItemsValidator.id(NOTE_ITEM_ID)).toStrictEqual({
      data: NOTE_ITEM_ID,
    });
  });

  it.each([
    [
      "undefined",
      undefined,
    ],
    [
      "null",
      null,
    ],
    [
      "string",
      "not-a-uuid",
    ],
    [
      "number",
      5,
    ],
    [
      "boolean",
      true,
    ],
    [
      "object",
      {},
    ],
  ])("returns error for %s", (_name, value) => {
    expect(NoteItemsValidator.id(value)).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns schema error message for non-uuid string", () => {
    expect(NoteItemsValidator.id("not-a-uuid")).toStrictEqual({
      error: "Note's 'id' must be uuid v4 string",
    });
  });
});
