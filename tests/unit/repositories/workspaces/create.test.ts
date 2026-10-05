import { beforeEach, describe, expect, it, vi } from "vitest";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbWorkspace } from "~~/server/types/workspaces/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";
import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import createWorkspace from "~~/server/repositories/workspaces/__create.js";

// Build a minimal valid `DbWorkspace` for tests,
// with optional overrides per test case
const __createBaseToCreate = (
  overrides: Partial<DbWorkspace> = {},
): DbWorkspace =>
  ({
    createdAt: "2026-09-01T00:00:00.000Z",
    description: null,
    id: "workspace-id",
    name: "Workspace",
    type: WORKSPACE_TYPES.NOTES,
    updatedAt: "2026-09-01T00:00:00.000Z",
    userId: "user-id",
    ...overrides,
  }) as DbWorkspace;

describe("workspaces repository create", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default "successful" transaction: runs the callback with a stubbed `tx`
    // (insert builder resolving to nothing). Tests override this with
    // `mockRejectedValueOnce` to simulate specific failures
    const tx = {
      insert: vi.fn(() => ({
        values: vi.fn(async () => undefined),
      })),
    };

    dbMock.transaction.mockImplementation(
      (callback: (tx: unknown) => Promise<unknown>) => callback(tx),
    );
  });

  it("returns success when transaction commits", async () => {
    const result = await createWorkspace(__createBaseToCreate());

    expect(result).toEqual({
      data: {
        success: true,
      },
    });
    expect(dbMock.transaction).toHaveBeenCalledTimes(1);
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("runs settings creation callback with the transaction when provided", async () => {
    const tx = {
      insert: vi.fn(() => ({
        values: vi.fn(async () => undefined),
      })),
    };
    dbMock.transaction.mockImplementation(
      (callback: (tx: unknown) => Promise<unknown>) => callback(tx),
    );

    const runSettingsCreate = vi.fn(
      (): RepositoryResult<{
        success: true;
      }> =>
        Promise.resolve({
          data: {
            success: true,
          },
        }),
    );

    const result = await createWorkspace(
      __createBaseToCreate(),
      runSettingsCreate,
    );

    expect(result).toEqual({
      data: {
        success: true,
      },
    });
    expect(runSettingsCreate).toHaveBeenCalledTimes(1);
    expect(runSettingsCreate).toHaveBeenCalledWith(tx);
  });

  it("returns CustomError as is when settings creation callback fails inside transaction", async () => {
    const settingsError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Settings failure",
    });
    const runSettingsCreate = vi.fn(
      (): RepositoryResult<{
        success: true;
      }> =>
        Promise.resolve({
          error: settingsError,
        }),
    );

    const result = await createWorkspace(
      __createBaseToCreate(),
      runSettingsCreate,
    );

    expect(result).toEqual({
      error: settingsError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("runs values creation callback with the transaction when provided", async () => {
    const tx = {
      insert: vi.fn(() => ({
        values: vi.fn(async () => undefined),
      })),
    };
    dbMock.transaction.mockImplementation(
      (callback: (tx: unknown) => Promise<unknown>) => callback(tx),
    );

    const runValuesCreate = vi.fn(
      (): RepositoryResult<{
        success: true;
      }> =>
        Promise.resolve({
          data: {
            success: true,
          },
        }),
    );

    const result = await createWorkspace(
      __createBaseToCreate(),
      undefined,
      undefined,
      runValuesCreate,
    );

    expect(result).toEqual({
      data: {
        success: true,
      },
    });
    expect(runValuesCreate).toHaveBeenCalledTimes(1);
    expect(runValuesCreate).toHaveBeenCalledWith(tx);
  });

  it("returns CustomError as is when values creation callback fails inside transaction", async () => {
    const valuesError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Values failure",
    });
    const runValuesCreate = vi.fn(
      (): RepositoryResult<{
        success: true;
      }> =>
        Promise.resolve({
          error: valuesError,
        }),
    );

    const result = await createWorkspace(
      __createBaseToCreate(),
      undefined,
      undefined,
      runValuesCreate,
    );

    expect(result).toEqual({
      error: valuesError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns CustomError as is when thrown inside transaction", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    dbMock.transaction.mockRejectedValueOnce(customError);

    const result = await createWorkspace(__createBaseToCreate());

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns retry error on SQLITE_BUSY", async () => {
    dbMock.transaction.mockRejectedValueOnce(
      __createSQLiteError("SQLITE_BUSY"),
    );

    const result = await createWorkspace(__createBaseToCreate());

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

    const result = await createWorkspace(__createBaseToCreate());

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

    const result = await createWorkspace(__createBaseToCreate());

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});
