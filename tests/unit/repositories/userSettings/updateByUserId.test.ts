import { beforeEach, describe, expect, it, vi } from "vitest";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import updateByUserId from "~~/server/repositories/userSettings/__updateByUserId.js";

describe("userSettings repository updateByUserId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function mockFailure(error: unknown) {
    dbMock.update.mockImplementation(() => ({
      set: () => ({
        where: () => ({
          returning: () => Promise.reject(error),
        }),
      }),
    }));
  }

  it("returns retry on SQLITE_BUSY", async () => {
    mockFailure(__createSQLiteError("SQLITE_BUSY"));

    await expect(
      updateByUserId("user-id", {
        animationsDisabled: true,
      }),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
  });

  it("logs and returns fatal on another SQLite error", async () => {
    mockFailure(__createSQLiteError("SQLITE_READONLY"));

    await expect(
      updateByUserId("user-id", {
        animationsDisabled: true,
      }),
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
