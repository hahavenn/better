import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import deleteAccount from "~~/server/services/users/__deleteAccount.js";

const {
  deleteDataTransactionRunnersMock,
  usersRepositoryMock,
  verifyCurrentPasswordMock,
} = vi.hoisted(() => ({
  deleteDataTransactionRunnersMock: [
    vi.fn(),
  ],
  usersRepositoryMock: {
    deleteAccount: vi.fn(),
  },
  verifyCurrentPasswordMock: vi.fn(),
}));

vi.mock("~~/server/repositories/users/index.js", () => ({
  default: usersRepositoryMock,
}));

vi.mock("~~/server/services/users/__deleteDataTransactionRunners.js", () => ({
  default: deleteDataTransactionRunnersMock,
}));

vi.mock("~~/server/services/users/__verifyCurrentPassword.js", () => ({
  default: verifyCurrentPasswordMock,
}));

describe("users service deleteAccount", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifyCurrentPasswordMock.mockResolvedValue({
      data: {
        id: "user-id",
        password: "hashed-password",
        sessionVersion: 3,
        username: "current-user",
      },
    });
    usersRepositoryMock.deleteAccount.mockResolvedValue({
      data: {
        success: true,
      },
    });
  });

  it("verifies credentials and delegates deletion with the current version", async () => {
    const result = await deleteAccount("user-id", {
      password: "current-password",
      username: "current-user",
    });

    expect(verifyCurrentPasswordMock).toHaveBeenCalledWith(
      "user-id",
      "current-password",
    );
    expect(usersRepositoryMock.deleteAccount).toHaveBeenCalledWith(
      "user-id",
      3,
      deleteDataTransactionRunnersMock,
    );
    expect(result).toEqual({
      data: {
        success: true,
      },
    });
  });

  it("rejects an incorrect username without deleting", async () => {
    const result = await deleteAccount("user-id", {
      password: "current-password",
      username: "other-user",
    });

    expect(result).toEqual({
      error: {
        code: CustomError.codes.INVALID,
        message: "Invalid username or password",
      },
    });
    expect(usersRepositoryMock.deleteAccount).not.toHaveBeenCalled();
  });

  it("normalizes an incorrect password without deleting", async () => {
    const error = CustomError.create({
      code: CustomError.codes.INVALID,
      message: "Invalid password",
    });
    verifyCurrentPasswordMock.mockResolvedValue({
      error,
    });

    const result = await deleteAccount("user-id", {
      password: "wrong-password",
      username: "current-user",
    });

    expect(result).toEqual({
      error: {
        code: CustomError.codes.INVALID,
        message: "Invalid username or password",
      },
    });
    expect(usersRepositoryMock.deleteAccount).not.toHaveBeenCalled();
  });

  it("passes non-credential verification errors through without deleting", async () => {
    const error = CustomError.create({
      code: CustomError.codes.FATAL,
      message: "Failed to load the user",
    });
    verifyCurrentPasswordMock.mockResolvedValue({
      error,
    });

    const result = await deleteAccount("user-id", {
      password: "current-password",
      username: "current-user",
    });

    expect(result).toEqual({
      error,
    });
    expect(usersRepositoryMock.deleteAccount).not.toHaveBeenCalled();
  });

  it("passes repository errors through", async () => {
    const error = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Try again later",
    });
    usersRepositoryMock.deleteAccount.mockResolvedValue({
      error,
    });

    const result = await deleteAccount("user-id", {
      password: "current-password",
      username: "current-user",
    });

    expect(result).toEqual({
      error,
    });
  });
});
