/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NoteItemsValidator from "~~/shared/validators/spaces/values/notes/items/noteItems/index.js";

const ITEM_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";

describe("NoteItemsValidator.toDuplicateMany", () => {
  it("returns a non-empty unique id selection", () => {
    expect(
      NoteItemsValidator.toDuplicateMany([
        ITEM_ID,
      ]),
    ).toStrictEqual({
      data: [
        ITEM_ID,
      ],
    });
  });

  it.each([
    undefined,
    [],
    [
      "invalid",
    ],
    [
      ITEM_ID,
      ITEM_ID,
    ],
  ])("rejects invalid duplicate ids %#", (ids) => {
    expect(NoteItemsValidator.toDuplicateMany(ids)).toHaveProperty("error");
  });
});
