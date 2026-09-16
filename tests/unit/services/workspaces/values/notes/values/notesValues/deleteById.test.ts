import { beforeEach, describe, expect, it, vi } from "vitest";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import deleteById from "~~/server/services/workspaces/values/notes/values/notesValues/__deleteById.js";

const {
  notesRepositoryMock,
  notesValuesRepositoryMock,
  workspacesRepositoryMock,
} = vi.hoisted(() => ({
  notesRepositoryMock: {
    runTouchByIdsTransaction: vi.fn(),
  },
  notesValuesRepositoryMock: {
    deleteById: vi.fn(),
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

describe("notesValues service deleteById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates to repository, cascades current time to the parent note and workspace and passes data through", async () => {
    const data = {
      success: true,
    };
    notesValuesRepositoryMock.deleteById.mockResolvedValue({
      data,
    });

    const result = await deleteById("note-value-id", "note-id", "workspace-id");

    const cascade = notesValuesRepositoryMock.deleteById.mock.calls[0]?.[1];
    expect(typeof cascade).toBe("function");

    const tx = {} as Parameters<
      typeof workspacesRepositoryMock.runTouchByIdTransaction
    >[0];
    await cascade?.(tx);

    const updatedAt =
      workspacesRepositoryMock.runTouchByIdTransaction.mock.calls[0]?.[2];
    expect(updatedAt).toMatch(ISO_DATETIME_REGEX);
    expect(notesRepositoryMock.runTouchByIdsTransaction).toHaveBeenCalledWith(
      tx,
      [
        "note-id",
      ],
      updatedAt,
    );
    expect(
      workspacesRepositoryMock.runTouchByIdTransaction,
    ).toHaveBeenCalledWith(tx, "workspace-id", updatedAt);

    expect(notesValuesRepositoryMock.deleteById).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data,
    });
  });

  it("passes repository error through", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    notesValuesRepositoryMock.deleteById.mockResolvedValue({
      error,
    });

    const result = await deleteById("note-value-id", "note-id", "workspace-id");

    expect(result).toEqual({
      error,
    });
  });
});
