/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NoteItemsValidator from "~~/shared/validators/spaces/values/notes/items/noteItems/index.js";

const ITEM_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const TARGET_NOTE_ID = "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31";
const TARGET_SPACE_ID = "9dde9c41-1ace-4534-925f-e18badd7a5ce";

describe("NoteItemsValidator.toMoveMany", () => {
  it.each([
    TARGET_NOTE_ID,
    null,
  ])("accepts an existing or generated target note %#", (targetNoteId) => {
    const data = {
      noteItemIds: [
        ITEM_ID,
      ],
      targetNoteId,
      targetSpaceId: TARGET_SPACE_ID,
    };

    expect(NoteItemsValidator.toMoveMany(data)).toStrictEqual({
      data,
    });
  });

  it.each([
    {},
    {
      noteItemIds: [],
      targetNoteId: TARGET_NOTE_ID,
      targetSpaceId: TARGET_SPACE_ID,
    },
    {
      noteItemIds: [
        ITEM_ID,
        ITEM_ID,
      ],
      targetNoteId: TARGET_NOTE_ID,
      targetSpaceId: TARGET_SPACE_ID,
    },
    {
      noteItemIds: [
        ITEM_ID,
      ],
      targetNoteId: "invalid",
      targetSpaceId: TARGET_SPACE_ID,
    },
  ])("rejects invalid move data %#", (data) => {
    expect(NoteItemsValidator.toMoveMany(data)).toHaveProperty("error");
  });
});
