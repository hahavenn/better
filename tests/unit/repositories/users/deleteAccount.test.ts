import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import deleteAccount from "~~/server/repositories/users/__deleteAccount.js";

describe("users repository deleteAccount", () => {
  const returningMock = vi.fn();
  const whereMock = vi.fn(() => ({
    returning: returningMock,
  }));
  const tx = {
    delete: vi.fn(() => ({
      where: whereMock,
    })),
  } as unknown as Transaction;

  beforeEach(() => {
    vi.clearAllMocks();
    returningMock.mockReturnValue(
      Promise.resolve([
        {
          id: "user-id",
        },
      ]),
    );
    dbMock.transaction.mockImplementation(
      (callback: (transaction: Transaction) => Promise<unknown>) =>
        callback(tx),
    );
  });

  it("runs related cleanup before deleting the versioned user", async () => {
    const runCleanup = vi.fn(async () => ({
      data: {
        success: true as const,
      },
    }));

    const result = await deleteAccount("user-id", 4, [
      runCleanup,
    ]);

    expect(runCleanup).toHaveBeenCalledWith(tx, "user-id");
    expect(tx.delete).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data: {
        success: true,
      },
    });
  });

  it("returns a cleanup error without deleting the user", async () => {
    const error = CustomError.create({
      code: CustomError.codes.FATAL,
      message: "Cleanup failed",
    });

    const result = await deleteAccount("user-id", 4, [
      vi.fn(async () => ({
        error,
      })),
    ]);

    expect(result).toEqual({
      error,
    });
    expect(tx.delete).not.toHaveBeenCalled();
  });

  it("returns a conflict when the verified session version changed", async () => {
    returningMock.mockReturnValue(Promise.resolve([]));

    const result = await deleteAccount("user-id", 4, []);

    expect(result).toEqual({
      error: {
        code: CustomError.codes.CONFLICT,
        message: "User credentials changed during account deletion",
      },
    });
  });

  it("returns retry on SQLITE_BUSY", async () => {
    dbMock.transaction.mockRejectedValueOnce(
      __createSQLiteError("SQLITE_BUSY"),
    );

    const result = await deleteAccount("user-id", 4, []);

    expect(result).toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
  });

  it("logs and returns fatal for another SQLite error", async () => {
    dbMock.transaction.mockRejectedValueOnce(
      __createSQLiteError("SQLITE_CONSTRAINT"),
    );

    const result = await deleteAccount("user-id", 4, []);

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock).toHaveBeenCalledWith("SQLITE_CONSTRAINT", {
      type: LOG_TYPES.SQLITE,
    });
  });
});
