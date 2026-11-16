/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NotesValidator from "~~/shared/validators/spaces/values/notes/index.js";

describe("NotesValidator.deleteAllQuery", () => {
  it("accepts the exact delete-all opt-in", () => {
    expect(
      NotesValidator.deleteAllQuery({
        deleteAll: "true",
      }),
    ).toStrictEqual({
      data: {
        deleteAll: "true",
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
        deleteAll: "false",
      },
    ],
    [
      "repeated value",
      {
        deleteAll: [
          "true",
          "true",
        ],
      },
    ],
    [
      "unexpected property",
      {
        deleteAll: "true",
        unexpected: "value",
      },
    ],
  ])("rejects %s", (_name, value) => {
    expect(NotesValidator.deleteAllQuery(value)).toStrictEqual({
      error: expect.any(String),
    });
  });
});
