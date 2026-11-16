/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import deleteById from "~~/server/services/spaces/values/notes/items/noteItems/__deleteById.js";

const { notesRepositoryMock, noteItemsRepositoryMock, spacesRepositoryMock } =
  vi.hoisted(() => ({
    notesRepositoryMock: {
      runTouchByIdsTransaction: vi.fn(),
    },
    noteItemsRepositoryMock: {
      deleteById: vi.fn(),
    },
    spacesRepositoryMock: {
      runTouchByIdTransaction: vi.fn(),
    },
  }));

vi.mock(
  "~~/server/repositories/spaces/values/notes/items/noteItems/index.js",
  () => ({
    default: noteItemsRepositoryMock,
  }),
);

vi.mock("~~/server/repositories/spaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

vi.mock("~~/server/repositories/spaces/index.js", () => ({
  default: spacesRepositoryMock,
}));

describe("noteItems service deleteById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates to repository, cascades current time to the parent note and space and passes data through", async () => {
    const data = {
      success: true,
    };
    noteItemsRepositoryMock.deleteById.mockResolvedValue({
      data,
    });

    const result = await deleteById("note-item-id", "note-id", "space-id");

    const cascade = noteItemsRepositoryMock.deleteById.mock.calls[0]?.[1];
    expect(typeof cascade).toBe("function");

    const tx = {} as Parameters<
      typeof spacesRepositoryMock.runTouchByIdTransaction
    >[0];
    await cascade?.(tx);

    const updatedAt =
      spacesRepositoryMock.runTouchByIdTransaction.mock.calls[0]?.[2];
    expect(updatedAt).toMatch(ISO_DATETIME_REGEX);
    expect(notesRepositoryMock.runTouchByIdsTransaction).toHaveBeenCalledWith(
      tx,
      [
        "note-id",
      ],
      updatedAt,
    );
    expect(spacesRepositoryMock.runTouchByIdTransaction).toHaveBeenCalledWith(
      tx,
      "space-id",
      updatedAt,
    );

    expect(noteItemsRepositoryMock.deleteById).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data,
    });
  });

  it("passes repository error through", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    noteItemsRepositoryMock.deleteById.mockResolvedValue({
      error,
    });

    const result = await deleteById("note-item-id", "note-id", "space-id");

    expect(result).toEqual({
      error,
    });
  });
});
