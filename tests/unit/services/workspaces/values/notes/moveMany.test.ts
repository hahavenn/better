import { beforeEach, describe, expect, it, vi } from "vitest";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import moveMany from "~~/server/services/workspaces/values/notes/__moveMany.js";

const { notesRepositoryMock, workspacesRepositoryMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    moveMany: vi.fn(),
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

describe("notes service moveMany", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    notesRepositoryMock.moveMany.mockResolvedValue({
      data: [],
    });
  });

  it("forwards selected ids and touches both workspaces", async () => {
    await moveMany(
      "source-workspace-id",
      [
        "first-note-id",
        "second-note-id",
      ],
      "target-workspace-id",
    );

    const call = notesRepositoryMock.moveMany.mock.calls[0];
    expect(call?.slice(0, 3)).toEqual([
      "source-workspace-id",
      [
        "first-note-id",
        "second-note-id",
      ],
      "target-workspace-id",
    ]);
    expect(call?.[3]).toMatch(ISO_DATETIME_REGEX);

    const tx = {};
    await call?.[4](tx);
    expect(workspacesRepositoryMock.runTouchByIdTransaction.mock.calls).toEqual(
      [
        [
          tx,
          "source-workspace-id",
          call?.[3],
        ],
        [
          tx,
          "target-workspace-id",
          call?.[3],
        ],
      ],
    );
  });

  it("forwards all mode and the repository result", async () => {
    const result = {
      data: [],
    };
    notesRepositoryMock.moveMany.mockResolvedValue(result);

    await expect(
      moveMany("source-workspace-id", null, "target-workspace-id"),
    ).resolves.toBe(result);
  });

  it("passes through repository errors", async () => {
    const error = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Try again later",
    });
    notesRepositoryMock.moveMany.mockResolvedValue({
      error,
    });

    await expect(
      moveMany(
        "source-workspace-id",
        [
          "note-id",
        ],
        "target-workspace-id",
      ),
    ).resolves.toEqual({
      error,
    });
  });
});
