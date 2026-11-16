/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NotesValidator from "~~/shared/validators/spaces/values/notes/index.js";

const TARGET_SPACE_ID = "0b9287fc-6fab-4d05-a30d-259fc7b7e98d";

describe("NotesValidator.toMove", () => {
  it("returns validated data for a correct target space", () => {
    expect(
      NotesValidator.toMove({
        targetSpaceId: TARGET_SPACE_ID,
      }),
    ).toStrictEqual({
      data: {
        targetSpaceId: TARGET_SPACE_ID,
      },
    });
  });

  it.each([
    [
      "invalid uuid",
      {
        targetSpaceId: "not-a-uuid",
      },
    ],
    [
      "missing target",
      {},
    ],
    [
      "unexpected property",
      {
        targetSpaceId: TARGET_SPACE_ID,
        unexpected: true,
      },
    ],
    [
      "non-object body",
      "space",
    ],
  ])("returns an error for %s", (_name, body) => {
    expect(NotesValidator.toMove(body)).toStrictEqual({
      error: expect.any(String),
    });
  });
});
