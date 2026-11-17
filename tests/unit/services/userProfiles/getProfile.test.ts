/**
 * Owner profile reads.
 *
 * @module-tag profile
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_PROFILE } from "~~/shared/constants/profile.js";

import createBaseData from "~~/tests/helpers/userProfiles/__createBaseData.js";

import getProfile from "~~/server/services/userProfiles/__getProfile.js";

const { getMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
}));
vi.mock("~~/server/repositories/userProfiles/index.js", () => ({
  default: {
    getByUserId: getMock,
  },
}));

describe("getProfile", () => {
  beforeEach(() => getMock.mockReset());
  it("reads only the supplied owner and projects the returned row", async () => {
    getMock.mockResolvedValue({
      data: {
        ...createBaseData(),
        userId: "owner",
        createdAt: "2026-11-17T00:00:00.000Z",
      },
    });
    await expect(getProfile("owner")).resolves.toEqual({
      data: createBaseData(),
    });
    expect(getMock).toHaveBeenCalledWith("owner");
  });
  it("returns defaults without creating a database row", async () => {
    getMock.mockResolvedValue({
      data: null,
    });
    await expect(getProfile("owner")).resolves.toEqual({
      data: DEFAULT_PROFILE,
    });
    expect(getMock).toHaveBeenCalledOnce();
  });
  it("preserves repository errors", async () => {
    const result = {
      error: {
        code: 503,
        message: "Unavailable",
      },
    };
    getMock.mockResolvedValue(result);
    await expect(getProfile("owner")).resolves.toBe(result);
  });
});
