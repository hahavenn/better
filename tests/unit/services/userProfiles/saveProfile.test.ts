/**
 * Atomic owner profile writes.
 *
 * @module-tag profile
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import createBaseData from "~~/tests/helpers/userProfiles/__createBaseData.js";

import saveProfile from "~~/server/services/userProfiles/__saveProfile.js";

const { updateMock } = vi.hoisted(() => ({
  updateMock: vi.fn(),
}));
vi.mock("~~/server/repositories/userProfiles/index.js", () => ({
  default: {
    updateByUserId: updateMock,
  },
}));

describe("saveProfile", () => {
  beforeEach(() => updateMock.mockReset());
  it("writes the complete normalized profile once and returns the saved projection", async () => {
    const data = createBaseData();
    updateMock.mockResolvedValue({
      data: {
        ...data,
        userId: "owner",
        createdAt: "2026-11-17T00:00:00.000Z",
      },
    });
    await expect(saveProfile("owner", data)).resolves.toEqual({
      data,
    });
    expect(updateMock).toHaveBeenCalledExactlyOnceWith("owner", data);
  });
  it("preserves a failed write without projecting undefined data", async () => {
    const result = {
      error: {
        code: 503,
        message: "Unavailable",
      },
    };
    updateMock.mockResolvedValue(result);
    await expect(saveProfile("owner", createBaseData())).resolves.toBe(result);
  });
});
