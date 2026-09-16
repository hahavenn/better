import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";
import type { DbNoteWithValues } from "~~/server/types/workspaces/values/notes/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import { loggerMock } from "~~/tests/helpers/repositories/__mockImports.js";

import runCreateMultipleWithNotesValuesTransaction from "~~/server/repositories/workspaces/values/notes/__runCreateMultipleWithNotesValuesTransaction.js";
import NotesValuesRepository from "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js";

// Mock notesValues repository so no real notesValues queries run inside the transaction
vi.mock(
  "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js",
  () => ({
    default: {
      runCreateMultipleTransaction: vi.fn(async () => ({
        data: {
          success: true,
        },
      })),
    },
  }),
);

// Build a minimal valid `DbNoteWithValues` for tests,
// with optional overrides per test case
const __createBaseToCreate = (
  overrides: Partial<DbNoteWithValues> = {},
): DbNoteWithValues[] => [
  {
    afterId: null,
    canBeComplete: true,
    createdAt: "2026-09-01T00:00:00.000Z",
    id: "note-id",
    name: "Note",
    updatedAt: "2026-09-01T00:00:00.000Z",
    values: [],
    workspaceId: "workspace-id",
    ...overrides,
  } as DbNoteWithValues,
];

// Minimal valid `DbNoteValue` for tests
const __createBaseNoteValue = () =>
  ({
    complete: false,
    createdAt: "2026-09-01T00:00:00.000Z",
    id: "note-value-id",
    noteId: "note-id",
    type: "text",
    updatedAt: "2026-09-01T00:00:00.000Z",
    value: "value",
  }) as DbNoteWithValues["values"][number];

describe("notes repository runCreateMultipleWithNotesValuesTransaction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns CustomError as is when notesValues transaction fails", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    vi.mocked(
      NotesValuesRepository.runCreateMultipleTransaction,
    ).mockResolvedValueOnce({
      error: customError,
    });
    const tx = {
      insert: vi.fn(() => ({
        values: vi.fn(async () => undefined),
      })),
    } as unknown as Transaction;

    const result = await runCreateMultipleWithNotesValuesTransaction(tx, [
      {
        afterId: null,
        canBeComplete: true,
        createdAt: "2026-09-01T00:00:00.000Z",
        id: "note-id",
        name: "Note",
        updatedAt: "2026-09-01T00:00:00.000Z",
        values: [
          __createBaseNoteValue(),
        ],
        workspaceId: "workspace-id",
      },
    ]);

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("rethrows SQLITE_BUSY so the outer transaction handles it", async () => {
    const sqliteError = __createSQLiteError("SQLITE_BUSY");
    const tx = {
      insert: () => ({
        values: () => Promise.reject(sqliteError),
      }),
    } as unknown as Transaction;

    await expect(
      runCreateMultipleWithNotesValuesTransaction(tx, __createBaseToCreate()),
    ).rejects.toBe(sqliteError);
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other sqlite error codes", async () => {
    const tx = {
      insert: () => ({
        values: () => Promise.reject(__createSQLiteError("SQLITE_CONSTRAINT")),
      }),
    } as unknown as Transaction;

    const result = await runCreateMultipleWithNotesValuesTransaction(
      tx,
      __createBaseToCreate(),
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
      insert: () => ({
        values: () => Promise.reject(plainError),
      }),
    } as unknown as Transaction;

    const result = await runCreateMultipleWithNotesValuesTransaction(
      tx,
      __createBaseToCreate(),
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
