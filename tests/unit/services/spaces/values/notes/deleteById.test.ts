/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import deleteById from "~~/server/services/spaces/values/notes/__deleteById.js";

const { notesRepositoryMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    deleteMany: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/spaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

describe("notes service deleteById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates one id to the shared deletion service and passes data through", async () => {
    const data = {
      success: true,
    };
    notesRepositoryMock.deleteMany.mockResolvedValue({
      data,
    });

    const result = await deleteById("note-id", "space-id");

    expect(notesRepositoryMock.deleteMany).toHaveBeenCalledWith(
      "space-id",
      [
        "note-id",
      ],
      expect.any(Function),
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

    const result = await deleteById("note-id", "space-id");

    expect(result).toEqual({
      error,
    });
  });
});
