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

  it("returns retry on 40001", async () => {
    mockFailure(__createPostgreSQLError("40001"));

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

  it("logs and returns fatal on another PostgreSQL error", async () => {
    mockFailure(__createPostgreSQLError("25006"));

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
    expect(loggerMock).toHaveBeenCalledWith("25006", {
      type: LOG_TYPES.DATABASE,
    });
  });
});
