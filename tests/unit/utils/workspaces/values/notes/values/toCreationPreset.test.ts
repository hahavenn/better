import { describe, expect, it } from "vitest";

import toCreationPreset from "~~/app/utils/workspaces/values/notes/values/toCreationPreset.js";

describe("note value toCreationPreset", () => {
  it("creates an untitled non-completable note with a normalized copy", () => {
    const result = toCreationPreset({
      complete: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      id: "value-id",
      noteId: "note-id",
      type: "text",
      updatedAt: "2026-01-01T00:00:00.000Z",
      value: "Value",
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
          values: [
            {
              complete: false,
              createdAt: null,
              id: null,
              noteId: null,
              type: "text",
              updatedAt: null,
              value: "Value",
            },
          ],
          workspaceId: null,
        },
      ],
    });
  });
});
