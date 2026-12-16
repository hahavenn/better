/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNoteWithItems } from "~~/server/types/spaces/values/notes/index.js";
import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import { loggerMock } from "~~/tests/helpers/repositories/__mockImports.js";

import runCreateMultipleWithNoteItemsTransaction from "~~/server/repositories/spaces/values/notes/__runCreateMultipleWithNoteItemsTransaction.js";
import NoteItemsRepository from "~~/server/repositories/spaces/values/notes/items/noteItems/index.js";

// Mock note items repository so no real note item queries run inside the transaction
vi.mock(
  "~~/server/repositories/spaces/values/notes/items/noteItems/index.js",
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

// Build a minimal valid `DbNoteWithItems` for tests,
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

// Minimal valid `DbNoteItem` for tests
const __createBaseNoteItem = () =>
  ({
    complete: false,
    createdAt: "2026-09-01T00:00:00.000Z",
    id: "note-item-id",
    noteId: "note-id",
    type: "text",
    updatedAt: "2026-09-01T00:00:00.000Z",
    value: "value",
  }) as DbNoteWithItems["items"][number];

describe("notes repository runCreateMultipleWithNoteItemsTransaction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns CustomError as is when note items transaction fails", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    vi.mocked(
      NoteItemsRepository.runCreateMultipleTransaction,
    ).mockResolvedValueOnce({
      error: customError,
    });
    const tx = {
      insert: vi.fn(() => ({
        values: vi.fn(async () => undefined),
      })),
    } as unknown as Transaction;

    const result = await runCreateMultipleWithNoteItemsTransaction(tx, [
      {
        afterId: null,
        canBeComplete: true,
        palette: null,
        createdAt: "2026-09-01T00:00:00.000Z",
        id: "note-id",
        name: "Note",
        updatedAt: "2026-09-01T00:00:00.000Z",
        items: [
          __createBaseNoteItem(),
        ],
        spaceId: "space-id",
      },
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
      runCreateMultipleWithNoteItemsTransaction(tx, __createBaseToCreate()),
    ).rejects.toBe(postgreSQLError);
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other PostgreSQL error codes", async () => {
    const tx = {
      insert: () => ({
        values: () => Promise.reject(__createPostgreSQLError("23503")),
      }),
    } as unknown as Transaction;

    const result = await runCreateMultipleWithNoteItemsTransaction(
      tx,
      __createBaseToCreate(),
    );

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

    const result = await runCreateMultipleWithNoteItemsTransaction(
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
