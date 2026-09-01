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

    // Default "successful" update: chain resolves to nothing.
    // Tests override this with `mockRejectedValueOnce` to simulate failures
    dbMock.update.mockImplementation(() => ({
      set: () => ({
        where: () => Promise.resolve(),
      }),
    }));
  });

  it("returns retry error on SQLITE_BUSY", async () => {
    dbMock.update.mockImplementation(() => ({
      set: () => ({
        where: () => Promise.reject(__createSQLiteError("SQLITE_BUSY")),
      }),
    }));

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
    dbMock.update.mockImplementation(() => ({
      set: () => ({
        where: () => Promise.reject(__createSQLiteError("SQLITE_CONSTRAINT")),
      }),
    }));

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
    dbMock.update.mockImplementation(() => ({
      set: () => ({
        where: () => Promise.reject(plainError),
      }),
    }));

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
