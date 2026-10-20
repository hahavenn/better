import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNotesSettings } from "~~/server/types/workspaces/settings/notes.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import __getByWorkspaceId from "~~/server/repositories/workspaces/settings/notes/__getByWorkspaceId.js";

describe("NotesSettings repository getByWorkspaceId", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default "successful" select: `where()` resolves to a single row (the
    // repository maps it via `.then((r) => r[0])`). Tests override this to
    // simulate failures
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        where: () =>
          Promise.resolve([
            __createBaseSettings(),
          ]),
      }),
    }));
  });

  it("returns settings on success", async () => {
    const result = await __getByWorkspaceId("workspace-id");

    expect(result).toEqual({
      data: __createBaseSettings(),
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns notFound error when settings do not exist", async () => {
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        where: () => Promise.resolve([]),
      }),
    }));

    const result = await __getByWorkspaceId("workspace-id");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.NOT_FOUND,
        message: "Workspace notes settings not found",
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

    const result = await __getByWorkspaceId("workspace-id");

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns retry error on 40001", async () => {
    dbMock.select.mockImplementation(() => ({
      from: () => ({
        where: () => Promise.reject(__createPostgreSQLError("40001")),
      }),
    }));

    const result = await __getByWorkspaceId("workspace-id");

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
        where: () => Promise.reject(__createPostgreSQLError("23503")),
      }),
    }));

    const result = await __getByWorkspaceId("workspace-id");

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
        where: () => Promise.reject(plainError),
      }),
    }));

    const result = await __getByWorkspaceId("workspace-id");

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
    defaultExpanded: true,
    deleteNoteValuesWithoutConfirm: false,
    deleteNotesWithoutConfirm: false,
    progressBar: false,
    workspaceId: "workspace-id",
  } as DbNotesSettings;
}
