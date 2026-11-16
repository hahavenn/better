/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NoteItemsValidator from "~~/shared/validators/spaces/values/notes/items/noteItems/index.js";

describe("NoteItemsValidator.toUpdate", () => {
  it("returns validated data for correct note item to update", () => {
    const toUpdate = {
      value: "Updated value",
    };

    expect(NoteItemsValidator.toUpdate(toUpdate)).toStrictEqual({
      data: toUpdate,
    });
  });

  it("allows updating all updatable fields", () => {
    const toUpdate = {
      complete: false,
      type: "text",
      updatedAt: "2026-04-26T15:49:30.472Z",
      value: "Updated value",
    };

    expect(NoteItemsValidator.toUpdate(toUpdate)).toStrictEqual({
      data: toUpdate,
    });
  });

  it("returns first schema issue message for invalid data", () => {
    expect(
      NoteItemsValidator.toUpdate({
        value: 5,
      }),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for invalid updatedAt", () => {
    expect(
      NoteItemsValidator.toUpdate({
        updatedAt: "123",
      }),
    ).toStrictEqual({
      error: "Note item's updatedAt property must be ISO date string",
    });
  });

  it("returns error for forbidden createdAt property", () => {
    expect(
      NoteItemsValidator.toUpdate({
        createdAt: "2026-04-26T15:49:30.472Z",
      }),
    ).toStrictEqual({
      error: 'Unrecognized key: "createdAt"',
    });
  });

  it("returns error for unknown fields (strict schema)", () => {
    expect(
      NoteItemsValidator.toUpdate({
        unknown: "field",
      }),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for empty update data", () => {
    expect(NoteItemsValidator.toUpdate({})).toStrictEqual({
      error: "No data to update",
    });
  });
});
