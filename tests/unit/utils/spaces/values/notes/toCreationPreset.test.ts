/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import type { NoteBaseWithItems } from "~~/shared/types/spaces/values/notes/index.js";

import toCreationPreset from "~~/app/utils/spaces/values/notes/toCreationPreset.js";

const NOTE = {
  afterId: "previous-note-id",
  canBeComplete: true,
  palette: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  id: "note-id",
  name: "Source note",
  updatedAt: "2026-01-02T00:00:00.000Z",
  items: [
    {
      complete: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      id: "item-id",
      noteId: "note-id",
      file: null,
      fileId: null,
      type: "text",
      updatedAt: "2026-01-02T00:00:00.000Z",
      value: "Source item",
    },
  ],
  spaceId: "space-id",
} as NoteBaseWithItems;

describe("note to space creation preset", () => {
  it("creates an independent normalized Notes preset", () => {
    const source = {
      ...NOTE,
      items: NOTE.items.map((item) => ({
        ...item,
      })),
    };

    const preset = toCreationPreset(source);

    expect(preset).toEqual({
      type: "notes",
      values: [
        {
          afterId: null,
          canBeComplete: true,
          palette: null,
          createdAt: null,
          id: null,
          name: "Source note",
          updatedAt: null,
          items: [
            {
              complete: true,
              createdAt: null,
              id: null,
              noteId: null,
              file: null,
              fileId: null,
              type: "text",
              updatedAt: null,
              value: "Source item",
            },
          ],
          spaceId: null,
        },
      ],
    });

    const sourceItem = source.items[0];
    expect(sourceItem).toBeDefined();
    if (!sourceItem) {
      return;
    }
    sourceItem.value = "Changed source";
    expect(preset.values[0]?.items[0]?.value).toBe("Source item");
  });

  it("preserves the input order for several independent notes", () => {
    const second = {
      ...NOTE,
      afterId: NOTE.id,
      id: "second-note-id",
      name: "Second note",
      items: [],
    };

    const preset = toCreationPreset([
      NOTE,
      second,
    ]);

    expect(preset.values.map((note) => note.name)).toEqual([
      "Source note",
      "Second note",
    ]);
    expect(preset.values.map((note) => note.afterId)).toEqual([
      null,
      null,
    ]);
    expect(preset.values.every((note) => note.id === null)).toBe(true);
  });
});
