/**
 * Safe mapping of disk and database exhaustion.
 *
 * @module-tag files
 */
import { describe, expect, it } from "vitest";

import { STORAGE_MESSAGES } from "~~/shared/constants/storage.js";

import storageMessageKey from "~~/app/utils/errors/storageMessageKey.js";
import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";
import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

describe("storage failure boundaries", () => {
  it.each([
    "ENOSPC",
    "EDQUOT",
    "53100",
  ])("maps nested %s without exposing raw diagnostics", (code) => {
    const error = storageError({
      cause: {
        cause: {
          code,
          message: "password and SQL",
        },
      },
    });
    expect(error).toEqual({
      code: CustomError.codes.STORAGE,
      message:
        code === "53100" ? STORAGE_MESSAGES.DATABASE : STORAGE_MESSAGES.DISK,
    });
    if (!error) {
      throw new Error("Expected mapped storage failure");
    }
    expect(serviceErrorStatus(error)).toBe(507);
  });
  it("bounds cause inspection, handles cycles and preserves known reasons", () => {
    const cycle: {
      cause?: unknown;
    } = {};
    cycle.cause = cycle;
    expect(storageError(cycle)).toBeNull();
    expect(storageError(null)).toBeNull();
    expect(
      storageError({
        code: "40001",
      }),
    ).toBeNull();
    const error = CustomError.create({
      code: CustomError.codes.STORAGE,
      message: STORAGE_MESSAGES.QUOTA,
    });
    expect(storageError(error)).toBe(error);
    expect(
      serviceErrorStatus(
        CustomError.create({
          code: CustomError.codes.RETRY,
          message: "busy",
        }),
      ),
    ).toBe(503);
    expect(
      serviceErrorStatus(
        CustomError.create({
          code: CustomError.codes.FATAL,
          message: "failed",
        }),
      ),
    ).toBe(500);
  });
  it.each([
    [
      STORAGE_MESSAGES.QUOTA,
      "errors.storage_quota",
    ],
    [
      STORAGE_MESSAGES.DISK,
      "errors.storage_full",
    ],
    [
      STORAGE_MESSAGES.UNAVAILABLE,
      "errors.storage_unavailable",
    ],
    [
      STORAGE_MESSAGES.DATABASE,
      "errors.database_storage",
    ],
    [
      "unknown",
      "errors.storage_full",
    ],
  ])("provides a localized message key for %s", (reason, key) => {
    expect(storageMessageKey(reason)).toBe(key);
  });
});
