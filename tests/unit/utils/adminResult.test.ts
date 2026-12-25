/**
 * Private administrative error handling.
 *
 * @module-tag admin
 */
import { expect, it, vi } from "vitest";

import adminResult from "~~/server/utils/adminResult.js";
import CustomError from "~~/shared/helpers/error/customError.js";

const logger = vi.hoisted(() => vi.fn());
vi.mock("#imports", () => ({
  logger,
}));

it.each([
  [
    "ENOENT",
    CustomError.codes.NOT_FOUND,
  ],
  [
    "ENOSPC",
    CustomError.codes.STORAGE,
  ],
  [
    "EDQUOT",
    CustomError.codes.STORAGE,
  ],
  [
    "EACCES",
    CustomError.codes.FATAL,
  ],
])("maps %s without leaking filesystem details", async (code, expected) => {
  const error = Object.assign(new Error("private path"), {
    code,
  });
  const result = await adminResult(() => Promise.reject(error));
  expect(result.error?.code).toBe(expected);
  expect(result.error?.message).not.toContain("private path");
  expect(logger).not.toHaveBeenCalledWith(error);
});

it("preserves a domain conflict for optimistic status changes", {
  tags: [
    "error-reports",
  ],
}, async () => {
  const error = CustomError.create({
    code: CustomError.codes.CONFLICT,
    message: "Stale report",
  });
  expect((await adminResult(() => Promise.reject(error))).error).toBe(error);
});
