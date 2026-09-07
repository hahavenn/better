import { describe, expect, it } from "vitest";

import NotesValuesValidator from "~~/shared/validators/workspaces/values/notes/values/notesValues/index.js";

describe("NotesValuesValidator.toUpdate", () => {
  it("returns validated data for correct note value to update", () => {
    const toUpdate = {
      value: "Updated value",
    };

    expect(NotesValuesValidator.toUpdate(toUpdate)).toStrictEqual({
      data: toUpdate,
    });
  });

  it("allows updating all updatable fields", () => {
    const toUpdate = {
      canBeComplete: true,
      complete: false,
      type: "text",
      value: "Updated value",
    };

    expect(NotesValuesValidator.toUpdate(toUpdate)).toStrictEqual({
      data: toUpdate,
    });
  });

  it("returns first schema issue message for invalid data", () => {
    expect(
      NotesValuesValidator.toUpdate({
        value: 5,
      }),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for unknown fields (strict schema)", () => {
    expect(
      NotesValuesValidator.toUpdate({
        unknown: "field",
      }),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for empty update data", () => {
    expect(NotesValuesValidator.toUpdate({})).toStrictEqual({
      error: "No data to update",
    });
  });

  it("returns error when 'complete' is true while 'canBeComplete' is false", () => {
    expect(
      NotesValuesValidator.toUpdate({
        canBeComplete: false,
        complete: true,
      }),
    ).toStrictEqual({
      error:
        "Note value 'complete' can't be true when 'canBeComplete' is false",
    });
  });
});
