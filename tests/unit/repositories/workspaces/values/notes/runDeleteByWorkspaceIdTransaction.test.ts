import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import { loggerMock } from "~~/tests/helpers/repositories/__mockImports.js";

import runDeleteByWorkspaceIdTransaction from "~~/server/repositories/workspaces/values/notes/__runDeleteByWorkspaceIdTransaction.js";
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

describe("notes repository runDeleteByWorkspaceIdTransaction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
    const tx = {
      delete: vi.fn(() => ({
        where: () => Promise.resolve(undefined),
      })),
      select: vi.fn(() => ({
        from: () => ({
          where: () =>
            Promise.resolve([
              {
                id: "note-1",
              },
            ]),
        }),
      })),
    } as unknown as Transaction;

    const result = await runDeleteByWorkspaceIdTransaction(tx, "workspace-id");

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("rethrows SQLITE_BUSY so the outer transaction handles it", async () => {
    const sqliteError = __createSQLiteError("SQLITE_BUSY");
    const tx = {
      select: () => ({
        from: () => ({
          where: () => Promise.reject(sqliteError),
        }),
      }),
    } as unknown as Transaction;

    await expect(
      runDeleteByWorkspaceIdTransaction(tx, "workspace-id"),
    ).rejects.toBe(sqliteError);
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other sqlite error codes", async () => {
    const tx = {
      select: () => ({
        from: () => ({
          where: () => Promise.reject(__createSQLiteError("SQLITE_CONSTRAINT")),
        }),
      }),
    } as unknown as Transaction;

    const result = await runDeleteByWorkspaceIdTransaction(tx, "workspace-id");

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
      select: () => ({
        from: () => ({
          where: () => Promise.reject(plainError),
        }),
      }),
    } as unknown as Transaction;

    const result = await runDeleteByWorkspaceIdTransaction(tx, "workspace-id");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});
