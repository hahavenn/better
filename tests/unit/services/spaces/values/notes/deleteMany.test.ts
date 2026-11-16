/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import deleteMany from "~~/server/services/spaces/values/notes/__deleteMany.js";

const { notesRepositoryMock, spacesRepositoryMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    deleteMany: vi.fn(),
  },
  spacesRepositoryMock: {
    runTouchByIdTransaction: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/spaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

vi.mock("~~/server/repositories/spaces/index.js", () => ({
  default: spacesRepositoryMock,
}));

describe("notes service deleteMany", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    [
      "selected ids",
      [
        "first-note-id",
        "second-note-id",
      ],
    ],
    [
      "delete all",
      null,
    ],
  ])("delegates %s and cascades one timestamp", async (_name, noteIds) => {
    const data = {
      success: true,
    };
    notesRepositoryMock.deleteMany.mockResolvedValue({
      data,
    });

    const result = await deleteMany("space-id", noteIds);

    const call = notesRepositoryMock.deleteMany.mock.calls[0];
    const cascade = call?.[2];
    expect(typeof cascade).toBe("function");

    const tx = {} as Parameters<
      typeof spacesRepositoryMock.runTouchByIdTransaction
    >[0];
    await cascade?.(tx);

    const updatedAt =
      spacesRepositoryMock.runTouchByIdTransaction.mock.calls[0]?.[2];
    expect(updatedAt).toMatch(ISO_DATETIME_REGEX);
    expect(spacesRepositoryMock.runTouchByIdTransaction).toHaveBeenCalledWith(
      tx,
      "space-id",
      updatedAt,
    );
    expect(notesRepositoryMock.deleteMany).toHaveBeenCalledWith(
      "space-id",
      noteIds,
      cascade,
    );
    expect(result).toEqual({
      data,
    });
  });

  it("passes repository error through", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    notesRepositoryMock.deleteMany.mockResolvedValue({
      error,
    });

    const result = await deleteMany("space-id", [
      "note-id",
    ]);

    expect(result).toEqual({
      error,
    });
  });
});
