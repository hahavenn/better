import { beforeEach, describe, expect, it, vi } from "vitest";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import deleteMany from "~~/server/services/workspaces/values/notes/__deleteMany.js";

const { notesRepositoryMock, workspacesRepositoryMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    deleteMany: vi.fn(),
  },
  workspacesRepositoryMock: {
    runTouchByIdTransaction: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/workspaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: workspacesRepositoryMock,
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

    const result = await deleteMany("workspace-id", noteIds);

    const call = notesRepositoryMock.deleteMany.mock.calls[0];
    const cascade = call?.[2];
    expect(typeof cascade).toBe("function");

    const tx = {} as Parameters<
      typeof workspacesRepositoryMock.runTouchByIdTransaction
    >[0];
    await cascade?.(tx);

    const updatedAt =
      workspacesRepositoryMock.runTouchByIdTransaction.mock.calls[0]?.[2];
    expect(updatedAt).toMatch(ISO_DATETIME_REGEX);
    expect(
      workspacesRepositoryMock.runTouchByIdTransaction,
    ).toHaveBeenCalledWith(tx, "workspace-id", updatedAt);
    expect(notesRepositoryMock.deleteMany).toHaveBeenCalledWith(
      "workspace-id",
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

    const result = await deleteMany("workspace-id", [
      "note-id",
    ]);

    expect(result).toEqual({
      error,
    });
  });
});
