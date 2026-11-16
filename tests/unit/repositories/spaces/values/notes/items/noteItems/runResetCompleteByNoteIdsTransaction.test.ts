/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import { loggerMock } from "~~/tests/helpers/repositories/__mockImports.js";

import runResetCompleteByNoteIdsTransaction from "~~/server/repositories/spaces/values/notes/items/noteItems/__runResetCompleteByNoteIdsTransaction.js";

const UPDATED_AT = "2026-09-01T00:00:00.000Z";

describe("noteItems repository runResetCompleteByNoteIdsTransaction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns success without updating for an empty id list", async () => {
    const update = vi.fn();
    const result = await runResetCompleteByNoteIdsTransaction(
      {
        update,
      } as unknown as Transaction,
      [],
      UPDATED_AT,
    );

    expect(result).toEqual({
      data: {
        success: true,
      },
    });
    expect(update).not.toHaveBeenCalled();
  });

  it("returns CustomError as is when thrown inside update chain", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    const tx = {
      update: () => ({
        set: () => ({
          where: () => Promise.reject(customError),
        }),
      }),
    } as unknown as Transaction;

    const result = await runResetCompleteByNoteIdsTransaction(
      tx,
      [
        "first-note-id",
        "second-note-id",
      ],
      UPDATED_AT,
    );

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("rethrows 40001 so the outer transaction handles it", async () => {
    const postgreSQLError = __createPostgreSQLError("40001");
    const tx = {
      update: () => ({
        set: () => ({
          where: () => Promise.reject(postgreSQLError),
        }),
      }),
    } as unknown as Transaction;

    await expect(
      runResetCompleteByNoteIdsTransaction(
        tx,
        [
          "note-id",
        ],
        UPDATED_AT,
      ),
    ).rejects.toBe(postgreSQLError);
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other PostgreSQL error codes", async () => {
    const tx = {
      update: () => ({
        set: () => ({
          where: () => Promise.reject(__createPostgreSQLError("23503")),
        }),
      }),
    } as unknown as Transaction;

    const result = await runResetCompleteByNoteIdsTransaction(
      tx,
      [
        "note-id",
      ],
      UPDATED_AT,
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
      update: () => ({
        set: () => ({
          where: () => Promise.reject(plainError),
        }),
      }),
    } as unknown as Transaction;

    const result = await runResetCompleteByNoteIdsTransaction(
      tx,
      [
        "note-id",
      ],
      UPDATED_AT,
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
