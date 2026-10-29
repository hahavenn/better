import { describe, expect, it } from "vitest";

import toCreationPreset from "~~/app/utils/spaces/values/notes/items/toCreationPreset.js";

describe("note item toCreationPreset", () => {
  it("creates an untitled non-completable note with a normalized copy", () => {
    const result = toCreationPreset({
      complete: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      id: "item-id",
      noteId: "note-id",
      type: "text",
      updatedAt: "2026-01-01T00:00:00.000Z",
      value: "Item",
    });

    expect(result).toEqual({
      type: "notes",
      values: [
        {
          afterId: null,
          canBeComplete: false,
          createdAt: null,
          id: null,
          name: null,
          updatedAt: null,
          items: [
            {
              complete: false,
              createdAt: null,
              id: null,
              noteId: null,
              type: "text",
              updatedAt: null,
              value: "Item",
            },
          ],
          spaceId: null,
        },
      ],
    });
  });
});
