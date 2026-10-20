import { describe, expect, it } from "vitest";

import type { WorkspaceFull } from "~~/shared/types/workspaces/core.js";

import duplicateNotes from "~~/server/services/workspaces/__duplicate/notes.js";

const __createBaseOriginal = (
  overrides: Partial<WorkspaceFull> = {},
): WorkspaceFull =>
  ({
    baseSettings: {
      pinned: true,
    },
    createdAt: "2026-01-01T00:00:00.000Z",
    description: "original description",
    id: "workspace-id",
    name: "original name",
    settings: {
      defaultExpanded: false,
      deleteNoteValuesWithoutConfirm: false,
      deleteNotesWithoutConfirm: true,
      progressBar: true,
    },
    type: "notes",
    updatedAt: "2026-01-01T00:00:00.000Z",
    userId: "user-id",
    // Two notes in scrambled order: note_2 follows note_1 (afterId chain),
    // so the display order is note_1, note_2
    values: [
      {
        afterId: "note-1-id",
        canBeComplete: true,
        createdAt: "2026-01-01T00:00:00.000Z",
        id: "note-2-id",
        name: "note 2",
        updatedAt: "2026-01-01T00:00:00.000Z",
        values: [
          {
            complete: false,
            createdAt: "2026-01-01T00:00:00.000Z",
            id: "note-2-value-id",
            noteId: "note-2-id",
            type: "text",
            updatedAt: "2026-01-01T00:00:00.000Z",
            value: "note 2 value",
          },
        ],
        workspaceId: "workspace-id",
      },
      {
        afterId: null,
        canBeComplete: false,
        createdAt: "2026-01-01T00:00:00.000Z",
        id: "note-1-id",
        name: "note 1",
        updatedAt: "2026-01-01T00:00:00.000Z",
        values: [],
        workspaceId: "workspace-id",
      },
    ],
    ...overrides,
  }) as WorkspaceFull;

describe("workspaces service duplicate notes adapter", () => {
  it("builds the per-type create data with notes in display order and fresh identity", () => {
    const original = __createBaseOriginal();

    const result = duplicateNotes(original);

    expect(result).toEqual({
      settings: original.settings,
      type: "notes",
      values: [
        {
          afterId: null,
          canBeComplete: false,
          createdAt: null,
          id: null,
          name: "note 1",
          updatedAt: null,
          values: [],
          workspaceId: null,
        },
        {
          afterId: null,
          canBeComplete: true,
          createdAt: null,
          id: null,
          name: "note 2",
          updatedAt: null,
          values: [
            {
              complete: false,
              createdAt: null,
              id: null,
              noteId: null,
              type: "text",
              updatedAt: null,
              value: "note 2 value",
            },
          ],
          workspaceId: null,
        },
      ],
    });
  });

  it("passes the type-specific settings as is", () => {
    const original = __createBaseOriginal({
      settings: {
        defaultExpanded: true,
        deleteNoteValuesWithoutConfirm: false,
        deleteNotesWithoutConfirm: false,
        progressBar: false,
      },
    });

    const result = duplicateNotes(original);

    expect(result.settings).toEqual({
      defaultExpanded: true,
      deleteNoteValuesWithoutConfirm: false,
      deleteNotesWithoutConfirm: false,
      progressBar: false,
    });
  });

  it("keeps an empty values list empty", () => {
    const original = __createBaseOriginal({
      values: [],
    });

    const result = duplicateNotes(original);

    expect(result.values).toEqual([]);
  });
});
