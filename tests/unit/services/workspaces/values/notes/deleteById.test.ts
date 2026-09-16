import { beforeEach, describe, expect, it, vi } from "vitest";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import deleteById from "~~/server/services/workspaces/values/notes/__deleteById.js";

const { notesRepositoryMock, workspacesRepositoryMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    deleteById: vi.fn(),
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

describe("notes service deleteById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates to repository, cascades current time to the parent workspace and passes data through", async () => {
    const data = {
      success: true,
    };
    notesRepositoryMock.deleteById.mockResolvedValue({
      data,
    });

    const result = await deleteById("note-id", "workspace-id");

    const call = notesRepositoryMock.deleteById.mock.calls[0];
    const cascade = call?.[1];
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

    expect(notesRepositoryMock.deleteById).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data,
    });
  });

  it("passes repository error through", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    notesRepositoryMock.deleteById.mockResolvedValue({
      error,
    });

    const result = await deleteById("note-id", "workspace-id");

    expect(result).toEqual({
      error,
    });
  });
});
