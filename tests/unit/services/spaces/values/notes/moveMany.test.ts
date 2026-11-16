/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import moveMany from "~~/server/services/spaces/values/notes/__moveMany.js";

const { notesRepositoryMock, spacesRepositoryMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    moveMany: vi.fn(),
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

describe("notes service moveMany", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    notesRepositoryMock.moveMany.mockResolvedValue({
      data: [],
    });
  });

  it("forwards selected ids and touches both spaces", async () => {
    await moveMany(
      "source-space-id",
      [
        "first-note-id",
        "second-note-id",
      ],
      "target-space-id",
    );

    const call = notesRepositoryMock.moveMany.mock.calls[0];
    expect(call?.slice(0, 3)).toEqual([
      "source-space-id",
      [
        "first-note-id",
        "second-note-id",
      ],
      "target-space-id",
    ]);
    expect(call?.[3]).toMatch(ISO_DATETIME_REGEX);

    const tx = {};
    await call?.[4](tx);
    expect(spacesRepositoryMock.runTouchByIdTransaction.mock.calls).toEqual([
      [
        tx,
        "source-space-id",
        call?.[3],
      ],
      [
        tx,
        "target-space-id",
        call?.[3],
      ],
    ]);
  });

  it("forwards all mode and the repository result", async () => {
    const result = {
      data: [],
    };
    notesRepositoryMock.moveMany.mockResolvedValue(result);

    await expect(
      moveMany("source-space-id", null, "target-space-id"),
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
        "source-space-id",
        [
          "note-id",
        ],
        "target-space-id",
      ),
    ).resolves.toEqual({
      error,
    });
  });
});
