/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbUser } from "~~/server/types/user.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import createUser from "~~/server/repositories/users/__create.js";

// Build a minimal valid `DbUser` for tests,
// with optional overrides per test case
const __createBaseUser = (overrides: Partial<DbUser> = {}): DbUser =>
  ({
    createdAt: "2026-09-01T00:00:00.000Z",
    id: "user-id",
    password: "hashed-password",
    updatedAt: "2026-09-01T00:00:00.000Z",
    username: "username",
    ...overrides,
  }) as DbUser;

const __createSettings = async () => ({
  data: {
    success: true as const,
  },
});

describe("users repository create", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dbMock.transaction.mockImplementation(
      async (
        callback: (tx: { insert: typeof dbMock.insert }) => Promise<unknown>,
      ) =>
        await callback({
          insert: dbMock.insert,
        }),
    );

    // Default "successful" insert: `returning()` resolves to a single row (the
    // repository maps it via `.then((r) => r[0])`). Tests override this to
    // simulate specific failures
    dbMock.insert.mockImplementation(() => ({
      values: () => ({
        returning: () =>
          Promise.resolve([
            __createBaseUser(),
          ]),
      }),
    }));
  });

  it("returns fatal error when insert returns no row", async () => {
    dbMock.insert.mockImplementation(() => ({
      values: () => ({
        returning: () => Promise.resolve([]),
      }),
    }));

    const result = await createUser(__createBaseUser(), __createSettings);

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Unknown error when creating user",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns CustomError as is when thrown inside insert chain", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    dbMock.insert.mockImplementation(() => ({
      values: () => ({
        returning: () => Promise.reject(customError),
      }),
    }));

    const result = await createUser(__createBaseUser(), __createSettings);

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns retry error on 40001", async () => {
    dbMock.insert.mockImplementation(() => ({
      values: () => ({
        returning: () => Promise.reject(__createPostgreSQLError("40001")),
      }),
    }));

    const result = await createUser(__createBaseUser(), __createSettings);

    expect(result).toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns duplicate error on 23505", async () => {
    dbMock.insert.mockImplementation(() => ({
      values: () => ({
        returning: () => Promise.reject(__createPostgreSQLError("23505")),
      }),
    }));

    const result = await createUser(
      __createBaseUser({
        username: "taken",
      }),
      __createSettings,
    );

    expect(result).toEqual({
      error: {
        code: CustomError.codes.DUPLICATE,
        message: 'User with username "taken" already exist',
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other PostgreSQL error codes", async () => {
    dbMock.insert.mockImplementation(() => ({
      values: () => ({
        returning: () => Promise.reject(__createPostgreSQLError("25006")),
      }),
    }));

    const result = await createUser(__createBaseUser(), __createSettings);

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock).toHaveBeenCalledWith("25006", {
      type: LOG_TYPES.DATABASE,
    });
  });

  it("logs and returns fatal error on non-database error", async () => {
    const plainError = new Error("unexpected failure");
    dbMock.insert.mockImplementation(() => ({
      values: () => ({
        returning: () => Promise.reject(plainError),
      }),
    }));

    const result = await createUser(__createBaseUser(), __createSettings);

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});
