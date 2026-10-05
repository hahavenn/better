import { beforeEach, describe, expect, it, vi } from "vitest";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import deleteNoteById from "~~/server/repositories/workspaces/values/notes/__deleteById.js";
import NotesValuesRepository from "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js";

// Mock notesValues repository so no real notesValues queries run inside the transaction
vi.mock(
  "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js",
  () => ({
    default: {
      runDeleteByNoteIdTransaction: vi.fn(async () => ({
        data: {
          success: true,
        },
      })),
    },
  }),
);

describe("notes repository deleteById", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default "successful" transaction: selects the note (its `afterId` and
    // `id`), deletes relative notesValues, re-links the next note and deletes
    // the note. Tests override parts of this to simulate failures
    const tx = {
      delete: vi.fn(() => ({
        where: () => Promise.resolve(undefined),
      })),
      select: vi.fn(() => ({
        from: () => ({
          where: () =>
            Promise.resolve([
              {
                afterId: null,
                id: "note-id",
              },
            ]),
        }),
      })),
      update: vi.fn(() => ({
        set: () => ({
          where: () => Promise.resolve(undefined),
        }),
      })),
    };

    dbMock.transaction.mockImplementation(
      (callback: (tx: unknown) => Promise<unknown>) => callback(tx),
    );
  });

  it("returns CustomError as is when notesValues cleanup fails", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    vi.mocked(
      NotesValuesRepository.runDeleteByNoteIdTransaction,
    ).mockResolvedValueOnce({
      error: customError,
    });

    const result = await deleteNoteById("note-id");

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns retry error on SQLITE_BUSY", async () => {
    dbMock.transaction.mockRejectedValueOnce(
      __createSQLiteError("SQLITE_BUSY"),
    );

    const result = await deleteNoteById("note-id");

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

    const result = await deleteNoteById("note-id");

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

    const result = await deleteNoteById("note-id");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});
