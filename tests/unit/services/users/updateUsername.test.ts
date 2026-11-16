/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

const { usersRepositoryMock, verifyCurrentPasswordMock } = vi.hoisted(() => ({
  usersRepositoryMock: {
    updateCredentials: vi.fn(),
  },
  verifyCurrentPasswordMock: vi.fn(),
}));

vi.mock("~~/server/repositories/users/index.js", () => ({
  default: usersRepositoryMock,
}));
vi.mock("~~/server/services/users/__verifyCurrentPassword.js", () => ({
  default: verifyCurrentPasswordMock,
}));

import updateUsername from "~~/server/services/users/__updateUsername.js";

describe("users service updateUsername", () => {
  beforeEach(() => vi.clearAllMocks());

  it("updates the username with the verified session version", {
    tags: [
      "auth",
    ],
  }, async () => {
    verifyCurrentPasswordMock.mockResolvedValue({
      data: {
        id: "user-id",
        password: "hash",
        sessionVersion: 4,
        username: "old",
      },
    });
    const repositoryResult = {
      data: {
        id: "user-id",
        sessionVersion: 5,
        username: "new",
      },
    };
    usersRepositoryMock.updateCredentials.mockResolvedValue(repositoryResult);

    await expect(
      updateUsername("user-id", {
        password: "password",
        username: "new",
      }),
    ).resolves.toBe(repositoryResult);
    expect(usersRepositoryMock.updateCredentials).toHaveBeenCalledWith(
      "user-id",
      4,
      expect.objectContaining({
        username: "new",
        updatedAt: expect.any(String),
      }),
    );
  });

  it("rejects an unchanged case-sensitive username", async () => {
    verifyCurrentPasswordMock.mockResolvedValue({
      data: {
        id: "user-id",
        password: "hash",
        sessionVersion: 1,
        username: "User",
      },
    });

    const result = await updateUsername("user-id", {
      password: "password",
      username: "User",
    });
    expect(result.error?.code).toBe(CustomError.codes.CONFLICT);
    expect(usersRepositoryMock.updateCredentials).not.toHaveBeenCalled();
  });

  it("allows changing username case", async () => {
    verifyCurrentPasswordMock.mockResolvedValue({
      data: {
        id: "user-id",
        password: "hash",
        sessionVersion: 1,
        username: "User",
      },
    });
    usersRepositoryMock.updateCredentials.mockResolvedValue({
      data: {},
    });

    await updateUsername("user-id", {
      password: "password",
      username: "user",
    });
    expect(usersRepositoryMock.updateCredentials).toHaveBeenCalled();
  });

  it("passes through password verification errors", async () => {
    const error = {
      code: CustomError.codes.INVALID,
      message: "invalid",
    };
    verifyCurrentPasswordMock.mockResolvedValue({
      error,
    });
    await expect(
      updateUsername("user-id", {
        password: "wrong",
        username: "new",
      }),
    ).resolves.toEqual({
      error,
    });
  });
});
