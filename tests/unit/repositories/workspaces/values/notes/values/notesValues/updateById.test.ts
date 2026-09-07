import { beforeEach, describe, expect, it, vi } from "vitest";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import updateNoteValueById from "~~/server/repositories/workspaces/values/notes/values/notesValues/__updateById.js";

describe("notesValues repository updateById", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default "successful" update: `where()` resolves to nothing.
    // Tests override this to simulate specific failures
    dbMock.update.mockImplementation(() => ({
      set: () => ({
        where: () => Promise.resolve(undefined),
      }),
    }));
  });

  it("returns CustomError as is when thrown inside update chain", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    dbMock.update.mockImplementation(() => ({
      set: () => ({
        where: () => Promise.reject(customError),
      }),
    }));

    const result = await updateNoteValueById("note-value-id", {
      complete: true,
    });

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns retry error on SQLITE_BUSY", async () => {
    dbMock.update.mockImplementation(() => ({
      set: () => ({
        where: () => Promise.reject(__createSQLiteError("SQLITE_BUSY")),
      }),
    }));

    const result = await updateNoteValueById("note-value-id", {
      complete: true,
    });

    expect(result).toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other sqlite error codes", async () => {
    dbMock.update.mockImplementation(() => ({
      set: () => ({
        where: () => Promise.reject(__createSQLiteError("SQLITE_CONSTRAINT")),
      }),
    }));

    const result = await updateNoteValueById("note-value-id", {
      complete: true,
    });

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
    dbMock.update.mockImplementation(() => ({
      set: () => ({
        where: () => Promise.reject(plainError),
      }),
    }));

    const result = await updateNoteValueById("note-value-id", {
      complete: true,
    });

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});
