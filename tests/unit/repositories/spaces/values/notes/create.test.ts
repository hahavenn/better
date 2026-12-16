/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNoteWithItems } from "~~/server/types/spaces/values/notes/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import createNotes from "~~/server/repositories/spaces/values/notes/__create.js";
import __runCreateMultipleWithNoteItemsTransaction from "~~/server/repositories/spaces/values/notes/__runCreateMultipleWithNoteItemsTransaction.js";

// Mock create-multiple transaction so no real notes queries run inside the transaction
vi.mock(
  "~~/server/repositories/spaces/values/notes/__runCreateMultipleWithNoteItemsTransaction.js",
  () => ({
    default: vi.fn(async () => ({
      data: {
        success: true,
      },
    })),
  }),
);

// Build a minimal valid `DbNoteWithItems` list for tests,
// with optional overrides per test case
const __createBaseToCreate = (
  overrides: Partial<DbNoteWithItems> = {},
): DbNoteWithItems[] => [
  {
    afterId: null,
    canBeComplete: true,
    palette: null,
    createdAt: "2026-09-01T00:00:00.000Z",
    id: "note-id",
    name: "Note",
    updatedAt: "2026-09-01T00:00:00.000Z",
    items: [],
    spaceId: "space-id",
    ...overrides,
  } as DbNoteWithItems,
];

describe("notes repository create", () => {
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
    vi.mocked(
      __runCreateMultipleWithNoteItemsTransaction,
    ).mockResolvedValueOnce({
      error: customError,
    });

    const result = await createNotes(__createBaseToCreate());

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns retry error on 40001", async () => {
    dbMock.transaction.mockRejectedValueOnce(__createPostgreSQLError("40001"));

    const result = await createNotes(__createBaseToCreate());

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

    const result = await createNotes(__createBaseToCreate());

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

    const result = await createNotes(__createBaseToCreate());

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});
