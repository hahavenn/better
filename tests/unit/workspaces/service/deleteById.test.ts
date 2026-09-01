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
  });

  it("delegates to repository and passes data through", async () => {
    const data = {
      success: true,
    };
    workspacesRepositoryMock.deleteById.mockResolvedValue({
      data,
    });

    const result = await deleteById("workspace-id");

    expect(workspacesRepositoryMock.deleteById).toHaveBeenCalledWith(
      "workspace-id",
    );
    expect(workspacesRepositoryMock.deleteById).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data,
    });
  });

  it("passes repository error through", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    workspacesRepositoryMock.deleteById.mockResolvedValue({
      error,
    });

    const result = await deleteById("workspace-id");

    expect(result).toEqual({
      error,
    });
  });
});
