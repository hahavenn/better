import { beforeEach, describe, expect, it, vi } from "vitest";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import deleteNoteValueById from "~~/server/repositories/workspaces/values/notes/values/notesValues/__deleteById.js";

// Mock of the `tx.delete` builder inside the transaction: tests override
// its implementation to simulate specific failures
const deleteMock = vi.fn();

describe("notesValues repository deleteById", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default "successful" delete: `where()` resolves to nothing.
    // Tests override this to simulate specific failures
    deleteMock.mockImplementation(() => ({
      where: () => Promise.resolve(undefined),
    }));

    const tx = {
      delete: deleteMock,
    };

    dbMock.transaction.mockImplementation(
      (callback: (tx: unknown) => Promise<unknown>) => callback(tx),
    );
  });

  it("returns CustomError as is when thrown inside delete chain", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    deleteMock.mockImplementation(() => ({
      where: () => Promise.reject(customError),
    }));

    const result = await deleteNoteValueById("note-value-id");

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns retry error on SQLITE_BUSY", async () => {
    deleteMock.mockImplementation(() => ({
      where: () => Promise.reject(__createSQLiteError("SQLITE_BUSY")),
    }));

    const result = await deleteNoteValueById("note-value-id");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other sqlite error codes", async () => {
    deleteMock.mockImplementation(() => ({
      where: () => Promise.reject(__createSQLiteError("SQLITE_CONSTRAINT")),
    }));

    const result = await deleteNoteValueById("note-value-id");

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
    deleteMock.mockImplementation(() => ({
      where: () => Promise.reject(plainError),
    }));

    const result = await deleteNoteValueById("note-value-id");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});
