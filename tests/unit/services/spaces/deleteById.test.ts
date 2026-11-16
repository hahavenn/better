/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import deleteById from "~~/server/services/spaces/__deleteById.js";

const { spacesRepositoryMock, usersServiceMock } = vi.hoisted(() => ({
  spacesRepositoryMock: {
    deleteById: vi.fn(),
  },
  usersServiceMock: {
    verifyCurrentPassword: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/spaces/index.js", () => ({
  default: spacesRepositoryMock,
}));

vi.mock("~~/server/services/users/index.js", () => ({
  default: usersServiceMock,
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

  it("delegates deletion without a verification callback when no password is submitted", async () => {
    const result = await deleteById("user-id", "space-id");

    expect(spacesRepositoryMock.deleteById).toHaveBeenCalledWith(
      "space-id",
      "user-id",
      undefined,
    );
    expect(usersServiceMock.verifyCurrentPassword).not.toHaveBeenCalled();
    expect(result).toEqual({
      data: {
        success: true,
      },
    });
  });

  it("passes a lazy current-password verification callback when a password is submitted", async () => {
    usersServiceMock.verifyCurrentPassword.mockResolvedValue({
      data: {
        sessionVersion: 3,
      },
    });

    await deleteById("user-id", "space-id", "current-password");

    const callback = spacesRepositoryMock.deleteById.mock.calls[0]?.[2];
    expect(callback).toEqual(expect.any(Function));
    expect(usersServiceMock.verifyCurrentPassword).not.toHaveBeenCalled();

    await callback?.();
    expect(usersServiceMock.verifyCurrentPassword).toHaveBeenCalledWith(
      "user-id",
      "current-password",
    );
  });

  it("passes repository delete error through", async () => {
    const error = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Try again later",
    });
    spacesRepositoryMock.deleteById.mockResolvedValue({
      error,
    });

    const result = await deleteById("user-id", "space-id");

    expect(result).toEqual({
      error,
    });
  });
});
