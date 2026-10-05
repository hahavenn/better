import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteValueDataToUpdate } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import updateById from "~~/server/services/workspaces/values/notes/values/notesValues/__updateById.js";

const {
  notesRepositoryMock,
  notesValuesRepositoryMock,
  workspacesRepositoryMock,
} = vi.hoisted(() => ({
  notesRepositoryMock: {
    runTouchByIdsTransaction: vi.fn(),
  },
  notesValuesRepositoryMock: {
    updateById: vi.fn(),
  },
  workspacesRepositoryMock: {
    runTouchByIdTransaction: vi.fn(),
  },
}));

vi.mock(
  "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js",
  () => ({
    default: notesValuesRepositoryMock,
  }),
);

vi.mock("~~/server/repositories/workspaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: workspacesRepositoryMock,
}));

describe("notesValues service updateById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sets updatedAt to current time when not provided and cascades it to the parent note and workspace", async () => {
    const data = {
      success: true,
    };
    notesValuesRepositoryMock.updateById.mockResolvedValue({
      data,
    });

    const toUpdate: NoteValueDataToUpdate = {
      complete: true,
      value: "new value",
    };

    const result = await updateById(
      "note-value-id",
      toUpdate,
      "note-id",
      "workspace-id",
    );

    const call = notesValuesRepositoryMock.updateById.mock.calls[0];
    const passedToUpdate = call?.[1];
    expect(passedToUpdate?.updatedAt).toMatch(ISO_DATETIME_REGEX);

    // The cascade callback touches the parent note and workspace
    // with the same timestamp
    const cascade = call?.[2];
    expect(typeof cascade).toBe("function");

    const tx = {} as Parameters<
      typeof workspacesRepositoryMock.runTouchByIdTransaction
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
    expect(
      workspacesRepositoryMock.runTouchByIdTransaction,
    ).toHaveBeenCalledTimes(1);
    expect(
      workspacesRepositoryMock.runTouchByIdTransaction,
    ).toHaveBeenCalledWith(tx, "workspace-id", passedToUpdate?.updatedAt);

    expect(notesValuesRepositoryMock.updateById).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data,
    });
  });

  it("keeps provided updatedAt and cascades it to the parent note and workspace", async () => {
    notesValuesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });

    const updatedAt = "2026-01-01T00:00:00.000Z";
    const result = await updateById(
      "note-value-id",
      {
        value: "new value",
        updatedAt,
      },
      "note-id",
      "workspace-id",
    );

    expect(notesValuesRepositoryMock.updateById).toHaveBeenCalledWith(
      "note-value-id",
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
    notesValuesRepositoryMock.updateById.mockResolvedValue({
      error,
    });

    const result = await updateById(
      "note-value-id",
      {
        value: "new value",
      },
      "note-id",
      "workspace-id",
    );

    expect(result).toEqual({
      error,
    });
  });
});
