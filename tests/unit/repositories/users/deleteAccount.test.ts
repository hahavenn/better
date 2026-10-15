import { beforeEach, describe, expect, it, vi } from "vitest";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import deleteAccount from "~~/server/repositories/users/__deleteAccount.js";

describe("users repository deleteAccount", () => {
  const returningMock = vi.fn();
  const whereMock = vi.fn(() => ({
    returning: returningMock,
  }));
  beforeEach(() => {
    vi.clearAllMocks();
    returningMock.mockReturnValue(
      Promise.resolve([
        {
          id: "user-id",
        },
      ]),
    );
    dbMock.delete.mockReturnValue({
      where: whereMock,
    });
  });

  it("returns a conflict when the verified session version changed", async () => {
    returningMock.mockReturnValue(Promise.resolve([]));

    const result = await deleteAccount("user-id", 4);

    expect(result).toEqual({
      error: {
        code: CustomError.codes.CONFLICT,
        message: "User credentials changed during account deletion",
      },
    });
  });

  it("returns retry on 40001", async () => {
    returningMock.mockRejectedValueOnce(__createPostgreSQLError("40001"));

    const result = await deleteAccount("user-id", 4);

    expect(result).toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
  });

  it("logs and returns fatal for another PostgreSQL error", async () => {
    returningMock.mockRejectedValueOnce(__createPostgreSQLError("23503"));

    const result = await deleteAccount("user-id", 4);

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
});
