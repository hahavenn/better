/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbUser } from "~~/server/types/user.js";

import getAuthFields from "~~/server/services/users/__getAuthFields.js";

const { usersRepositoryMock } = vi.hoisted(() => ({
  usersRepositoryMock: {
    getByUsername: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/users/index.js", () => ({
  default: usersRepositoryMock,
}));

const __createBaseUser = (overrides: Partial<DbUser> = {}): DbUser =>
  ({
    createdAt: "2026-09-01T00:00:00.000Z",
    id: "user-id",
    password: "hashed-password",
    sessionVersion: 1,
    updatedAt: "2026-09-01T00:00:00.000Z",
    username: "username",
    ...overrides,
  }) as DbUser;

describe("users service getAuthFields", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns auth fields of user by username", async () => {
    const user = __createBaseUser();
    usersRepositoryMock.getByUsername.mockResolvedValue({
      data: user,
    });

    const result = await getAuthFields("username");

    expect(usersRepositoryMock.getByUsername).toHaveBeenCalledWith("username", [
      "id",
      "username",
      "password",
      "sessionVersion",
    ]);
    expect(result).toEqual({
      data: user,
    });
  });
});
