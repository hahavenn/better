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

import getByUserId from "~~/server/repositories/userSettings/__getByUserId.js";

describe("userSettings repository getByUserId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns retry on 40001", async () => {
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        where: () => Promise.reject(__createPostgreSQLError("40001")),
      }),
    }));

    await expect(getByUserId("user-id")).resolves.toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
  });

  it("logs and returns fatal on another PostgreSQL error", async () => {
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        where: () => Promise.reject(__createPostgreSQLError("25006")),
      }),
    }));

    await expect(getByUserId("user-id")).resolves.toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock).toHaveBeenCalledWith("25006", {
      type: LOG_TYPES.DATABASE,
    });
  });
});
