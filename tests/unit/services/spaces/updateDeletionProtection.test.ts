/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import updateDeletionProtection from "~~/server/services/spaces/__updateDeletionProtection.js";

const { spacesRepositoryMock, usersServiceMock } = vi.hoisted(() => ({
  spacesRepositoryMock: {
    updateDeletionProtection: vi.fn(),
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

describe("spaces service updateDeletionProtection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-03T12:00:00.000Z"));
    spacesRepositoryMock.updateDeletionProtection.mockResolvedValue({
      data: {
        success: true,
      },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("enables protection without a verification callback", async () => {
    const result = await updateDeletionProtection("user-id", "space-id", {
      enabled: true,
    });

    expect(spacesRepositoryMock.updateDeletionProtection).toHaveBeenCalledWith(
      "space-id",
      "user-id",
      true,
      "2026-11-03T12:00:00.000Z",
      undefined,
    );
    expect(usersServiceMock.verifyCurrentPassword).not.toHaveBeenCalled();
    expect(result).toEqual({
      data: {
        success: true,
      },
    });
  });

  it("passes lazy current-password verification when disabling protection", async () => {
    usersServiceMock.verifyCurrentPassword.mockResolvedValue({
      data: {
        sessionVersion: 4,
      },
    });

    await updateDeletionProtection("user-id", "space-id", {
      enabled: false,
      password: "current-password",
    });

    const callback =
      spacesRepositoryMock.updateDeletionProtection.mock.calls[0]?.[4];
    expect(callback).toEqual(expect.any(Function));
    expect(usersServiceMock.verifyCurrentPassword).not.toHaveBeenCalled();

    await callback?.();
    expect(usersServiceMock.verifyCurrentPassword).toHaveBeenCalledWith(
      "user-id",
      "current-password",
    );
  });

  it("passes repository errors through", async () => {
    const error = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Try again later",
    });
    spacesRepositoryMock.updateDeletionProtection.mockResolvedValue({
      error,
    });

    const result = await updateDeletionProtection("user-id", "space-id", {
      enabled: true,
    });

    expect(result).toEqual({
      error,
    });
  });
});
