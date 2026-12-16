/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import type { SpaceFull } from "~~/shared/types/spaces/core.js";

import duplicateNotes from "~~/server/services/spaces/__duplicate/notes.js";

const __createBaseOriginal = (overrides: Partial<SpaceFull> = {}): SpaceFull =>
  ({
    baseSettings: {
      deleteRequiresPassword: false,
      pinned: true,
    },
    createdAt: "2026-01-01T00:00:00.000Z",
    description: "original description",
    id: "space-id",
    name: "original name",
    settings: {
      defaultExpanded: false,
      deleteNoteItemsWithoutConfirm: false,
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
        palette: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        id: "note-2-id",
        name: "note 2",
        updatedAt: "2026-01-01T00:00:00.000Z",
        items: [
          {
            complete: false,
            createdAt: "2026-01-01T00:00:00.000Z",
            id: "note-2-item-id",
            noteId: "note-2-id",
            file: null,
            fileId: null,
            type: "text",
            updatedAt: "2026-01-01T00:00:00.000Z",
            value: "note 2 item",
          },
        ],
        spaceId: "space-id",
      },
      {
        afterId: null,
        canBeComplete: false,
        palette: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        id: "note-1-id",
        name: "note 1",
        updatedAt: "2026-01-01T00:00:00.000Z",
        items: [],
        spaceId: "space-id",
      },
    ],
    ...overrides,
  }) as SpaceFull;

describe("spaces service duplicate notes adapter", () => {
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
          palette: null,
          createdAt: null,
          id: null,
          name: "note 1",
          updatedAt: null,
          items: [],
          spaceId: null,
        },
        {
          afterId: null,
          canBeComplete: true,
          palette: null,
          createdAt: null,
          id: null,
          name: "note 2",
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
              value: "note 2 item",
            },
          ],
          spaceId: null,
        },
      ],
    });
  });

  it("passes the type-specific settings as is", () => {
    const original = __createBaseOriginal({
      settings: {
        defaultExpanded: true,
        deleteNoteItemsWithoutConfirm: false,
        deleteNotesWithoutConfirm: false,
        progressBar: false,
      },
    });

    const result = duplicateNotes(original);

    expect(result.settings).toEqual({
      defaultExpanded: true,
      deleteNoteItemsWithoutConfirm: false,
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
