/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import move from "~~/server/services/spaces/values/notes/__move.js";

const { moveManyMock } = vi.hoisted(() => ({
  moveManyMock: vi.fn(),
}));

vi.mock("~~/server/services/spaces/values/notes/__moveMany.js", () => ({
  default: moveManyMock,
}));

const MOVED_NOTE = {
  afterId: null,
  canBeComplete: true,
  palette: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  id: "note-id",
  name: "Moved note",
  updatedAt: "2026-10-20T00:00:00.000Z",
  items: [],
  spaceId: "target-space-id",
};

describe("notes service move", () => {
  beforeEach(() => {
    moveManyMock.mockReset().mockResolvedValue({
      data: [
        MOVED_NOTE,
      ],
    });
  });

  it("delegates one id and unwraps the moved note", async () => {
    await expect(
      move("note-id", "source-space-id", "target-space-id"),
    ).resolves.toEqual({
      data: MOVED_NOTE,
    });
    expect(moveManyMock).toHaveBeenCalledWith(
      "source-space-id",
      [
        "note-id",
      ],
      "target-space-id",
    );
  });

  it("passes through a bulk move error", async () => {
    const error = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Try again later",
    });
    moveManyMock.mockResolvedValue({
      error,
    });

    await expect(
      move("note-id", "source-space-id", "target-space-id"),
    ).resolves.toEqual({
      error,
    });
  });

  it("returns fatal when bulk movement returns no note", async () => {
    moveManyMock.mockResolvedValue({
      data: [],
    });

    await expect(
      move("note-id", "source-space-id", "target-space-id"),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
  });
});
