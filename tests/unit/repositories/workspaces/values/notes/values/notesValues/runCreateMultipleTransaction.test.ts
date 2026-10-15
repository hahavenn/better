import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";
import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import { loggerMock } from "~~/tests/helpers/repositories/__mockImports.js";

import runCreateMultipleTransaction from "~~/server/repositories/workspaces/values/notes/values/notesValues/__runCreateMultipleTransaction.js";

// Build a minimal valid `DbNoteValue` for tests,
// with optional overrides per test case
const __createBaseNoteValue = (
  overrides: Partial<DbNoteValue> = {},
): DbNoteValue =>
  ({
    complete: false,
    createdAt: "2026-09-01T00:00:00.000Z",
    id: "note-value-id",
    noteId: "note-id",
    type: "text",
    updatedAt: "2026-09-01T00:00:00.000Z",
    value: "value",
    ...overrides,
  }) as DbNoteValue;

describe("notesValues repository runCreateMultipleTransaction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns CustomError as is when thrown inside insert chain", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    const tx = {
      insert: () => ({
        values: () => Promise.reject(customError),
      }),
    } as unknown as Transaction;

    const result = await runCreateMultipleTransaction(tx, [
      __createBaseNoteValue(),
    ]);

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("rethrows 40001 so the outer transaction handles it", async () => {
    const postgreSQLError = __createPostgreSQLError("40001");
    const tx = {
      insert: () => ({
        values: () => Promise.reject(postgreSQLError),
      }),
    } as unknown as Transaction;

    await expect(
      runCreateMultipleTransaction(tx, [
        __createBaseNoteValue(),
      ]),
    ).rejects.toBe(postgreSQLError);
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other PostgreSQL error codes", async () => {
    const tx = {
      insert: () => ({
        values: () => Promise.reject(__createPostgreSQLError("23503")),
      }),
    } as unknown as Transaction;

    const result = await runCreateMultipleTransaction(tx, [
      __createBaseNoteValue(),
    ]);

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
    const tx = {
      insert: () => ({
        values: () => Promise.reject(plainError),
      }),
    } as unknown as Transaction;

    const result = await runCreateMultipleTransaction(tx, [
      __createBaseNoteValue(),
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
