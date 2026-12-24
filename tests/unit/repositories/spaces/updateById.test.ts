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

import updateSpaceById from "~~/server/repositories/spaces/__updateById.js";

describe("spaces repository updateById", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default "successful" transaction: runs the callback with a stubbed `tx`
    // (update builder returning the archive state). Tests override this with
    // `mockRejectedValueOnce` to simulate specific failures
    const tx = {
      update: vi.fn(() => ({
        set: () => ({
          where: () => ({
            returning: async () => [
              {
                archivedAt: null,
              },
            ],
          }),
        }),
      })),
    };

    dbMock.transaction.mockImplementation(
      (callback: (tx: unknown) => Promise<unknown>) => callback(tx),
    );
  });

  it("returns success when transaction commits (without settings update)", async () => {
    // Settings callback follows the repository contract: resolves with a
    // successful RepositoryResult
    const runSettingsUpdate = vi.fn(() =>
      Promise.resolve({
        data: {
          success: true,
        } as const,
      }),
    );

    const result = await updateSpaceById(
      "space-id",
      {
        name: "Updated",
      },
      runSettingsUpdate,
    );

    expect(result).toEqual({
      data: {
        success: true,
      },
    });
    expect(runSettingsUpdate).toHaveBeenCalledTimes(1);
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns settings update error as is when thrown inside transaction", async () => {
    const settingsError = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    const result = await updateSpaceById(
      "space-id",
      {
        name: "Updated",
      },
      () =>
        Promise.resolve({
          error: settingsError,
        }),
    );

    expect(result).toEqual({
      error: settingsError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns retry error on 40001", async () => {
    dbMock.transaction.mockRejectedValueOnce(__createPostgreSQLError("40001"));

    const result = await updateSpaceById("space-id", {
      name: "Updated",
    });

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

    const result = await updateSpaceById("space-id", {
      name: "Updated",
    });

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
    const plainError = new Error("unexpected failure");
    dbMock.transaction.mockRejectedValueOnce(plainError);

    const result = await updateSpaceById("space-id", {
      name: "Updated",
    });

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});
