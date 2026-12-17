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
  createError: (data: object) => Object.assign(new Error("access"), data),
}));
vi.mock("~~/server/services/userGroups/index.js", () => ({
  default: {
    getByUserId: mocks.get,
  },
}));

import ensureAdminAccess from "~~/server/guards/ensureAdminAccess.js";

beforeEach(() => vi.resetAllMocks());
describe("administrative guard", () => {
  it("reads membership again so revocation immediately rejects the same account", async () => {
    mocks.get
      .mockResolvedValueOnce({
        data: [
          USER_GROUP_IDS.ADMIN,
        ],
      })
      .mockResolvedValueOnce({
        data: [],
      });
    await expect(ensureAdminAccess("owner")).resolves.toBeUndefined();
    await expect(ensureAdminAccess("owner")).rejects.toMatchObject({
      status: 403,
    });
    expect(mocks.get).toHaveBeenCalledTimes(2);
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
  ])("preserves infrastructure error %s", async (code, status) => {
    mocks.get.mockResolvedValue({
      error: {
        code,
        message: "unavailable",
      },
    });
    await expect(ensureAdminAccess("owner")).rejects.toMatchObject({
      status,
    });
  });
});
