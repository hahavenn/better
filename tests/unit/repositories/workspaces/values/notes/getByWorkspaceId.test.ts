import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import getNotesByWorkspaceId from "~~/server/repositories/workspaces/values/notes/__getByWorkspaceId.js";

// Helper defined after tests usage above via hoisting-free order:
// `beforeEach` closure captures it at call time, so function declaration
// hoisting makes it available
function __createBaseNote(overrides: Partial<DbNote> = {}): DbNote {
  return {
    afterId: null,
    canBeComplete: true,
    createdAt: "2026-09-01T00:00:00.000Z",
    id: "note-id",
    name: "Note",
    updatedAt: "2026-09-01T00:00:00.000Z",
    workspaceId: "workspace-id",
    ...overrides,
  } as DbNote;
}

describe("notes repository getByWorkspaceId", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default "successful" select: `where()` resolves to a single row.
    // Tests override this to simulate specific failures
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        leftJoin: () => ({
          where: () => ({
            // Values are ordered by createdAt (ascending)
            orderBy: () =>
              Promise.resolve([
                {
                  notes: __createBaseNote(),
                  notesValues: null,
                },
              ]),
          }),
        }),
      }),
    }));
  });

  it("returns CustomError as is when thrown inside select chain", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        leftJoin: () => ({
          where: () => ({
            orderBy: () => Promise.reject(customError),
          }),
        }),
      }),
    }));

    const result = await getNotesByWorkspaceId("workspace-id");

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns retry error on SQLITE_BUSY", async () => {
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        leftJoin: () => ({
          where: () => ({
            orderBy: () => Promise.reject(__createSQLiteError("SQLITE_BUSY")),
          }),
        }),
      }),
    }));

    const result = await getNotesByWorkspaceId("workspace-id");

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
        leftJoin: () => ({
          where: () => ({
            orderBy: () =>
              Promise.reject(__createSQLiteError("SQLITE_CONSTRAINT")),
          }),
        }),
      }),
    }));

    const result = await getNotesByWorkspaceId("workspace-id");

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
        leftJoin: () => ({
          where: () => ({
            orderBy: () => Promise.reject(plainError),
          }),
        }),
      }),
    }));

    const result = await getNotesByWorkspaceId("workspace-id");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});
