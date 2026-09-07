import { beforeEach, describe, expect, it, vi } from "vitest";

import type { RepositoryResult } from "~~/server/types/repository.js";

import LOG_TYPES from "~~/server/constants/logs.js";
import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import deleteWorkspaceById from "~~/server/repositories/workspaces/__deleteById.js";

// Mock notes repository so no real notes deletion queries run inside the transaction
vi.mock("~~/server/repositories/notes/index.js", () => ({
  default: {
    runDeleteByWorkspaceIdTransaction: vi.fn(async () => ({
      data: {
        success: true,
      },
    })),
  },
}));

describe("workspaces repository deleteById", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default "successful" transaction: runs the callback with a stubbed `tx`
    // (update/delete builders resolving to nothing). Tests override this with
    // `mockRejectedValueOnce` to simulate specific failures
    const tx = {
      delete: vi.fn(() => ({
        where: () => ({
          returning: () => Promise.resolve([]),
        }),
      })),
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

  it("returns CustomError as is when workspace lookup fails inside transaction", async () => {
    const notFoundError = CustomError.create({
      code: CustomError.codes.NOT_FOUND,
      message: "Workspace not found",
    });
    dbMock.transaction.mockRejectedValueOnce(notFoundError);

    const result = await deleteWorkspaceById("workspace-id");

    expect(result).toEqual({
      error: notFoundError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns CustomError as is when settings deletion callback fails inside transaction", async () => {
    // Workspace lookup inside the transaction must succeed to reach
    // the settings deletion callback
    dbMock.select.mockReturnValue({
      from: () => ({
        where: () =>
          Promise.resolve([
            {
              afterId: null,
              id: "workspace-id",
              type: WORKSPACE_TYPES.NOTES,
            },
          ]),
      }),
    });

    const settingsError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Settings failure",
    });
    const runSettingsDelete = vi.fn(
      (): RepositoryResult<{
        success: true;
      }> =>
        Promise.resolve({
          error: settingsError,
        }),
    );

    const result = await deleteWorkspaceById("workspace-id", runSettingsDelete);

    expect(result).toEqual({
      error: settingsError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns retry error on SQLITE_BUSY", async () => {
    dbMock.transaction.mockRejectedValueOnce(
      __createSQLiteError("SQLITE_BUSY"),
    );

    const result = await deleteWorkspaceById("workspace-id");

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

    const result = await deleteWorkspaceById("workspace-id");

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

    const result = await deleteWorkspaceById("workspace-id");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});
