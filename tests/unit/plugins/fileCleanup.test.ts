/**
 * Tests for files.
 *
 * @module-tag files
 */
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cleanup: vi.fn(),
  log: vi.fn(),
  timer: vi.fn(),
  stop: vi.fn(),
}));
vi.mock("#imports", () => ({
  defineNitroPlugin: (setup: unknown) => setup,
  logger: mocks.log,
}));
vi.mock("~~/server/services/files/index.js", () => ({
  default: {
    cleanup: mocks.cleanup,
  },
}));

import plugin from "~~/server/plugins/fileCleanup.js";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("file cleanup plugin", () => {
  it("does not overlap jobs, survives errors and releases its timer on shutdown", async () => {
    let tick: (() => Promise<void>) | undefined;
    let close: (() => void) | undefined;
    const unref = vi.fn();
    vi.stubGlobal(
      "setInterval",
      vi.fn((callback, interval) => {
        expect(interval).toBe(60_000);
        tick = callback;
        return {
          unref,
        };
      }),
    );
    vi.stubGlobal("clearInterval", mocks.stop);
    (plugin as unknown as (nitro: object) => void)({
      hooks: {
        hook: (name: string, callback: () => void) => {
          expect(name).toBe("close");
          close = callback;
        },
      },
    });
    let resolve: ((value: unknown) => void) | undefined;
    mocks.cleanup.mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    const running = tick?.();
    await tick?.();
    expect(mocks.cleanup).toHaveBeenCalledOnce();
    resolve?.({
      data: null,
    });
    await running;
    mocks.cleanup.mockRejectedValueOnce(new Error("temporary"));
    await tick?.();
    expect(mocks.log).toHaveBeenCalled();
    mocks.cleanup.mockResolvedValue({
      data: null,
    });
    await tick?.();
    expect(mocks.cleanup).toHaveBeenCalledTimes(3);
    expect(unref).toHaveBeenCalledOnce();
    close?.();
    expect(mocks.stop).toHaveBeenCalledOnce();
  });
});
