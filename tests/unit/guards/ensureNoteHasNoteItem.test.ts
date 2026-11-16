/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import ensureNoteHasNoteItem from "~~/server/guards/ensureNoteHasNoteItem.js";

const { createErrorMock, noteItemsServiceMock } = vi.hoisted(() => ({
  createErrorMock: vi.fn((error: unknown) => error),
  noteItemsServiceMock: {
    getById: vi.fn(),
  },
}));

vi.mock("#imports", () => ({
  createError: createErrorMock,
}));

vi.mock(
  "~~/server/services/spaces/values/notes/items/noteItems/index.js",
  () => ({
    default: noteItemsServiceMock,
  }),
);

describe("ensureNoteHasNoteItem", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes when noteItem belongs to the note", async () => {
    noteItemsServiceMock.getById.mockResolvedValue({
      data: {
        noteId: "note-id",
      },
    });

    await expect(
      ensureNoteHasNoteItem("note-item-id", "note-id"),
    ).resolves.toBeUndefined();

    expect(noteItemsServiceMock.getById).toHaveBeenCalledWith("note-item-id", [
      "noteId",
    ]);
    expect(createErrorMock).not.toHaveBeenCalled();
  });

  it("throws 404 when noteItem belongs to another note", async () => {
    noteItemsServiceMock.getById.mockResolvedValue({
      data: {
        noteId: "another-note-id",
      },
    });

    await expect(
      ensureNoteHasNoteItem("note-item-id", "note-id"),
    ).rejects.toEqual({
      status: 404,
      statusText: "NoteItem not found",
    });
  });

  it("throws 404 when noteItem does not exist", async () => {
    noteItemsServiceMock.getById.mockResolvedValue({
      data: undefined,
    });

    await expect(
      ensureNoteHasNoteItem("note-item-id", "note-id"),
    ).rejects.toEqual({
      status: 404,
      statusText: "NoteItem not found",
    });
  });
});
