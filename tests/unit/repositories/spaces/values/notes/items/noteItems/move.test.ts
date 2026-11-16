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

import move from "~~/server/repositories/spaces/values/notes/items/noteItems/__move.js";

const updateMock = vi.fn();

describe("noteItems repository move", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const tx = {
      update: updateMock,
    };
    dbMock.transaction.mockImplementation(
      (callback: (value: unknown) => Promise<unknown>) => callback(tx),
    );
  });

  it.each([
    "40001",
    "40P01",
  ])("returns retry error on %s", async (code) => {
    updateMock.mockImplementation(() => ({
      set: () => ({
        where: () => ({
          returning: () => Promise.reject(__createPostgreSQLError(code)),
        }),
      }),
    }));

    await expect(
      move("value-id", "note-id", false, "2026-01-01T00:00:00.000Z", vi.fn()),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
  });

  it("logs and returns fatal for another database error", async () => {
    updateMock.mockImplementation(() => ({
      set: () => ({
        where: () => ({
          returning: () => Promise.reject(__createPostgreSQLError("23503")),
        }),
      }),
    }));

    const result = await move(
      "value-id",
      "note-id",
      false,
      "2026-01-01T00:00:00.000Z",
      vi.fn(),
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
});
