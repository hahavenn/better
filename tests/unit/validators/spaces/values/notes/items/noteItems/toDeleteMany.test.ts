/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import NoteItemsValidator from "~~/shared/validators/spaces/values/notes/items/noteItems/index.js";

const ITEM_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";

describe("NoteItemsValidator.toDeleteMany", () => {
  it("returns a non-empty unique id selection", () => {
    expect(
      NoteItemsValidator.toDeleteMany([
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
  ])("rejects invalid delete ids %#", (ids) => {
    expect(NoteItemsValidator.toDeleteMany(ids)).toHaveProperty("error");
  });
});
