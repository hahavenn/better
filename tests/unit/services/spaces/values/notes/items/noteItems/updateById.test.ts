/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteItemDataToUpdate } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import updateById from "~~/server/services/spaces/values/notes/items/noteItems/__updateById.js";

const { notesRepositoryMock, noteItemsRepositoryMock, spacesRepositoryMock } =
  vi.hoisted(() => ({
    notesRepositoryMock: {
      runTouchByIdsTransaction: vi.fn(),
    },
    noteItemsRepositoryMock: {
      getById: vi.fn(),
      updateById: vi.fn(),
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

describe("noteItems service updateById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sets updatedAt to current time when not provided and cascades it to the parent note and space", async () => {
    const data = {
      success: true,
    };
    noteItemsRepositoryMock.updateById.mockResolvedValue({
      data,
    });

    const toUpdate: NoteItemDataToUpdate = {
      complete: true,
      value: "new value",
    };

    const result = await updateById(
      "note-item-id",
      toUpdate,
      "note-id",
      "space-id",
    );

    const call = noteItemsRepositoryMock.updateById.mock.calls[0];
    const passedToUpdate = call?.[1];
    expect(passedToUpdate?.updatedAt).toMatch(ISO_DATETIME_REGEX);

    // The cascade callback touches the parent note and space
    // with the same timestamp
    const cascade = call?.[2];
    expect(typeof cascade).toBe("function");

    const tx = {} as Parameters<
      typeof spacesRepositoryMock.runTouchByIdTransaction
    >[0];
    await cascade?.(tx);

    expect(notesRepositoryMock.runTouchByIdsTransaction).toHaveBeenCalledTimes(
      1,
    );
    expect(notesRepositoryMock.runTouchByIdsTransaction).toHaveBeenCalledWith(
      tx,
      [
        "note-id",
      ],
      passedToUpdate?.updatedAt,
    );
    expect(spacesRepositoryMock.runTouchByIdTransaction).toHaveBeenCalledTimes(
      1,
    );
    expect(spacesRepositoryMock.runTouchByIdTransaction).toHaveBeenCalledWith(
      tx,
      "space-id",
      passedToUpdate?.updatedAt,
    );

    expect(noteItemsRepositoryMock.updateById).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data,
    });
  });

  it("keeps provided updatedAt and cascades it to the parent note and space", async () => {
    noteItemsRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });

    const updatedAt = "2026-01-01T00:00:00.000Z";
    const result = await updateById(
      "note-item-id",
      {
        value: "new value",
        updatedAt,
      },
      "note-id",
      "space-id",
    );

    expect(noteItemsRepositoryMock.updateById).toHaveBeenCalledWith(
      "note-item-id",
      {
        value: "new value",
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
    noteItemsRepositoryMock.updateById.mockResolvedValue({
      error,
    });

    const result = await updateById(
      "note-item-id",
      {
        value: "new value",
      },
      "note-id",
      "space-id",
    );

    expect(result).toEqual({
      error,
    });
  });

  it("allows retaining the current file type when editing a caption", {
    tags: [
      "files",
    ],
  }, async () => {
    noteItemsRepositoryMock.getById.mockResolvedValue({
      data: {
        type: "image",
      },
    });
    noteItemsRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });
    const result = await updateById(
      "item",
      {
        type: "image",
        value: "Caption",
      },
      "note",
      "space",
    );
    expect(noteItemsRepositoryMock.getById).toHaveBeenCalledWith("item");
    expect(noteItemsRepositoryMock.updateById).toHaveBeenCalledWith(
      "item",
      expect.objectContaining({
        type: "image",
        value: "Caption",
      }),
      expect.any(Function),
    );
    expect(result).toEqual({
      data: {
        success: true,
      },
    });
  });

  it("refuses a type change before writing or touching parents", {
    tags: [
      "files",
    ],
  }, async () => {
    noteItemsRepositoryMock.getById.mockResolvedValue({
      data: {
        type: "image",
      },
    });
    const result = await updateById(
      "item",
      {
        type: "text",
      },
      "note",
      "space",
    );
    expect(result.error?.code).toBe(CustomError.codes.NOT_FOUND);
    expect(noteItemsRepositoryMock.updateById).not.toHaveBeenCalled();
    expect(notesRepositoryMock.runTouchByIdsTransaction).not.toHaveBeenCalled();
  });

  it("passes the current-item lookup failure through without writing", {
    tags: [
      "files",
    ],
  }, async () => {
    const error = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Retry lookup",
    });
    noteItemsRepositoryMock.getById.mockResolvedValue({
      error,
    });
    expect(
      await updateById(
        "item",
        {
          type: "image",
        },
        "note",
        "space",
      ),
    ).toEqual({
      error,
    });
    expect(noteItemsRepositoryMock.updateById).not.toHaveBeenCalled();
  });
});
