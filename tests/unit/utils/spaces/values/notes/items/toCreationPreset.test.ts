/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import toCreationPreset from "~~/app/utils/spaces/values/notes/items/toCreationPreset.js";

describe("note item toCreationPreset", () => {
  it("creates an untitled non-completable note with a normalized copy", () => {
    const result = toCreationPreset({
      complete: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      id: "item-id",
      noteId: "note-id",
      file: null,
      fileId: null,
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
          palette: null,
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
              file: null,
              fileId: null,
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

  it("preserves source order when copying several items", () => {
    const first = {
      complete: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      id: "first-id",
      noteId: "note-id",
      file: null,
      fileId: null,
      type: "text" as const,
      updatedAt: "2026-01-01T00:00:00.000Z",
      value: "First",
    };
    const second = {
      ...first,
      id: "second-id",
      value: "Second",
    };

    const result = toCreationPreset([
      first,
      second,
    ]);

    expect(result.values[0]?.items.map(({ value }) => value)).toEqual([
      "First",
      "Second",
    ]);
    expect(result.values[0]?.items.every(({ complete }) => !complete)).toBe(
      true,
    );
  });
});
