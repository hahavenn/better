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

import updateNoteItemById from "~~/server/repositories/spaces/values/notes/items/noteItems/__updateById.js";

// Mock of the `tx.update` builder inside the transaction: tests override
// its implementation to simulate specific failures
const updateMock = vi.fn();

describe("noteItems repository updateById", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default "successful" update: `where()` resolves to nothing.
    // Tests override this to simulate specific failures
    updateMock.mockImplementation(() => ({
      set: () => ({
        where: () => Promise.resolve(undefined),
      }),
    }));

    const tx = {
      update: updateMock,
    };

    dbMock.transaction.mockImplementation(
      (callback: (tx: unknown) => Promise<unknown>) => callback(tx),
    );
  });

  it("returns CustomError as is when thrown inside update chain", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    updateMock.mockImplementation(() => ({
      set: () => ({
        where: () => Promise.reject(customError),
      }),
    }));

    const result = await updateNoteItemById("note-item-id", {
      complete: true,
    });

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns retry error on 40001", async () => {
    updateMock.mockImplementation(() => ({
      set: () => ({
        where: () => Promise.reject(__createPostgreSQLError("40001")),
      }),
    }));

    const result = await updateNoteItemById("note-item-id", {
      complete: true,
    });

    expect(result).toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other PostgreSQL error codes", async () => {
    updateMock.mockImplementation(() => ({
      set: () => ({
        where: () => Promise.reject(__createPostgreSQLError("23503")),
      }),
    }));

    const result = await updateNoteItemById("note-item-id", {
      complete: true,
    });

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
    updateMock.mockImplementation(() => ({
      set: () => ({
        where: () => Promise.reject(plainError),
      }),
    }));

    const result = await updateNoteItemById("note-item-id", {
      complete: true,
    });

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});
