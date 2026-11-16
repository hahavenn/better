/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import createNoteItems from "~~/server/repositories/spaces/values/notes/items/noteItems/__create.js";
import __runCreateMultipleTransaction from "~~/server/repositories/spaces/values/notes/items/noteItems/__runCreateMultipleTransaction.js";

// Mock create-multiple transaction so no real noteItems queries run inside the transaction
vi.mock(
  "~~/server/repositories/spaces/values/notes/items/noteItems/__runCreateMultipleTransaction.js",
  () => ({
    default: vi.fn(async () => ({
      data: {
        success: true,
      },
    })),
  }),
);

// Build a minimal valid `DbNoteItem` for tests,
// with optional overrides per test case
const __createBaseNoteItem = (
  overrides: Partial<DbNoteItem> = {},
): DbNoteItem =>
  ({
    complete: false,
    createdAt: "2026-09-01T00:00:00.000Z",
    id: "note-item-id",
    noteId: "note-id",
    type: "text",
    updatedAt: "2026-09-01T00:00:00.000Z",
    value: "value",
    ...overrides,
  }) as DbNoteItem;

describe("noteItems repository create", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default "successful" transaction: runs the callback with a stubbed `tx`
    // (insert builder resolving to nothing). Tests override this with
    // `mockRejectedValueOnce` to simulate specific failures
    const tx = {
      insert: vi.fn(() => ({
        values: vi.fn(async () => undefined),
      })),
    };

    dbMock.transaction.mockImplementation(
      (callback: (tx: unknown) => Promise<unknown>) => callback(tx),
    );
  });

  it("returns CustomError as is when thrown inside transaction", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    vi.mocked(__runCreateMultipleTransaction).mockResolvedValueOnce({
      error: customError,
    });

    const result = await createNoteItems([
      __createBaseNoteItem(),
    ]);

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns retry error on 40001", async () => {
    dbMock.transaction.mockRejectedValueOnce(__createPostgreSQLError("40001"));

    const result = await createNoteItems([
      __createBaseNoteItem(),
    ]);

    expect(result).toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other PostgreSQL error codes", async () => {
    dbMock.transaction.mockRejectedValueOnce(__createPostgreSQLError("23503"));

    const result = await createNoteItems([
      __createBaseNoteItem(),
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
    dbMock.transaction.mockRejectedValueOnce(plainError);

    const result = await createNoteItems([
      __createBaseNoteItem(),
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
