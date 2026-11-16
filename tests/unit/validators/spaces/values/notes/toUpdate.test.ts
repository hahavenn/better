/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NotesValidator from "~~/shared/validators/spaces/values/notes/index.js";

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
      canBeComplete: true,
      name: "Updated note",
      updatedAt: "2026-04-26T15:49:30.472Z",
    };

    expect(NotesValidator.toUpdate(NOTE_ID, toUpdate)).toStrictEqual({
      data: toUpdate,
    });
  });

  it("returns error for non-boolean canBeComplete", () => {
    expect(
      NotesValidator.toUpdate(NOTE_ID, {
        canBeComplete: "_incorrect",
      }),
    ).toStrictEqual({
      error: "Note 'canBeComplete' must be boolean",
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

  it("returns error for invalid updatedAt", () => {
    expect(
      NotesValidator.toUpdate(NOTE_ID, {
        updatedAt: "123",
      }),
    ).toStrictEqual({
      error: "Note's updatedAt property must be ISO date string",
    });
  });

  it("returns error for forbidden createdAt property", () => {
    expect(
      NotesValidator.toUpdate(NOTE_ID, {
        createdAt: "2026-04-26T15:49:30.472Z",
      }),
    ).toStrictEqual({
      error: 'Unrecognized key: "createdAt"',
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
