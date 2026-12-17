/**
 * Owner avatar metadata reads.
 *
 * @module-tag profile
 */
import { describe, expect, it, vi } from "vitest";

import getAvatar from "~~/server/services/userProfiles/__getAvatar.js";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
}));
vi.mock("~~/server/repositories/userProfiles/index.js", () => ({
  default: {
    getAvatar: mocks.get,
  },
}));
describe("getAvatar", () => {
  it.each([
    {
      data: null,
    },
    {
      data: {
        id: "version",
        width: 8,
        height: 8,
        size: 100,
      },
    },
    {
      error: {
        code: "retry",
        message: "later",
      },
    },
  ])("passes owner and repository result through", async (result) => {
    mocks.get.mockResolvedValue(result);
    await expect(getAvatar("owner")).resolves.toBe(result);
    expect(mocks.get).toHaveBeenLastCalledWith("owner");
  });
});
