/**
 * Expired operation cleanup.
 *
 * @module-tag space/passwords
 */
import { expect, it, vi } from "vitest";

import collectExpiredOperations from "~~/server/services/spaces/values/passwords/__collectExpiredOperations.js";

const { logger, collect } = vi.hoisted(() => ({
  logger: vi.fn(),
  collect: vi.fn(),
}));
vi.mock("#imports", () => ({
  logger,
}));
vi.mock("~~/server/repositories/spaces/values/passwords/index.js", () => ({
  default: {
    collect,
  },
}));

it("reports a safe message on failure and allows the following pass", async () => {
  collect
    .mockRejectedValueOnce(new Error("private fixture"))
    .mockResolvedValueOnce(undefined);
  await collectExpiredOperations();
  await collectExpiredOperations();
  expect(collect).toHaveBeenCalledTimes(2);
  expect(logger.mock.calls).toEqual([
    [
      "Password operation cleanup deferred",
    ],
  ]);
});
