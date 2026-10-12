import { beforeEach, describe, expect, it, vi } from "vitest";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import getByUserId from "~~/server/repositories/userSettings/__getByUserId.js";

describe("userSettings repository getByUserId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns retry on SQLITE_BUSY", async () => {
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        where: () => Promise.reject(__createSQLiteError("SQLITE_BUSY")),
      }),
    }));

    await expect(getByUserId("user-id")).resolves.toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
  });

  it("logs and returns fatal on another SQLite error", async () => {
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        where: () => Promise.reject(__createSQLiteError("SQLITE_READONLY")),
      }),
    }));

    await expect(getByUserId("user-id")).resolves.toEqual({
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
