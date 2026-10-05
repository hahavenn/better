import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNotesSettings } from "~~/server/types/workspaces/settings/notes.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import __getByWorkspaceIds from "~~/server/repositories/workspaces/settings/notes/__getByWorkspaceIds.js";

describe("NotesSettings repository getByWorkspaceIds", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default "successful" select: `where()` resolves to a list of settings.
    // Tests override this to simulate failures
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        where: () =>
          Promise.resolve([
            __createBaseSettings(),
          ]),
      }),
    }));
  });

  it("returns empty list without querying db when no ids provided", async () => {
    const result = await __getByWorkspaceIds([]);

    expect(result).toEqual({
      data: [],
    });
    expect(dbMock.select).not.toHaveBeenCalled();
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns settings on success", async () => {
    const result = await __getByWorkspaceIds([
      "workspace-id",
    ]);

    expect(result).toEqual({
      data: [
        __createBaseSettings(),
      ],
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

    const result = await __getByWorkspaceIds([
      "workspace-id",
    ]);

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

    const result = await __getByWorkspaceIds([
      "workspace-id",
    ]);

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
        where: () => Promise.reject(__createSQLiteError("SQLITE_CONSTRAINT")),
      }),
    }));

    const result = await __getByWorkspaceIds([
      "workspace-id",
    ]);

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
        where: () => Promise.reject(plainError),
      }),
    }));

    const result = await __getByWorkspaceIds([
      "workspace-id",
    ]);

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
function __createBaseSettings(): DbNotesSettings {
  return {
    progressBar: false,
    defaultExpanded: true,
    deleteWithoutConfirm: false,
    workspaceId: "workspace-id",
  } as DbNotesSettings;
}
