/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NotesValidator from "~~/shared/validators/spaces/values/notes/index.js";

describe("NotesValidator.copyAllQuery", () => {
  it("accepts the exact copy-all opt-in", () => {
    expect(
      NotesValidator.copyAllQuery({
        copyAll: "true",
      }),
    ).toStrictEqual({
      data: {
        copyAll: "true",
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
        copyAll: "false",
      },
    ],
    [
      "repeated value",
      {
        copyAll: [
          "true",
          "true",
        ],
      },
    ],
    [
      "unexpected property",
      {
        copyAll: "true",
        unexpected: "value",
      },
    ],
  ])("rejects %s", (_name, value) => {
    expect(NotesValidator.copyAllQuery(value)).toStrictEqual({
      error: expect.any(String),
    });
  });
});
