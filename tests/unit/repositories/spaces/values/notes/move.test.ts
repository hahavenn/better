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

import moveMany from "~~/server/repositories/spaces/values/notes/__moveMany.js";

const selectMock = vi.fn();

describe("notes repository moveMany", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    const tx = {
      select: selectMock,
    };
    dbMock.transaction.mockImplementation(
      (callback: (transaction: unknown) => Promise<unknown>) => callback(tx),
    );
  });

  function rejectSourceSelect(error: unknown) {
    selectMock.mockImplementation(() => ({
      from: () => ({
        where: () => ({
          orderBy: () => ({
            for: () => Promise.reject(error),
          }),
        }),
      }),
    }));
  }

  function move() {
    return moveMany(
      "source-space-id",
      [
        "note-id",
      ],
      "target-space-id",
      "2026-10-20T00:00:00.000Z",
      vi.fn(),
    );
  }

  it("returns CustomError as is when thrown inside the transaction", async () => {
    const error = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    rejectSourceSelect(error);

    await expect(move()).resolves.toEqual({
      error,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it.each([
    "40001",
    "40P01",
  ])("returns retry error on %s", async (code) => {
    rejectSourceSelect(__createPostgreSQLError(code));

    await expect(move()).resolves.toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error for another PostgreSQL code", async () => {
    rejectSourceSelect(__createPostgreSQLError("23503"));

    await expect(move()).resolves.toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock).toHaveBeenCalledWith("23503", {
      type: LOG_TYPES.DATABASE,
    });
  });

  it("logs and returns fatal error for a non-database error", async () => {
    const error = new Error("unexpected failure");
    rejectSourceSelect(error);

    await expect(move()).resolves.toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(error);
  });
});
