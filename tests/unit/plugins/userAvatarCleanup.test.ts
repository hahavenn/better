/**
 * Non-overlapping avatar cleanup and shutdown ownership.
 *
 * @module-tag profile
 */
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cleanup: vi.fn(),
  logger: vi.fn(),
}));
vi.mock("#imports", () => ({
  defineNitroPlugin: (setup: unknown) => setup,
  logger: mocks.logger,
}));
vi.mock("~~/server/services/userProfiles/index.js", () => ({
  default: {
    cleanupAvatars: mocks.cleanup,
  },
}));

import plugin from "~~/server/plugins/userAvatarCleanup.js";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
describe("avatar cleanup scheduler", () => {
  it("does not overlap and waits for an active pass before completing shutdown", async () => {
    vi.useFakeTimers();
    const pending = Promise.withResolvers<{
      data: null;
    }>();
    mocks.cleanup.mockReset().mockReturnValue(pending.promise);
    let close: (() => Promise<void>) | undefined;
    (plugin as unknown as (nitro: object) => void)({
      hooks: {
        hook: (_name: string, callback: () => Promise<void>) => {
          close = callback;
        },
      },
    });
    await vi.advanceTimersByTimeAsync(120_000);
    expect(mocks.cleanup).toHaveBeenCalledOnce();
    const completed = vi.fn();
    const closing = close?.().then(completed);
    expect(vi.getTimerCount()).toBe(0);
    expect(completed).not.toHaveBeenCalled();
    pending.resolve({
      data: null,
    });
    await closing;
    expect(completed).toHaveBeenCalledOnce();
  });
  it("survives rejected and reported failures without exposing their private details", async () => {
    vi.useFakeTimers();
    mocks.cleanup
      .mockReset()
      .mockRejectedValueOnce(new Error("private path"))
      .mockResolvedValueOnce({
        error: {
          code: "retry",
        },
      })
      .mockResolvedValue({
        data: null,
      });
    mocks.logger.mockReset();
    let close: (() => Promise<void>) | undefined;
    (plugin as unknown as (nitro: object) => void)({
      hooks: {
        hook: (_name: string, callback: () => Promise<void>) => {
          close = callback;
        },
      },
    });
    await vi.advanceTimersByTimeAsync(180_000);
    expect(mocks.cleanup).toHaveBeenCalledTimes(3);
    expect(mocks.logger).toHaveBeenCalledTimes(2);
    expect(mocks.logger).toHaveBeenCalledWith("Avatar cleanup deferred");
    await close?.();
  });
});
