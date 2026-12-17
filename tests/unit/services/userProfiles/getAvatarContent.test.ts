/**
 * Authorization before private avatar byte access.
 *
 * @module-tag profile
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import content from "~~/server/services/userProfiles/__getAvatarContent.js";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  open: vi.fn(),
  logger: vi.fn(),
}));
vi.mock("#imports", () => ({
  logger: mocks.logger,
}));
vi.mock("~~/server/services/userProfiles/__getAvatar.js", () => ({
  default: mocks.get,
}));
vi.mock("~~/server/utils/files/attachments/index.js", () => ({
  default: {
    open: mocks.open,
  },
}));
beforeEach(() => vi.resetAllMocks());
describe("getAvatarContent", () => {
  it.each([
    null,
    {
      id: "other",
    },
  ])("does not open missing, stale or foreign versions", async (avatar) => {
    mocks.get.mockResolvedValue({
      data: avatar,
    });
    await expect(content("owner", "wanted")).resolves.toHaveProperty(
      "error.code",
      "notFound",
    );
    expect(mocks.open).not.toHaveBeenCalled();
  });
  it("propagates lookup failure before touching storage", async () => {
    const result = {
      error: {
        code: "retry",
        message: "later",
      },
    };
    mocks.get.mockResolvedValue(result);
    await expect(content("owner", "wanted")).resolves.toBe(result);
    expect(mocks.open).not.toHaveBeenCalled();
  });
  it("returns the owned handle with committed byte length for the HTTP owner", async () => {
    const avatar = {
      id: "wanted",
      size: 123,
      width: 8,
      height: 8,
    };
    const handle = {
      close: vi.fn(),
    };
    mocks.get.mockResolvedValue({
      data: avatar,
    });
    mocks.open.mockResolvedValue(handle);
    await expect(content("owner", "wanted")).resolves.toEqual({
      data: {
        avatar,
        handle,
      },
    });
    expect(mocks.get).toHaveBeenCalledWith("owner");
    expect(mocks.open).toHaveBeenCalledWith(
      "userAvatars",
      "wanted",
      "wanted",
      123,
    );
    expect(handle.close).not.toHaveBeenCalled();
  });
  it.each([
    {
      code: "ENOENT",
    },
    {
      code: "notFound",
      message: "gone",
    },
    new Error("private path"),
  ])("maps byte access failure safely", async (error) => {
    mocks.get.mockResolvedValue({
      data: {
        id: "wanted",
        size: 123,
      },
    });
    mocks.open.mockRejectedValue(
      error instanceof Error
        ? error
        : Object.assign(new Error("failed"), error),
    );
    const result = await content("owner", "wanted");
    expect(result).toHaveProperty("error");
    expect(JSON.stringify(result)).not.toContain("private path");
  });
});
