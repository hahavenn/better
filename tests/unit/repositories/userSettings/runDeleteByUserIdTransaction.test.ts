import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import { loggerMock } from "~~/tests/helpers/repositories/__mockImports.js";

import runDeleteByUserIdTransaction from "~~/server/repositories/userSettings/__runDeleteByUserIdTransaction.js";

describe("userSettings repository runDeleteByUserIdTransaction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function createTransaction(error: unknown) {
    return {
      delete: () => ({
        where: () => Promise.reject(error),
      }),
    } as unknown as Transaction;
  }

  it("rethrows SQLITE_BUSY for the outer transaction", async () => {
    const error = __createSQLiteError("SQLITE_BUSY");

    await expect(
      runDeleteByUserIdTransaction(createTransaction(error), "user-id"),
    ).rejects.toBe(error);
  });

  it("logs and returns fatal on another SQLite error", async () => {
    await expect(
      runDeleteByUserIdTransaction(
        createTransaction(__createSQLiteError("SQLITE_READONLY")),
        "user-id",
      ),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock).toHaveBeenCalledWith("SQLITE_READONLY", {
      type: LOG_TYPES.SQLITE,
    });
  });
});
