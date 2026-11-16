/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbSpace } from "~~/server/types/spaces/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import getSpacesWithFilters from "~~/server/repositories/spaces/__getWithFilters.js";

describe("spaces repository getWithFilters", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default "successful" select: `orderBy()` resolves to a list of spaces.
    // Tests override this to simulate failures
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        innerJoin: () => ({
          where: () => ({
            orderBy: () =>
              Promise.resolve([
                __createBaseSpace(),
              ]),
          }),
        }),
      }),
    }));
  });

  it("returns retry error on 40001", async () => {
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        innerJoin: () => ({
          where: () => ({
            orderBy: () => Promise.reject(__createPostgreSQLError("40001")),
          }),
        }),
      }),
    }));

    const result = await getSpacesWithFilters("user-id");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other PostgreSQL error codes", async () => {
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        innerJoin: () => ({
          where: () => ({
            orderBy: () => Promise.reject(__createPostgreSQLError("23503")),
          }),
        }),
      }),
    }));

    const result = await getSpacesWithFilters("user-id");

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
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        innerJoin: () => ({
          where: () => ({
            orderBy: () => Promise.reject(plainError),
          }),
        }),
      }),
    }));

    const result = await getSpacesWithFilters("user-id");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});

// Helper defined after tests usage above via hoisting-free order:
// `beforeEach` closure captures it at call time, so function declaration
// hoisting makes it available
function __createBaseSpace(): DbSpace {
  return {
    createdAt: "2026-09-01T00:00:00.000Z",
    description: null,
    id: "space-id",
    name: "Space",
    type: "notes",
    updatedAt: "2026-09-01T00:00:00.000Z",
    userId: "user-id",
  } as DbSpace;
}
