import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbErrorReport } from "~~/server/types/errorReport.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import create from "~~/server/repositories/errorReports/__create.js";

const REPORT: DbErrorReport = {
  id: "report-id",

  description: "Problem",
  route: "/en",
  value: "[]",

  devicePixelRatio: 1,
  screenHeight: 1080,
  screenWidth: 1920,

  createdAt: "2026-10-06T12:34:56.789Z",
};

describe("error reports repository create", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns retry error on SQLITE_BUSY", async () => {
    dbMock.insert.mockImplementation(() => ({
      values: () => ({
        returning: () => Promise.reject(__createSQLiteError("SQLITE_BUSY")),
      }),
    }));

    expect(await create(REPORT)).toEqual({
      error: {
        code: CustomError.codes.RETRY,
        message: "Try again later",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error for an unexpected failure", async () => {
    const error = new Error("failure");
    dbMock.insert.mockImplementation(() => ({
      values: () => ({
        returning: () => Promise.reject(error),
      }),
    }));

    expect(await create(REPORT)).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock).toHaveBeenCalledWith(error);
  });
});
