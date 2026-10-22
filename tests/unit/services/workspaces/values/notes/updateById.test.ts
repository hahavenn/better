import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteDataToUpdate } from "~~/shared/types/workspaces/values/notes/index.js";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import updateById from "~~/server/services/workspaces/values/notes/__updateById.js";

const {
  notesRepositoryMock,
  notesValuesRepositoryMock,
  workspacesRepositoryMock,
} = vi.hoisted(() => ({
  notesRepositoryMock: {
    updateById: vi.fn(),
  },
  notesValuesRepositoryMock: {
    runResetCompleteByNoteIdsTransaction: vi.fn(),
  },
  workspacesRepositoryMock: {
    runTouchByIdTransaction: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/workspaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

vi.mock(
  "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js",
  () => ({
    default: notesValuesRepositoryMock,
  }),
);

vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: workspacesRepositoryMock,
}));

describe("notes service updateById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sets updatedAt to current time when not provided and cascades it to the parent workspace", async () => {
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

    const result = await updateById("note-id", toUpdate, "workspace-id");

    const call = notesRepositoryMock.updateById.mock.calls[0];
    const passedToUpdate = call?.[1];
    expect(passedToUpdate?.updatedAt).toMatch(ISO_DATETIME_REGEX);

    // The cascade callback touches the workspace with the same timestamp
    const cascade = call?.[2];
    expect(typeof cascade).toBe("function");

    const tx = {} as Parameters<
      typeof workspacesRepositoryMock.runTouchByIdTransaction
    >[0];
    await cascade?.(tx);

    expect(
      workspacesRepositoryMock.runTouchByIdTransaction,
    ).toHaveBeenCalledTimes(1);
    expect(
      workspacesRepositoryMock.runTouchByIdTransaction,
    ).toHaveBeenCalledWith(tx, "workspace-id", passedToUpdate?.updatedAt);

    expect(notesRepositoryMock.updateById).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data,
    });
  });

  it("keeps provided updatedAt and cascades it to the parent workspace", async () => {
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
      "workspace-id",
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
      "workspace-id",
    );

    expect(result).toEqual({
      error,
    });
  });

  it("resets complete of all note's values when canBeComplete is updated to false", async () => {
    notesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });
    notesValuesRepositoryMock.runResetCompleteByNoteIdsTransaction.mockResolvedValue(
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
      "workspace-id",
    );

    const call = notesRepositoryMock.updateById.mock.calls[0];
    const passedToUpdate = call?.[1];
    expect(passedToUpdate?.updatedAt).toMatch(ISO_DATETIME_REGEX);

    const cascade = call?.[2];
    expect(typeof cascade).toBe("function");

    const tx = {} as Parameters<
      typeof notesValuesRepositoryMock.runResetCompleteByNoteIdsTransaction
    >[0];
    await cascade?.(tx);

    expect(
      notesValuesRepositoryMock.runResetCompleteByNoteIdsTransaction,
    ).toHaveBeenCalledTimes(1);
    expect(
      notesValuesRepositoryMock.runResetCompleteByNoteIdsTransaction,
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

  it("doesn't reset note's values when canBeComplete is not updated to false", async () => {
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
      "workspace-id",
    );

    const cascade = notesRepositoryMock.updateById.mock.calls[0]?.[2];
    const tx = {} as Parameters<
      typeof notesValuesRepositoryMock.runResetCompleteByNoteIdsTransaction
    >[0];
    await cascade?.(tx);

    expect(
      notesValuesRepositoryMock.runResetCompleteByNoteIdsTransaction,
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
    notesValuesRepositoryMock.runResetCompleteByNoteIdsTransaction.mockResolvedValue(
      {
        error,
      },
    );

    await updateById(
      "note-id",
      {
        canBeComplete: false,
      },
      "workspace-id",
    );

    const cascade = notesRepositoryMock.updateById.mock.calls[0]?.[2];
    const tx = {} as Parameters<
      typeof notesValuesRepositoryMock.runResetCompleteByNoteIdsTransaction
    >[0];
    await expect(cascade?.(tx)).rejects.toEqual(error);
  });
});
