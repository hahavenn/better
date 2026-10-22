import { describe, expect, it } from "vitest";

import type { NoteBaseWithValues } from "~~/shared/types/workspaces/values/notes/index.js";

import toCreationPreset from "~~/app/utils/workspaces/values/notes/toCreationPreset.js";

const NOTE = {
  afterId: "previous-note-id",
  canBeComplete: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  id: "note-id",
  name: "Source note",
  updatedAt: "2026-01-02T00:00:00.000Z",
  values: [
    {
      complete: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      id: "value-id",
      noteId: "note-id",
      type: "text",
      updatedAt: "2026-01-02T00:00:00.000Z",
      value: "Source value",
    },
  ],
  workspaceId: "workspace-id",
} as NoteBaseWithValues;

describe("note to workspace creation preset", () => {
  it("creates an independent normalized Notes preset", () => {
    const source = {
      ...NOTE,
      values: NOTE.values.map((value) => ({
        ...value,
      })),
    };

    const preset = toCreationPreset(source);

    expect(preset).toEqual({
      type: "notes",
      values: [
        {
          afterId: null,
          canBeComplete: true,
          createdAt: null,
          id: null,
          name: "Source note",
          updatedAt: null,
          values: [
            {
              complete: true,
              createdAt: null,
              id: null,
              noteId: null,
              type: "text",
              updatedAt: null,
              value: "Source value",
            },
          ],
          workspaceId: null,
        },
      ],
    });

    const sourceValue = source.values[0];
    expect(sourceValue).toBeDefined();
    if (!sourceValue) {
      return;
    }
    sourceValue.value = "Changed source";
    expect(preset.values[0]?.values[0]?.value).toBe("Source value");
  });

  it("preserves the input order for several independent notes", () => {
    const second = {
      ...NOTE,
      afterId: NOTE.id,
      id: "second-note-id",
      name: "Second note",
      values: [],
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
