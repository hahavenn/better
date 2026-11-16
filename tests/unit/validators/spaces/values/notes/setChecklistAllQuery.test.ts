/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NotesValidator from "~~/shared/validators/spaces/values/notes/index.js";

describe("NotesValidator.setChecklistAllQuery", () => {
  it.each([
    "false",
    "true",
  ] as const)("accepts enabled=%s", (enabled) => {
    expect(
      NotesValidator.setChecklistAllQuery({
        checklistAll: "true",
        enabled,
      }),
    ).toStrictEqual({
      data: {
        checklistAll: "true",
        enabled,
      },
    });
  });

  it.each([
    [
      "missing query",
      {},
    ],
    [
      "false opt-in",
      {
        checklistAll: "false",
        enabled: "true",
      },
    ],
    [
      "missing enabled",
      {
        checklistAll: "true",
      },
    ],
    [
      "invalid enabled",
      {
        checklistAll: "true",
        enabled: "1",
      },
    ],
    [
      "repeated value",
      {
        checklistAll: "true",
        enabled: [
          "true",
          "false",
        ],
      },
    ],
    [
      "unexpected property",
      {
        checklistAll: "true",
        enabled: "true",
        unexpected: "value",
      },
    ],
  ])("rejects %s", (_name, value) => {
    expect(NotesValidator.setChecklistAllQuery(value)).toStrictEqual({
      error: expect.any(String),
    });
  });
});
