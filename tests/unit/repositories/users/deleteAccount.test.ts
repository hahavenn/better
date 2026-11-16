/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import deleteAccount from "~~/server/repositories/users/__deleteAccount.js";

beforeEach(() => vi.resetAllMocks());

describe("users repository deleteAccount", () => {
  it("rejects a changed session version before deleting any owned data", {
    tags: [
      "auth",
    ],
  }, async () => {
    const lock = vi.fn().mockResolvedValue([]);
    const tx = {
      select: vi.fn(() => ({
        from: () => ({
          where: () => ({
            for: lock,
          }),
        }),
      })),
      delete: vi.fn(),
    };
    dbMock.transaction.mockImplementation(async (run) => await run(tx));

    expect(await deleteAccount("user-id", 4)).toEqual({
      error: {
        code: CustomError.codes.CONFLICT,
        message: "User credentials changed during account deletion",
      },
    });
    expect(lock).toHaveBeenCalledWith("update");
    expect(tx.delete).not.toHaveBeenCalled();
    expect(dbMock.delete).not.toHaveBeenCalled();
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it.each([
    "40001",
    "40P01",
  ])("returns retry when the transaction fails with %s", async (code) => {
    dbMock.transaction.mockRejectedValueOnce(__createPostgreSQLError(code));
    expect(await deleteAccount("user-id", 4)).toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("preserves an explicit transaction error", async () => {
    const error = CustomError.create({
      code: CustomError.codes.CONFLICT,
      message: "Conflict",
    });
    dbMock.transaction.mockRejectedValueOnce(error);
    expect(await deleteAccount("user-id", 4)).toEqual({
      error,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal for another PostgreSQL error", async () => {
    dbMock.transaction.mockRejectedValueOnce(__createPostgreSQLError("23503"));
    expect(await deleteAccount("user-id", 4)).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock).toHaveBeenCalledWith("23503", {
      type: LOG_TYPES.DATABASE,
    });
  });

  it("preserves the original unexpected failure in the log", async () => {
    const error = new Error("Transaction failed");
    dbMock.transaction.mockRejectedValueOnce(error);
    expect((await deleteAccount("user-id", 4)).error?.code).toBe(
      CustomError.codes.FATAL,
    );
    expect(loggerMock).toHaveBeenCalledWith(error);
  });
});
