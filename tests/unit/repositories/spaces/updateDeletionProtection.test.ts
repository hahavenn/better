/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import updateDeletionProtection from "~~/server/repositories/spaces/__updateDeletionProtection.js";

describe("spaces repository updateDeletionProtection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes a credentials conflict through", async () => {
    const error = CustomError.create({
      code: CustomError.codes.CONFLICT,
      message: "User credentials changed during protection update",
    });
    dbMock.transaction.mockRejectedValueOnce(error);

    const result = await updateDeletionProtection(
      "space-id",
      "user-id",
      false,
      "2026-11-03T12:00:00.000Z",
      vi.fn(),
    );

    expect(result).toEqual({
      error,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns retry error on 40P01", async () => {
    dbMock.transaction.mockRejectedValueOnce(__createPostgreSQLError("40P01"));

    const result = await updateDeletionProtection(
      "space-id",
      "user-id",
      true,
      "2026-11-03T12:00:00.000Z",
    );

    expect(result).toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other PostgreSQL error codes", async () => {
    dbMock.transaction.mockRejectedValueOnce(__createPostgreSQLError("23503"));

    const result = await updateDeletionProtection(
      "space-id",
      "user-id",
      true,
      "2026-11-03T12:00:00.000Z",
    );

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock).toHaveBeenCalledWith("23503", {
      type: LOG_TYPES.DATABASE,
    });
  });

  it("logs and returns fatal error on non-database error", async () => {
    const error = new Error("unexpected failure");
    dbMock.transaction.mockRejectedValueOnce(error);

    const result = await updateDeletionProtection(
      "space-id",
      "user-id",
      true,
      "2026-11-03T12:00:00.000Z",
    );

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock).toHaveBeenCalledWith(error);
  });
});
