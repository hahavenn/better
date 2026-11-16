/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NotesValidator from "~~/shared/validators/spaces/values/notes/index.js";

const FIRST_NOTE_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const SECOND_NOTE_ID = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";

describe("NotesValidator.toDuplicate", () => {
  it("returns validated unique note ids", () => {
    expect(
      NotesValidator.toDuplicate([
        FIRST_NOTE_ID,
        SECOND_NOTE_ID,
      ]),
    ).toStrictEqual({
      data: [
        FIRST_NOTE_ID,
        SECOND_NOTE_ID,
      ],
    });
  });

  it.each([
    [
      "undefined",
      undefined,
    ],
    [
      "object",
      {
        ids: [
          FIRST_NOTE_ID,
        ],
      },
    ],
    [
      "empty array",
      [],
    ],
    [
      "invalid id",
      [
        "invalid-id",
      ],
    ],
    [
      "duplicate ids",
      [
        FIRST_NOTE_ID,
        FIRST_NOTE_ID,
      ],
    ],
  ])("returns error for %s", (_name, value) => {
    expect(NotesValidator.toDuplicate(value)).toStrictEqual({
      error: expect.any(String),
    });
  });
});
