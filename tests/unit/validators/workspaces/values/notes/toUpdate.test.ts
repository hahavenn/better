import { describe, expect, it } from "vitest";

import NotesValidator from "~~/shared/validators/workspaces/values/notes/index.js";

const NOTE_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const OTHER_ID = "3fa85f64-5717-4562-b3fc-2c963f66afa6";

describe("NotesValidator.toUpdate", () => {
  it("returns validated data for correct note to update", () => {
    const toUpdate = {
      name: "Updated note",
    };

    expect(NotesValidator.toUpdate(NOTE_ID, toUpdate)).toStrictEqual({
      data: toUpdate,
    });
  });

  it("allows updating all updatable fields", () => {
    const toUpdate = {
      afterId: null,
      name: "Updated note",
    };

    expect(NotesValidator.toUpdate(NOTE_ID, toUpdate)).toStrictEqual({
      data: toUpdate,
    });
  });

  it("returns first schema issue message for invalid data", () => {
    expect(
      NotesValidator.toUpdate(NOTE_ID, {
        name: 5,
      }),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for unknown fields (strict schema)", () => {
    expect(
      NotesValidator.toUpdate(NOTE_ID, {
        unknown: "field",
      }),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for empty update data", () => {
    expect(NotesValidator.toUpdate(NOTE_ID, {})).toStrictEqual({
      error: "No data to update",
    });
  });

  it("returns error when afterId equals noteId itself", () => {
    expect(
      NotesValidator.toUpdate(NOTE_ID, {
        afterId: NOTE_ID,
      }),
    ).toStrictEqual({
      error: "Note's after id can't be same as noteId itself",
    });
  });

  it("allows afterId different from noteId", () => {
    expect(
      NotesValidator.toUpdate(NOTE_ID, {
        afterId: OTHER_ID,
      }),
    ).toStrictEqual({
      data: {
        afterId: OTHER_ID,
      },
    });
  });
});
