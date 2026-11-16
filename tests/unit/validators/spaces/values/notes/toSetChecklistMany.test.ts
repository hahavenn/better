/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NotesValidator from "~~/shared/validators/spaces/values/notes/index.js";

const FIRST_NOTE_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const SECOND_NOTE_ID = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";

describe("NotesValidator.toSetChecklistMany", () => {
  it("returns validated mixed checklist updates", () => {
    const updates = [
      {
        enabled: true,
        id: FIRST_NOTE_ID,
      },
      {
        enabled: false,
        id: SECOND_NOTE_ID,
      },
    ];

    expect(NotesValidator.toSetChecklistMany(updates)).toStrictEqual({
      data: updates,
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
        enabled: true,
        id: FIRST_NOTE_ID,
      },
    ],
    [
      "empty array",
      [],
    ],
    [
      "invalid id",
      [
        {
          enabled: true,
          id: "invalid-id",
        },
      ],
    ],
    [
      "invalid enabled",
      [
        {
          enabled: "true",
          id: FIRST_NOTE_ID,
        },
      ],
    ],
    [
      "duplicate ids",
      [
        {
          enabled: true,
          id: FIRST_NOTE_ID,
        },
        {
          enabled: false,
          id: FIRST_NOTE_ID,
        },
      ],
    ],
    [
      "unexpected property",
      [
        {
          enabled: true,
          id: FIRST_NOTE_ID,
          unexpected: "value",
        },
      ],
    ],
  ])("returns error for %s", (_name, value) => {
    expect(NotesValidator.toSetChecklistMany(value)).toStrictEqual({
      error: expect.any(String),
    });
  });
});
