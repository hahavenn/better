/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NotesValidator from "~~/shared/validators/spaces/values/notes/index.js";

describe("NotesValidator.moveAllQuery", () => {
  it("accepts the exact move-all opt-in", () => {
    expect(
      NotesValidator.moveAllQuery({
        moveAll: "true",
      }),
    ).toStrictEqual({
      data: {
        moveAll: "true",
      },
    });
  });

  it.each([
    [
      "missing query",
      {},
    ],
    [
      "false value",
      {
        moveAll: "false",
      },
    ],
    [
      "repeated value",
      {
        moveAll: [
          "true",
          "true",
        ],
      },
    ],
    [
      "unexpected property",
      {
        moveAll: "true",
        unexpected: "value",
      },
    ],
  ])("rejects %s", (_name, value) => {
    expect(NotesValidator.moveAllQuery(value)).toStrictEqual({
      error: expect.any(String),
    });
  });
});
