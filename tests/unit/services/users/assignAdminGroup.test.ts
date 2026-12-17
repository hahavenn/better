/**
 * Administrative access and group contracts.
 *
 * @module-tag admin
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { USER_GROUP_IDS } from "~~/shared/constants/userGroups.js";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  add: vi.fn(),
}));
vi.mock("~~/server/repositories/users/index.js", () => ({
  default: {
    getById: mocks.get,
  },
}));
vi.mock("~~/server/services/userGroups/index.js", () => ({
  default: {
    add: mocks.add,
  },
}));

import assignAdminGroup from "~~/server/services/users/__assignAdminGroup.js";

beforeEach(() => vi.resetAllMocks());
describe("administrator assignment", () => {
  it("checks an existing account before idempotently adding only the administrative membership", async () => {
    mocks.get.mockResolvedValue({
      data: {
        id: "owner",
      },
    });
    mocks.add.mockResolvedValue({
      data: {
        success: true,
      },
    });
    await expect(assignAdminGroup("owner")).resolves.toEqual({
      data: true,
    });
    expect(mocks.get).toHaveBeenCalledWith("owner", [
      "id",
    ]);
    expect(mocks.add).toHaveBeenCalledWith("owner", USER_GROUP_IDS.ADMIN);
  });
  it("does not create accounts or memberships when the configured account is missing", async () => {
    mocks.get.mockResolvedValue({
      error: {
        code: "notFound",
        message: "missing",
      },
    });
    await expect(assignAdminGroup("missing")).resolves.toEqual({
      data: false,
    });
    expect(mocks.add).not.toHaveBeenCalled();
  });
  it("passes through lookup and assignment failures", async () => {
    const failure = {
      error: {
        code: "retry",
        message: "busy",
      },
    };
    mocks.get.mockResolvedValueOnce(failure).mockResolvedValueOnce({
      data: {
        id: "owner",
      },
    });
    await expect(assignAdminGroup("owner")).resolves.toBe(failure);
    expect(mocks.add).not.toHaveBeenCalled();
    mocks.add.mockResolvedValue(failure);
    await expect(assignAdminGroup("owner")).resolves.toBe(failure);
  });
});
