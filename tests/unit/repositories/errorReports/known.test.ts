/**
 * Tests for error-reports and files.
 *
 * @module-tag error-reports
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import postgresError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import known from "~~/server/repositories/errorReports/__known.js";

beforeEach(() => vi.resetAllMocks());
describe("error report attachment liveness failures", () => {
  it.each([
    "40001",
    "40P01",
    "23503",
  ])("maps database code %s", async (code) => {
    dbMock.select.mockReturnValue({
      from: () => ({
        where: () => Promise.reject(postgresError(code)),
      }),
    });
    expect(
      await known([
        "report-id",
      ]),
    ).toEqual({
      error: {
        code: code === "23503" ? "fatal" : "retry",
        message: code === "23503" ? "Fatal" : "Try again later",
      },
    });
    expect(loggerMock).toHaveBeenCalledTimes(code === "23503" ? 1 : 0);
  });
  it("logs unexpected failures", async () => {
    dbMock.select.mockImplementation(() => {
      throw new Error("failure");
    });
    expect(
      await known([
        "report-id",
      ]),
    ).toEqual({
      error: {
        code: "fatal",
        message: "Fatal",
      },
    });
    expect(loggerMock).toHaveBeenCalledWith(expect.any(Error));
  });
});
