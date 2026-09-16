import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import { loggerMock } from "~~/tests/helpers/repositories/__mockImports.js";

import runResetCompleteByNoteIdTransaction from "~~/server/repositories/workspaces/values/notes/values/notesValues/__runResetCompleteByNoteIdTransaction.js";

const UPDATED_AT = "2026-09-01T00:00:00.000Z";

describe("notesValues repository runResetCompleteByNoteIdTransaction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns CustomError as is when thrown inside update chain", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    const tx = {
      update: () => ({
        set: () => ({
          where: () => Promise.reject(customError),
        }),
      }),
    } as unknown as Transaction;

    const result = await runResetCompleteByNoteIdTransaction(
      tx,
      "note-id",
      UPDATED_AT,
    );

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("rethrows SQLITE_BUSY so the outer transaction handles it", async () => {
    const sqliteError = __createSQLiteError("SQLITE_BUSY");
    const tx = {
      update: () => ({
        set: () => ({
          where: () => Promise.reject(sqliteError),
        }),
      }),
    } as unknown as Transaction;

    await expect(
      runResetCompleteByNoteIdTransaction(tx, "note-id", UPDATED_AT),
    ).rejects.toBe(sqliteError);
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other sqlite error codes", async () => {
    const tx = {
      update: () => ({
        set: () => ({
          where: () => Promise.reject(__createSQLiteError("SQLITE_CONSTRAINT")),
        }),
      }),
    } as unknown as Transaction;

    const result = await runResetCompleteByNoteIdTransaction(
      tx,
      "note-id",
      UPDATED_AT,
    );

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
      update: () => ({
        set: () => ({
          where: () => Promise.reject(plainError),
        }),
      }),
    } as unknown as Transaction;

    const result = await runResetCompleteByNoteIdTransaction(
      tx,
      "note-id",
      UPDATED_AT,
    );

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});
