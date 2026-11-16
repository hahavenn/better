/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NotesValidator from "~~/shared/validators/spaces/values/notes/index.js";

const NOTE_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";

describe("NotesValidator.id", () => {
  it("returns validated note id", () => {
    expect(NotesValidator.id(NOTE_ID)).toStrictEqual({
      data: NOTE_ID,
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
    expect(NotesValidator.id(value)).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns schema error message for non-uuid string", () => {
    expect(NotesValidator.id("not-a-uuid")).toStrictEqual({
      error: "Note's 'id' must be uuid v4 string",
    });
  });
});
