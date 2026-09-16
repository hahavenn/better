import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import createNotesValues from "~~/server/repositories/workspaces/values/notes/values/notesValues/__create.js";
import __runCreateMultipleTransaction from "~~/server/repositories/workspaces/values/notes/values/notesValues/__runCreateMultipleTransaction.js";

// Mock create-multiple transaction so no real notesValues queries run inside the transaction
vi.mock(
  "~~/server/repositories/workspaces/values/notes/values/notesValues/__runCreateMultipleTransaction.js",
  () => ({
    default: vi.fn(async () => ({
      data: {
        success: true,
      },
    })),
  }),
);

// Build a minimal valid `DbNoteValue` for tests,
// with optional overrides per test case
const __createBaseNoteValue = (
  overrides: Partial<DbNoteValue> = {},
): DbNoteValue =>
  ({
    canBeComplete: true,
    complete: false,
    createdAt: "2026-09-01T00:00:00.000Z",
    id: "note-value-id",
    noteId: "note-id",
    type: "text",
    updatedAt: "2026-09-01T00:00:00.000Z",
    value: "value",
    ...overrides,
  }) as DbNoteValue;

describe("notesValues repository create", () => {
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

    const result = await createNotesValues([
      __createBaseNoteValue(),
    ]);

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns retry error on SQLITE_BUSY", async () => {
    dbMock.transaction.mockRejectedValueOnce(
      __createSQLiteError("SQLITE_BUSY"),
    );

    const result = await createNotesValues([
      __createBaseNoteValue(),
    ]);

    expect(result).toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other sqlite error codes", async () => {
    dbMock.transaction.mockRejectedValueOnce(
      __createSQLiteError("SQLITE_CONSTRAINT"),
    );

    const result = await createNotesValues([
      __createBaseNoteValue(),
    ]);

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
    dbMock.transaction.mockRejectedValueOnce(plainError);

    const result = await createNotesValues([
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
