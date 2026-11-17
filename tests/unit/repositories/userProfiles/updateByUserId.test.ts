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
import createBaseData from "~~/tests/helpers/userProfiles/__createBaseData.js";

import updateByUserId from "~~/server/repositories/userProfiles/__updateByUserId.js";

vi.mock("~~/server/utils/logger/logger.js", () => ({
  default: loggerMock,
}));
vi.mock("~~/server/utils/db/withDbRetry.js", () => ({
  default: (operation: () => Promise<unknown>) => operation(),
}));

describe("profile repository updateByUserId", () => {
  beforeEach(() => vi.clearAllMocks());
  it.each([
    "40001",
    "40P01",
  ])("maps retryable %s without logging profile values", async (code) => {
    dbMock.insert.mockImplementation(() => {
      throw createPostgreSQLError(code);
    });
    await expect(updateByUserId("owner", createBaseData())).resolves.toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });
  it("logs only the SQLSTATE for fatal database errors", async () => {
    dbMock.insert.mockImplementation(() => {
      throw createPostgreSQLError("23514");
    });
    await expect(updateByUserId("owner", createBaseData())).resolves.toEqual({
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
    dbMock.insert.mockImplementation(() => {
      throw new Error("secret SQL with personal data");
    });
    await expect(updateByUserId("owner", createBaseData())).resolves.toEqual({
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
