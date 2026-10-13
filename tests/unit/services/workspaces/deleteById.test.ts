import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import deleteById from "~~/server/services/workspaces/__deleteById.js";

const { workspacesRepositoryMock } = vi.hoisted(() => ({
  workspacesRepositoryMock: {
    deleteById: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: workspacesRepositoryMock,
}));

describe("workspaces service deleteById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    workspacesRepositoryMock.deleteById.mockResolvedValue({
      data: {
        success: true,
      },
    });
  });

  it("delegates deletion to the repository", async () => {
    const result = await deleteById("workspace-id");

    expect(workspacesRepositoryMock.deleteById).toHaveBeenCalledWith(
      "workspace-id",
    );
    expect(result).toEqual({
      data: {
        success: true,
      },
    });
  });

  it("passes repository delete error through", async () => {
    const error = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Try again later",
    });
    workspacesRepositoryMock.deleteById.mockResolvedValue({
      error,
    });

    const result = await deleteById("workspace-id");

    expect(result).toEqual({
      error,
    });
  });
});
