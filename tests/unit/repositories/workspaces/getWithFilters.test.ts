import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbWorkspace } from "~~/server/types/workspaces/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import getWorkspacesWithFilters from "~~/server/repositories/workspaces/__getWithFilters.js";

describe("workspaces repository getWithFilters", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default "successful" select: `where()` resolves to a list of workspaces.
    // Tests override this to simulate failures
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        innerJoin: () => ({
          where: () =>
            Promise.resolve([
              __createBaseWorkspace(),
            ]),
        }),
      }),
    }));
  });

  it("returns retry error on SQLITE_BUSY", async () => {
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        innerJoin: () => ({
          where: () => Promise.reject(__createSQLiteError("SQLITE_BUSY")),
        }),
      }),
    }));

    const result = await getWorkspacesWithFilters("user-id");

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
        innerJoin: () => ({
          where: () => Promise.reject(__createSQLiteError("SQLITE_CONSTRAINT")),
        }),
      }),
    }));

    const result = await getWorkspacesWithFilters("user-id");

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
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        innerJoin: () => ({
          where: () => Promise.reject(plainError),
        }),
      }),
    }));

    const result = await getWorkspacesWithFilters("user-id");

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
function __createBaseWorkspace(): DbWorkspace {
  return {
    createdAt: "2026-09-01T00:00:00.000Z",
    description: null,
    id: "workspace-id",
    name: "Workspace",
    type: "notes",
    updatedAt: "2026-09-01T00:00:00.000Z",
    userId: "user-id",
  } as DbWorkspace;
}
