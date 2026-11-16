/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNotesSettings } from "~~/server/types/spaces/settings/notes.js";
import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import { loggerMock } from "~~/tests/helpers/repositories/__mockImports.js";

import __runCreateTransaction from "~~/server/repositories/spaces/settings/notes/__runCreateTransaction.js";

const __createBaseToCreate = (
  overrides: Partial<DbNotesSettings> = {},
): DbNotesSettings =>
  ({
    defaultExpanded: true,
    deleteNoteItemsWithoutConfirm: false,
    deleteNotesWithoutConfirm: false,
    progressBar: false,
    spaceId: "space-id",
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

  it("rethrows 40001 for the outer transaction to handle", async () => {
    const tx = {
      insert: vi.fn(() => ({
        values: vi.fn(() => Promise.reject(__createPostgreSQLError("40001"))),
      })),
    } as unknown as Transaction;

    await expect(
      __runCreateTransaction(tx, __createBaseToCreate()),
    ).rejects.toMatchObject({
      cause: {
        code: "40001",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other PostgreSQL error codes", async () => {
    const tx = {
      insert: vi.fn(() => ({
        values: vi.fn(() => Promise.reject(__createPostgreSQLError("23503"))),
      })),
    } as unknown as Transaction;

    const result = await __runCreateTransaction(tx, __createBaseToCreate());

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
