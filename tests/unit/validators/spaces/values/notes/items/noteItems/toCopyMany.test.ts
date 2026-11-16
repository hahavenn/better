/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NoteItemsValidator from "~~/shared/validators/spaces/values/notes/items/noteItems/index.js";

const FIRST_ITEM_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const SECOND_ITEM_ID = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";
const TARGET_NOTE_ID = "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31";
const TARGET_SPACE_ID = "9dde9c41-1ace-4534-925f-e18badd7a5ce";

describe("NoteItemsValidator.toCopyMany", () => {
  it("returns selected ids and their target", () => {
    const data = {
      noteItemIds: [
        FIRST_ITEM_ID,
        SECOND_ITEM_ID,
      ],
      targetNoteId: TARGET_NOTE_ID,
      targetSpaceId: TARGET_SPACE_ID,
    };

    expect(NoteItemsValidator.toCopyMany(data)).toStrictEqual({
      data,
    });
  });

  it.each([
    undefined,
    {
      noteItemIds: [],
      targetNoteId: TARGET_NOTE_ID,
      targetSpaceId: TARGET_SPACE_ID,
    },
    {
      noteItemIds: [
        FIRST_ITEM_ID,
        FIRST_ITEM_ID,
      ],
      targetNoteId: TARGET_NOTE_ID,
      targetSpaceId: TARGET_SPACE_ID,
    },
    {
      noteItemIds: [
        "invalid",
      ],
      targetNoteId: TARGET_NOTE_ID,
      targetSpaceId: TARGET_SPACE_ID,
    },
    {
      noteItemIds: [
        FIRST_ITEM_ID,
      ],
      targetNoteId: null,
      targetSpaceId: TARGET_SPACE_ID,
    },
  ])("rejects invalid copy data %#", (data) => {
    expect(NoteItemsValidator.toCopyMany(data)).toHaveProperty("error");
  });
});
