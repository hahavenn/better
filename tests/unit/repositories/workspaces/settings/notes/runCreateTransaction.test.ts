import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";
import type { DbNotesSettings } from "~~/server/types/workspaces/settings/notes.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import { loggerMock } from "~~/tests/helpers/repositories/__mockImports.js";

import __runCreateTransaction from "~~/server/repositories/workspaces/settings/notes/__runCreateTransaction.js";

const __createBaseToCreate = (
  overrides: Partial<DbNotesSettings> = {},
): DbNotesSettings =>
  ({
    progressBar: false,
    defaultExpanded: true,
    deleteWithoutConfirm: false,
    workspaceId: "workspace-id",
    ...overrides,
  }) as DbNotesSettings;

describe("NotesSettings repository createTransaction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns success when insert commits", async () => {
    const tx = {
      insert: vi.fn(() => ({
        values: vi.fn(async () => undefined),
      })),
    } as unknown as Transaction;

    const result = await __runCreateTransaction(tx, __createBaseToCreate());

    expect(result).toEqual({
      data: {
        success: true,
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns CustomError as is when thrown inside transaction", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    const tx = {
      insert: vi.fn(() => ({
        values: vi.fn(() => Promise.reject(customError)),
      })),
    } as unknown as Transaction;

    const result = await __runCreateTransaction(tx, __createBaseToCreate());

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("rethrows SQLITE_BUSY for the outer transaction to handle", async () => {
    const tx = {
      insert: vi.fn(() => ({
        values: vi.fn(() => Promise.reject(__createSQLiteError("SQLITE_BUSY"))),
      })),
    } as unknown as Transaction;

    await expect(
      __runCreateTransaction(tx, __createBaseToCreate()),
    ).rejects.toMatchObject({
      cause: {
        code: "SQLITE_BUSY",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other sqlite error codes", async () => {
    const tx = {
      insert: vi.fn(() => ({
        values: vi.fn(() =>
          Promise.reject(__createSQLiteError("SQLITE_CONSTRAINT")),
        ),
      })),
    } as unknown as Transaction;

    const result = await __runCreateTransaction(tx, __createBaseToCreate());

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
      insert: vi.fn(() => ({
        values: vi.fn(() => Promise.reject(plainError)),
      })),
    } as unknown as Transaction;

    const result = await __runCreateTransaction(tx, __createBaseToCreate());

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});
