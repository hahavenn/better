/**
 * Profile repository failure mapping.
 *
 * @module-tag profile
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import knownAvatars from "~~/server/repositories/userProfiles/__knownAvatars.js";

vi.mock("~~/server/utils/logger/logger.js", () => ({
  default: loggerMock,
}));
vi.mock("~~/server/utils/db/withDbRetry.js", () => ({
  default: (operation: () => Promise<unknown>) => operation(),
}));

describe("profile repository knownAvatars", () => {
  beforeEach(() => vi.clearAllMocks());
  it.each([
    "40001",
    "40P01",
  ])("maps retryable %s without logging profile values", async (code) => {
    dbMock.select.mockImplementation(() => {
      throw createPostgreSQLError(code);
    });
    await expect(
      knownAvatars([
        "version",
      ]),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });
  it("logs only the SQLSTATE for fatal database errors", async () => {
    dbMock.select.mockImplementation(() => {
      throw createPostgreSQLError("23514");
    });
    await expect(
      knownAvatars([
        "version",
      ]),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Unable to access profile",
      },
    });
    expect(loggerMock).toHaveBeenCalledExactlyOnceWith("23514", {
      type: LOG_TYPES.DATABASE,
    });
  });
  it("does not expose a query or personal data in unexpected error logs", async () => {
    dbMock.select.mockImplementation(() => {
      throw new Error("secret SQL with personal data");
    });
    await expect(
      knownAvatars([
        "version",
      ]),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Unable to access profile",
      },
    });
    expect(loggerMock).toHaveBeenCalledExactlyOnceWith(
      "Profile persistence failed",
      {
        type: LOG_TYPES.DATABASE,
      },
    );
  });
});
