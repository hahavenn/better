import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import deleteById from "~~/server/services/spaces/__deleteById.js";

const { spacesRepositoryMock } = vi.hoisted(() => ({
  spacesRepositoryMock: {
    deleteById: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/spaces/index.js", () => ({
  default: spacesRepositoryMock,
}));

describe("spaces service deleteById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    spacesRepositoryMock.deleteById.mockResolvedValue({
      data: {
        success: true,
      },
    });
  });

  it("delegates deletion to the repository", async () => {
    const result = await deleteById("space-id");

    expect(spacesRepositoryMock.deleteById).toHaveBeenCalledWith("space-id");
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
    spacesRepositoryMock.deleteById.mockResolvedValue({
      error,
    });

    const result = await deleteById("space-id");

    expect(result).toEqual({
      error,
    });
  });
});
