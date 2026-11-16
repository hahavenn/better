/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

const { usersRepositoryMock, verifyUserPasswordMock } = vi.hoisted(() => ({
  usersRepositoryMock: {
    getById: vi.fn(),
  },
  verifyUserPasswordMock: vi.fn(),
}));

vi.mock("~~/server/repositories/users/index.js", () => ({
  default: usersRepositoryMock,
}));
vi.mock("~~/server/services/users/__verifyUserPassword.js", () => ({
  default: verifyUserPasswordMock,
}));

import verifyCurrentPassword from "~~/server/services/users/__verifyCurrentPassword.js";

describe("users service verifyCurrentPassword", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns auth fields after verifying the submitted password", async () => {
    const user = {
      id: "user-id",
      password: "hash",
      sessionVersion: 1,
      username: "user",
    };
    usersRepositoryMock.getById.mockResolvedValue({
      data: user,
    });
    verifyUserPasswordMock.mockResolvedValue({
      success: true,
    });

    await expect(verifyCurrentPassword("user-id", "password")).resolves.toEqual(
      {
        data: user,
      },
    );
    expect(usersRepositoryMock.getById).toHaveBeenCalledWith("user-id", [
      "id",
      "password",
      "sessionVersion",
      "username",
    ]);
    expect(verifyUserPasswordMock).toHaveBeenCalledWith("hash", "password");
  });

  it("passes through repository and password errors", async () => {
    const repositoryError = {
      code: CustomError.codes.RETRY,
      message: "retry",
    };
    usersRepositoryMock.getById.mockResolvedValueOnce({
      error: repositoryError,
    });
    await expect(verifyCurrentPassword("user-id", "password")).resolves.toEqual(
      {
        error: repositoryError,
      },
    );

    const passwordError = {
      code: CustomError.codes.INVALID,
      message: "invalid",
    };
    usersRepositoryMock.getById.mockResolvedValueOnce({
      data: {
        id: "user-id",
        password: "hash",
        sessionVersion: 1,
        username: "user",
      },
    });
    verifyUserPasswordMock.mockResolvedValue({
      error: passwordError,
    });
    await expect(verifyCurrentPassword("user-id", "wrong")).resolves.toEqual({
      error: passwordError,
    });
  });

  it("returns fatal when required selected fields are absent", async () => {
    usersRepositoryMock.getById.mockResolvedValue({
      data: {
        id: "user-id",
      },
    });

    const result = await verifyCurrentPassword("user-id", "password");
    expect(result.error?.code).toBe(CustomError.codes.FATAL);
    expect(verifyUserPasswordMock).not.toHaveBeenCalled();
  });
});
