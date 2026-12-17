/**
 * Administrative access and group contracts.
 *
 * @module-tag admin
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { USER_GROUP_IDS } from "~~/shared/constants/userGroups.js";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
}));
vi.mock("#imports", () => ({
  createError: (data: object) => Object.assign(new Error("session"), data),
}));
vi.mock("~~/server/services/userGroups/index.js", () => ({
  default: {
    getByUserId: mocks.get,
  },
}));
vi.mock("~~/server/services/users/index.js", async () => ({
  default: {
    buildAuthenticatedUserEntity: (
      await import("~~/server/services/users/__buildAuthenticatedUserEntity.js")
    ).default,
  },
}));

import getAuthenticatedUser from "~~/server/utils/session/getAuthenticatedUser.js";

beforeEach(() => vi.resetAllMocks());
describe("public session projection", () => {
  it("reads current groups and discards private and stale fields", async () => {
    mocks.get.mockResolvedValue({
      data: [
        USER_GROUP_IDS.ADMIN,
      ],
    });
    const input = {
      id: "owner",
      username: "name",
      password: "secret",
      groups: [
        "stale",
      ],
    };
    await expect(getAuthenticatedUser(input)).resolves.toEqual({
      id: "owner",
      username: "name",
      groups: [
        USER_GROUP_IDS.ADMIN,
      ],
    });
    expect(mocks.get).toHaveBeenCalledWith("owner");
  });
  it.each([
    [
      "retry",
      503,
    ],
    [
      "fatal",
      500,
    ],
  ])("does not substitute empty groups on %s", async (code, status) => {
    mocks.get.mockResolvedValue({
      error: {
        code,
        message: "unavailable",
      },
    });
    await expect(
      getAuthenticatedUser({
        id: "owner",
        username: "name",
      }),
    ).rejects.toMatchObject({
      status,
    });
  });
});
