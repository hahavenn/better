/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import verifyUserPassword from "~~/server/services/users/__verifyUserPassword.js";

const { verifyPasswordMock } = vi.hoisted(() => ({
  verifyPasswordMock: vi.fn(),
}));

vi.mock("#imports", () => ({
  verifyPassword: verifyPasswordMock,
}));

describe("users service verifyUserPassword", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns success when password matches hashed one", async () => {
    verifyPasswordMock.mockResolvedValue(true);

    const result = await verifyUserPassword("hashed-password", "password");

    expect(verifyPasswordMock).toHaveBeenCalledWith(
      "hashed-password",
      "password",
    );
    expect(result).toEqual({
      success: true,
    });
  });

  it("returns invalid error when password doesn't match", async () => {
    verifyPasswordMock.mockResolvedValue(false);

    const result = await verifyUserPassword("hashed-password", "wrong");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.INVALID,
        message: "Invalid password",
      },
    });
  });
});
