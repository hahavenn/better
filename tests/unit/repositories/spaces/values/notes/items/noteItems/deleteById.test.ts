/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import deleteNoteItemById from "~~/server/repositories/spaces/values/notes/items/noteItems/__deleteById.js";

// Mock of the `tx.delete` builder inside the transaction: tests override
// its implementation to simulate specific failures
const deleteMock = vi.fn();

describe("noteItems repository deleteById", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default "successful" delete: `where()` resolves to nothing.
    // Tests override this to simulate specific failures
    deleteMock.mockImplementation(() => ({
      where: () => Promise.resolve(undefined),
    }));

    const tx = {
      delete: deleteMock,
    };

    dbMock.transaction.mockImplementation(
      (callback: (tx: unknown) => Promise<unknown>) => callback(tx),
    );
  });

  it("returns CustomError as is when thrown inside delete chain", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    deleteMock.mockImplementation(() => ({
      where: () => Promise.reject(customError),
    }));

    const result = await deleteNoteItemById("note-item-id");

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns retry error on 40001", async () => {
    deleteMock.mockImplementation(() => ({
      where: () => Promise.reject(__createPostgreSQLError("40001")),
    }));

    const result = await deleteNoteItemById("note-item-id");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other PostgreSQL error codes", async () => {
    deleteMock.mockImplementation(() => ({
      where: () => Promise.reject(__createPostgreSQLError("23503")),
    }));

    const result = await deleteNoteItemById("note-item-id");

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
    deleteMock.mockImplementation(() => ({
      where: () => Promise.reject(plainError),
    }));

    const result = await deleteNoteItemById("note-item-id");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});
