/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NotesValidator from "~~/shared/validators/spaces/values/notes/index.js";

describe("NotesValidator.duplicateAllQuery", () => {
  it("accepts the exact duplicate-all opt-in", () => {
    expect(
      NotesValidator.duplicateAllQuery({
        duplicateAll: "true",
      }),
    ).toStrictEqual({
      data: {
        duplicateAll: "true",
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
        duplicateAll: "false",
      },
    ],
    [
      "repeated value",
      {
        duplicateAll: [
          "true",
          "true",
        ],
      },
    ],
    [
      "unexpected property",
      {
        duplicateAll: "true",
        unexpected: "value",
      },
    ],
  ])("rejects %s", (_name, value) => {
    expect(NotesValidator.duplicateAllQuery(value)).toStrictEqual({
      error: expect.any(String),
    });
  });
});
