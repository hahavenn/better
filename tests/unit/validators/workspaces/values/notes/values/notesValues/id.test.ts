import { describe, expect, it } from "vitest";

import NotesValuesValidator from "~~/shared/validators/workspaces/values/notes/values/notesValues/index.js";

const NOTE_VALUE_ID = "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d";

describe("NotesValuesValidator.id", () => {
  it("returns validated note value id", () => {
    expect(NotesValuesValidator.id(NOTE_VALUE_ID)).toStrictEqual({
      data: NOTE_VALUE_ID,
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
    expect(NotesValuesValidator.id(value)).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns schema error message for non-uuid string", () => {
    expect(NotesValuesValidator.id("not-a-uuid")).toStrictEqual({
      error: "Note's 'id' must be uuid v4 string",
    });
  });
});
