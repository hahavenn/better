/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import getById from "~~/server/services/spaces/values/notes/items/noteItems/__getById.js";

const { noteItemsRepositoryMock } = vi.hoisted(() => ({
  noteItemsRepositoryMock: {
    getById: vi.fn(),
  },
}));

vi.mock(
  "~~/server/repositories/spaces/values/notes/items/noteItems/index.js",
  () => ({
    default: noteItemsRepositoryMock,
  }),
);

const __createBaseNoteItem = (
  overrides: Partial<DbNoteItem> = {},
): DbNoteItem =>
  ({
    complete: false,
    createdAt: "2026-09-01T00:00:00.000Z",
    id: "note-item-id",
    noteId: "note-id",
    file: null,
    fileId: null,
    type: "text",
    updatedAt: "2026-09-01T00:00:00.000Z",
    value: "value",
    ...overrides,
  }) as DbNoteItem;

describe("noteItems service getById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates to repository without toReturn and passes data through", async () => {
    const noteItem = __createBaseNoteItem();
    noteItemsRepositoryMock.getById.mockResolvedValue({
      data: noteItem,
    });

    const result = await getById("note-item-id");

    expect(noteItemsRepositoryMock.getById).toHaveBeenCalledWith(
      "note-item-id",
    );
    expect(noteItemsRepositoryMock.getById).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data: noteItem,
    });
  });

  it("delegates toReturn to repository when provided", async () => {
    const partial = {
      id: "note-item-id",
    };
    noteItemsRepositoryMock.getById.mockResolvedValue({
      data: partial,
    });

    const result = await getById("note-item-id", [
      "id",
      "value",
    ]);

    expect(noteItemsRepositoryMock.getById).toHaveBeenCalledWith(
      "note-item-id",
      [
        "id",
        "value",
      ],
    );
    expect(result).toEqual({
      data: partial,
    });
  });

  it("passes repository error through", async () => {
    const error = {
      code: CustomError.codes.NOT_FOUND,
      message: "Note item not found",
    };
    noteItemsRepositoryMock.getById.mockResolvedValue({
      error,
    });

    const result = await getById("note-item-id");

    expect(result).toEqual({
      error,
    });
  });
});
