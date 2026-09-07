import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import deleteById from "~~/server/services/workspaces/values/notes/__deleteById.js";

const { notesRepositoryMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    deleteById: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/workspaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

describe("notes service deleteById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates to repository and passes data through", async () => {
    const data = {
      success: true,
    };
    notesRepositoryMock.deleteById.mockResolvedValue({
      data,
    });

    const result = await deleteById("note-id");

    expect(notesRepositoryMock.deleteById).toHaveBeenCalledWith("note-id");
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

    const result = await deleteById("note-id");

    expect(result).toEqual({
      error,
    });
  });
});
