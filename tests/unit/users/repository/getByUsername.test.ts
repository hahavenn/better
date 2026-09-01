import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbUser } from "~~/server/types/user.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import getUserByUsername from "~~/server/repositories/users/__getByUsername.js";

// Helper defined after tests usage above via hoisting-free order:
// `beforeEach` closure captures it at call time, so function declaration
// hoisting makes it available
function __createBaseUser(): DbUser {
  return {
    createdAt: "2026-09-01T00:00:00.000Z",
    id: "user-id",
    password: "hashed-password",
    updatedAt: "2026-09-01T00:00:00.000Z",
    username: "username",
  } as DbUser;
}

describe("users repository getByUsername", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default "successful" select: `where()` resolves to a single row (the
    // repository maps it via `.then((r) => r[0])`). Tests override this to
    // simulate failures
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        where: () =>
          Promise.resolve([
            __createBaseUser(),
          ]),
      }),
    }));
  });

  it("returns notFound error when user does not exist", async () => {
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        where: () => Promise.resolve([]),
      }),
    }));

    const result = await getUserByUsername("missing");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.NOT_FOUND,
        message: "User with provided username 'missing' doesn't exist",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns CustomError as is when thrown inside select chain", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        where: () => Promise.reject(customError),
      }),
    }));

    const result = await getUserByUsername("username");

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns retry error on SQLITE_BUSY", async () => {
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        where: () => Promise.reject(__createSQLiteError("SQLITE_BUSY")),
      }),
    }));

    const result = await getUserByUsername("username");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other sqlite error codes", async () => {
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        where: () => Promise.reject(__createSQLiteError("SQLITE_READONLY")),
      }),
    }));

    const result = await getUserByUsername("username");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock).toHaveBeenCalledWith("SQLITE_READONLY", {
      type: LOG_TYPES.SQLITE,
    });
  });

  it("logs and returns fatal error on non-sqlite error", async () => {
    const plainError = new Error("unexpected failure");
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        where: () => Promise.reject(plainError),
      }),
    }));

    const result = await getUserByUsername("username");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});
