/**
 * Fail-closed avatar byte reconciliation.
 *
 * @module-tag profile
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import cleanup from "~~/server/services/userProfiles/__cleanupAvatars.js";

const mocks = vi.hoisted(() => ({
  known: vi.fn(),
  collect: vi.fn(),
  logger: vi.fn(),
}));
vi.mock("#imports", () => ({
  logger: mocks.logger,
}));
vi.mock("~~/server/repositories/userProfiles/index.js", () => ({
  default: {
    knownAvatars: mocks.known,
  },
}));
vi.mock("~~/server/utils/files/attachments/index.js", () => ({
  default: {
    collect: mocks.collect,
  },
}));
beforeEach(() => vi.resetAllMocks());
describe("cleanupAvatars", () => {
  it("supplies live-reference lookup to the private namespace collector", async () => {
    mocks.known.mockResolvedValue({
      data: [
        "live",
      ],
    });
    mocks.collect.mockImplementation(async (_ns, lookup) => {
      expect(
        await lookup([
          "live",
          "old",
        ]),
      ).toEqual([
        "live",
      ]);
    });
    await expect(cleanup()).resolves.toEqual({
      data: null,
    });
    expect(mocks.known).toHaveBeenCalledWith([
      "live",
      "old",
    ]);
    expect(mocks.collect).toHaveBeenCalledWith(
      "userAvatars",
      expect.any(Function),
    );
  });
  it("propagates reference lookup failures rather than treating them as no references", async () => {
    const error = {
      code: "retry",
      message: "later",
    };
    mocks.known.mockResolvedValue({
      error,
    });
    mocks.collect.mockImplementation(async (_ns, lookup) =>
      lookup([
        "live",
      ]),
    );
    await expect(cleanup()).resolves.toEqual({
      error,
    });
  });
  it("maps unexpected storage errors without logging private paths", async () => {
    mocks.collect.mockRejectedValue(new Error("private path"));
    await expect(cleanup()).resolves.toHaveProperty("error.code", "fatal");
    expect(mocks.logger).toHaveBeenCalledWith("Avatar cleanup failed");
  });
});
