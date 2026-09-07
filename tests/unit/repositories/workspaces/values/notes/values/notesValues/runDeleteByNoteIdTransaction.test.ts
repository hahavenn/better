import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import { loggerMock } from "~~/tests/helpers/repositories/__mockImports.js";

import runDeleteByNoteIdTransaction from "~~/server/repositories/workspaces/values/notes/values/notesValues/__runDeleteByNoteIdTransaction.js";

describe("notesValues repository runDeleteByNoteIdTransaction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns CustomError as is when thrown inside delete chain", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    const tx = {
      delete: () => ({
        where: () => Promise.reject(customError),
      }),
    } as unknown as Transaction;

    const result = await runDeleteByNoteIdTransaction(tx, "note-id");

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("rethrows SQLITE_BUSY so the outer transaction handles it", async () => {
    const sqliteError = __createSQLiteError("SQLITE_BUSY");
    const tx = {
      delete: () => ({
        where: () => Promise.reject(sqliteError),
      }),
    } as unknown as Transaction;

    await expect(runDeleteByNoteIdTransaction(tx, "note-id")).rejects.toBe(
      sqliteError,
    );
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other sqlite error codes", async () => {
    const tx = {
      delete: () => ({
        where: () => Promise.reject(__createSQLiteError("SQLITE_CONSTRAINT")),
      }),
    } as unknown as Transaction;

    const result = await runDeleteByNoteIdTransaction(tx, "note-id");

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
    const tx = {
      delete: () => ({
        where: () => Promise.reject(plainError),
      }),
    } as unknown as Transaction;

    const result = await runDeleteByNoteIdTransaction(tx, "note-id");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});
