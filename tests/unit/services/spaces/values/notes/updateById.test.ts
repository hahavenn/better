/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteDataToUpdate } from "~~/shared/types/spaces/values/notes/index.js";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import updateById from "~~/server/services/spaces/values/notes/__updateById.js";

const { notesRepositoryMock, noteItemsRepositoryMock, spacesRepositoryMock } =
  vi.hoisted(() => ({
    notesRepositoryMock: {
      updateById: vi.fn(),
    },
    noteItemsRepositoryMock: {
      runResetCompleteByNoteIdsTransaction: vi.fn(),
    },
    spacesRepositoryMock: {
      runTouchByIdTransaction: vi.fn(),
    },
  }));

vi.mock("~~/server/repositories/spaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

vi.mock(
  "~~/server/repositories/spaces/values/notes/items/noteItems/index.js",
  () => ({
    default: noteItemsRepositoryMock,
  }),
);

vi.mock("~~/server/repositories/spaces/index.js", () => ({
  default: spacesRepositoryMock,
}));

describe("notes service updateById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sets updatedAt to current time when not provided and cascades it to the parent space", async () => {
    const data = {
      success: true,
    };
    notesRepositoryMock.updateById.mockResolvedValue({
      data,
    });

    const toUpdate: NoteDataToUpdate = {
      afterId: "after-id",
      name: "new name",
    };

    const result = await updateById("note-id", toUpdate, "space-id");

    const call = notesRepositoryMock.updateById.mock.calls[0];
    const passedToUpdate = call?.[1];
    expect(passedToUpdate?.updatedAt).toMatch(ISO_DATETIME_REGEX);

    // The cascade callback touches the space with the same timestamp
    const cascade = call?.[2];
    expect(typeof cascade).toBe("function");

    const tx = {} as Parameters<
      typeof spacesRepositoryMock.runTouchByIdTransaction
    >[0];
    await cascade?.(tx);

    expect(spacesRepositoryMock.runTouchByIdTransaction).toHaveBeenCalledTimes(
      1,
    );
    expect(spacesRepositoryMock.runTouchByIdTransaction).toHaveBeenCalledWith(
      tx,
      "space-id",
      passedToUpdate?.updatedAt,
    );

    expect(notesRepositoryMock.updateById).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data,
    });
  });

  it("keeps provided updatedAt and cascades it to the parent space", async () => {
    notesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });

    const updatedAt = "2026-01-01T00:00:00.000Z";
    const result = await updateById(
      "note-id",
      {
        name: "new name",
        updatedAt,
      },
      "space-id",
    );

    expect(notesRepositoryMock.updateById).toHaveBeenCalledWith(
      "note-id",
      {
        name: "new name",
        updatedAt,
      },
      expect.any(Function),
    );
    expect(result).toEqual({
      data: {
        success: true,
      },
    });
  });

  it("passes repository error through", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    notesRepositoryMock.updateById.mockResolvedValue({
      error,
    });

    const result = await updateById(
      "note-id",
      {
        name: "new name",
      },
      "space-id",
    );

    expect(result).toEqual({
      error,
    });
  });

  it("resets complete of all note's items when canBeComplete is updated to false", async () => {
    notesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });
    noteItemsRepositoryMock.runResetCompleteByNoteIdsTransaction.mockResolvedValue(
      {
        data: {
          success: true,
        },
      },
    );

    const result = await updateById(
      "note-id",
      {
        canBeComplete: false,
      },
      "space-id",
    );

    const call = notesRepositoryMock.updateById.mock.calls[0];
    const passedToUpdate = call?.[1];
    expect(passedToUpdate?.updatedAt).toMatch(ISO_DATETIME_REGEX);

    const cascade = call?.[2];
    expect(typeof cascade).toBe("function");

    const tx = {} as Parameters<
      typeof noteItemsRepositoryMock.runResetCompleteByNoteIdsTransaction
    >[0];
    await cascade?.(tx);

    expect(
      noteItemsRepositoryMock.runResetCompleteByNoteIdsTransaction,
    ).toHaveBeenCalledTimes(1);
    expect(
      noteItemsRepositoryMock.runResetCompleteByNoteIdsTransaction,
    ).toHaveBeenCalledWith(
      tx,
      [
        "note-id",
      ],
      passedToUpdate?.updatedAt,
    );

    expect(result).toEqual({
      data: {
        success: true,
      },
    });
  });

  it("doesn't reset note's items when canBeComplete is not updated to false", async () => {
    notesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });

    await updateById(
      "note-id",
      {
        name: "new name",
      },
      "space-id",
    );

    const cascade = notesRepositoryMock.updateById.mock.calls[0]?.[2];
    const tx = {} as Parameters<
      typeof noteItemsRepositoryMock.runResetCompleteByNoteIdsTransaction
    >[0];
    await cascade?.(tx);

    expect(
      noteItemsRepositoryMock.runResetCompleteByNoteIdsTransaction,
    ).not.toHaveBeenCalled();
  });

  it("throws the reset error from the cascade when the reset transaction fails", async () => {
    notesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    noteItemsRepositoryMock.runResetCompleteByNoteIdsTransaction.mockResolvedValue(
      {
        error,
      },
    );

    await updateById(
      "note-id",
      {
        canBeComplete: false,
      },
      "space-id",
    );

    const cascade = notesRepositoryMock.updateById.mock.calls[0]?.[2];
    const tx = {} as Parameters<
      typeof noteItemsRepositoryMock.runResetCompleteByNoteIdsTransaction
    >[0];
    await expect(cascade?.(tx)).rejects.toEqual(error);
  });
});
