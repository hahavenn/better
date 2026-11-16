/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const { usersRepositoryMock } = vi.hoisted(() => ({
  usersRepositoryMock: {
    getById: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/users/index.js", () => ({
  default: usersRepositoryMock,
}));

import getSessionFields from "~~/server/services/users/__getSessionFields.js";

describe("users service getSessionFields", () => {
  beforeEach(() => vi.clearAllMocks());

  it("requests only fields required by a session", async () => {
    const result = {
      data: {
        id: "user-id",
        sessionVersion: 1,
        username: "user",
      },
    };
    usersRepositoryMock.getById.mockResolvedValue(result);

    await expect(getSessionFields("user-id")).resolves.toBe(result);
    expect(usersRepositoryMock.getById).toHaveBeenCalledWith("user-id", [
      "id",
      "username",
      "sessionVersion",
    ]);
  });
});
