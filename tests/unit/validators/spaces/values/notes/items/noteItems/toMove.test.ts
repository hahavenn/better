/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NoteItemsValidator from "~~/shared/validators/spaces/values/notes/items/noteItems/index.js";

const VALID = {
  targetSpaceId: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
  targetNoteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
};

describe("NoteItemsValidator.toMove", () => {
  it.each([
    VALID,
    {
      ...VALID,
      targetNoteId: null,
    },
  ])("returns validated move data %#", (body) => {
    expect(NoteItemsValidator.toMove(body)).toStrictEqual({
      data: body,
    });
  });

  it.each([
    {},
    {
      ...VALID,
      targetNoteId: "invalid",
    },
    {
      ...VALID,
      targetSpaceId: "invalid",
    },
    {
      ...VALID,
      extra: true,
    },
  ])("rejects invalid move data %#", (body) => {
    expect(NoteItemsValidator.toMove(body)).toHaveProperty("error");
  });
});
