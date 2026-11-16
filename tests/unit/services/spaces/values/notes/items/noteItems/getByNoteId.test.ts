/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import getByNoteId from "~~/server/services/spaces/values/notes/items/noteItems/__getByNoteId.js";

const { noteItemsRepositoryMock } = vi.hoisted(() => ({
  noteItemsRepositoryMock: {
    getByNoteId: vi.fn(),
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

describe("noteItems service getByNoteId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates to repository and passes data through", async () => {
    const noteItems = [
      __createBaseNoteItem(),
      __createBaseNoteItem({
        id: "another-note-item-id",
      }),
    ];
    noteItemsRepositoryMock.getByNoteId.mockResolvedValue({
      data: noteItems,
    });

    const result = await getByNoteId("note-id");

    expect(noteItemsRepositoryMock.getByNoteId).toHaveBeenCalledWith("note-id");
    expect(noteItemsRepositoryMock.getByNoteId).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data: noteItems,
    });
  });

  it("passes repository error through", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    noteItemsRepositoryMock.getByNoteId.mockResolvedValue({
      error,
    });

    const result = await getByNoteId("note-id");

    expect(result).toEqual({
      error,
    });
  });
});
