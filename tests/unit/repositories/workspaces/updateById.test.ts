import { beforeEach, describe, expect, it, vi } from "vitest";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import updateWorkspaceById from "~~/server/repositories/workspaces/__updateById.js";

describe("workspaces repository updateById", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default "successful" transaction: runs the callback with a stubbed `tx`
    // (update builder resolving to nothing). Tests override this with
    // `mockRejectedValueOnce` to simulate specific failures
    const tx = {
      update: vi.fn(() => ({
        set: () => ({
          where: () => Promise.resolve(),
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

    const result = await updateWorkspaceById(
      "workspace-id",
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
    const result = await updateWorkspaceById(
      "workspace-id",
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

  it("returns retry error on SQLITE_BUSY", async () => {
    dbMock.transaction.mockRejectedValueOnce(
      __createSQLiteError("SQLITE_BUSY"),
    );

    const result = await updateWorkspaceById("workspace-id", {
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

  it("logs and returns fatal error on other sqlite error codes", async () => {
    dbMock.transaction.mockRejectedValueOnce(
      __createSQLiteError("SQLITE_CONSTRAINT"),
    );

    const result = await updateWorkspaceById("workspace-id", {
      name: "Updated",
    });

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

  it("logs and returns fatal error on non-sqlite error", async () => {
    const plainError = new Error("unexpected failure");
    dbMock.transaction.mockRejectedValueOnce(plainError);

    const result = await updateWorkspaceById("workspace-id", {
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
