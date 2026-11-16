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

import deleteMany from "~~/server/repositories/spaces/values/notes/items/noteItems/__deleteMany.js";

const selectForMock = vi.fn();

describe("noteItems repository deleteMany", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const tx = {
      select: () => ({
        from: () => ({
          where: () => ({
            for: selectForMock,
          }),
        }),
      }),
    };
    dbMock.transaction.mockImplementation(
      (callback: (value: unknown) => Promise<unknown>) => callback(tx),
    );
  });

  it.each([
    "40001",
    "40P01",
  ])("returns retry error on %s", async (code) => {
    selectForMock.mockRejectedValue(__createPostgreSQLError(code));

    await expect(
      deleteMany(
        "note-id",
        [
          "item-id",
        ],
        vi.fn(),
      ),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
  });

  it("logs and returns fatal for another database error", async () => {
    selectForMock.mockRejectedValue(__createPostgreSQLError("23503"));

    const result = await deleteMany(
      "note-id",
      [
        "item-id",
      ],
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
