/**
 * Server log maintenance lifetime.
 *
 * @module-tag admin
 */
import { afterEach, expect, it, vi } from "vitest";

import plugin from "~~/server/plugins/logRetention.js";

const mocks = vi.hoisted(() => ({
  maintain: vi.fn(),
  migrate: vi.fn(),
}));
vi.mock("#imports", () => ({
  defineNitroPlugin: (setup: unknown) => setup,
}));
vi.mock("~~/server/utils/logger/logStorage/index.js", async () => ({
  default: {
    ...mocks,
    serialize: (
      await import("~~/server/utils/logger/logStorage/__serialize.js")
    ).default,
  },
}));

afterEach(() => vi.useRealTimers());

it("adopts legacy logs before expiration and drains queued work on shutdown", async () => {
  vi.useFakeTimers();
  const hook = vi.fn();
  const migration = Promise.withResolvers<void>();
  mocks.migrate.mockReturnValueOnce(migration.promise);
  const setup = plugin as unknown as (nitro: {
    hooks: {
      hook: typeof hook;
    };
  }) => void;
  setup({
    hooks: {
      hook,
    },
  });
  await Promise.resolve();
  expect(mocks.migrate).toHaveBeenCalledOnce();
  expect(mocks.maintain).not.toHaveBeenCalled();
  migration.resolve();
  await vi.advanceTimersByTimeAsync(0);
  expect(mocks.maintain).toHaveBeenCalledOnce();
  const pending = Promise.withResolvers<void>();
  mocks.maintain.mockReturnValueOnce(pending.promise);
  await vi.advanceTimersByTimeAsync(3_600_000);
  expect(mocks.maintain).toHaveBeenCalledTimes(2);
  expect(hook).toHaveBeenCalledWith("close", expect.any(Function));
  const finished = vi.fn();
  const closing = hook.mock.calls[0]?.[1]().then(finished);
  await vi.advanceTimersByTimeAsync(3_600_000);
  expect(finished).not.toHaveBeenCalled();
  pending.resolve();
  await closing;
  expect(finished).toHaveBeenCalledOnce();
  expect(mocks.maintain).toHaveBeenCalledTimes(2);
});
