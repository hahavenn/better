/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

const {
  hashPasswordMock,
  usersRepositoryMock,
  verifyCurrentPasswordMock,
  verifyUserPasswordMock,
} = vi.hoisted(() => ({
  hashPasswordMock: vi.fn(),
  usersRepositoryMock: {
    updateCredentials: vi.fn(),
  },
  verifyCurrentPasswordMock: vi.fn(),
  verifyUserPasswordMock: vi.fn(),
}));

vi.mock("#imports", () => ({
  hashPassword: hashPasswordMock,
}));
vi.mock("~~/server/repositories/users/index.js", () => ({
  default: usersRepositoryMock,
}));
vi.mock("~~/server/services/users/__verifyCurrentPassword.js", () => ({
  default: verifyCurrentPasswordMock,
}));
vi.mock("~~/server/services/users/__verifyUserPassword.js", () => ({
  default: verifyUserPasswordMock,
}));

import updatePassword from "~~/server/services/users/__updatePassword.js";

describe("users service updatePassword", () => {
  beforeEach(() => vi.clearAllMocks());

  it("hashes and updates a different password", {
    tags: [
      "auth",
    ],
  }, async () => {
    verifyCurrentPasswordMock.mockResolvedValue({
      data: {
        id: "user-id",
        password: "old-hash",
        sessionVersion: 2,
        username: "user",
      },
    });
    verifyUserPasswordMock.mockResolvedValue({
      error: {
        code: CustomError.codes.INVALID,
      },
    });
    hashPasswordMock.mockResolvedValue("new-hash");
    const repositoryResult = {
      data: {
        id: "user-id",
        sessionVersion: 3,
        username: "user",
      },
    };
    usersRepositoryMock.updateCredentials.mockResolvedValue(repositoryResult);

    await expect(
      updatePassword("user-id", {
        currentPassword: "old",
        password: "new",
      }),
    ).resolves.toBe(repositoryResult);
    expect(hashPasswordMock).toHaveBeenCalledWith("new");
    expect(usersRepositoryMock.updateCredentials).toHaveBeenCalledWith(
      "user-id",
      2,
      expect.objectContaining({
        password: "new-hash",
        updatedAt: expect.any(String),
      }),
    );
  });

  it("rejects reusing the current password", async () => {
    verifyCurrentPasswordMock.mockResolvedValue({
      data: {
        id: "user-id",
        password: "old-hash",
        sessionVersion: 2,
        username: "user",
      },
    });
    verifyUserPasswordMock.mockResolvedValue({
      success: true,
    });

    const result = await updatePassword("user-id", {
      currentPassword: "same",
      password: "same",
    });
    expect(result.error?.code).toBe(CustomError.codes.CONFLICT);
    expect(hashPasswordMock).not.toHaveBeenCalled();
  });

  it("passes through current password verification errors", async () => {
    const error = {
      code: CustomError.codes.INVALID,
      message: "invalid",
    };
    verifyCurrentPasswordMock.mockResolvedValue({
      error,
    });
    await expect(
      updatePassword("user-id", {
        currentPassword: "wrong",
        password: "new",
      }),
    ).resolves.toEqual({
      error,
    });
  });
});
