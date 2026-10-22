import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import deleteById from "~~/server/services/workspaces/values/notes/__deleteById.js";

const { notesRepositoryMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    deleteMany: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/workspaces/values/notes/index.js", () => ({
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

    const result = await deleteById("note-id", "workspace-id");

    expect(notesRepositoryMock.deleteMany).toHaveBeenCalledWith(
      "workspace-id",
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

    const result = await deleteById("note-id", "workspace-id");

    expect(result).toEqual({
      error,
    });
  });
});
