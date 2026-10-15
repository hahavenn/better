import { beforeEach, describe, expect, it, vi } from "vitest";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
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

  it("returns retry error on 40001", async () => {
    dbMock.delete.mockReturnValueOnce({
      where: () => Promise.reject(__createPostgreSQLError("40001")),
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

  it("logs and returns fatal error on other PostgreSQL error codes", async () => {
    dbMock.delete.mockReturnValueOnce({
      where: () => Promise.reject(__createPostgreSQLError("23503")),
    });

    const result = await deleteWorkspaceById("workspace-id");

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
