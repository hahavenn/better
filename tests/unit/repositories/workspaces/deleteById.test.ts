import { beforeEach, describe, expect, it, vi } from "vitest";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import deleteWorkspaceById from "~~/server/repositories/workspaces/__deleteById.js";

describe("workspaces repository deleteById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dbMock.delete.mockReturnValue({
      where: () => Promise.resolve(),
    });
  });

  it("returns retry error on SQLITE_BUSY", async () => {
    dbMock.delete.mockReturnValueOnce({
      where: () => Promise.reject(__createSQLiteError("SQLITE_BUSY")),
    });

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
    dbMock.delete.mockReturnValueOnce({
      where: () => Promise.reject(__createSQLiteError("SQLITE_CONSTRAINT")),
    });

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
    dbMock.delete.mockReturnValueOnce({
      where: () => Promise.reject(plainError),
    });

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
