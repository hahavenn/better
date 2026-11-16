/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";
import createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import operation from "~~/server/repositories/spaces/values/notes/__getBySpaceId.js";

beforeEach(() => vi.clearAllMocks());

describe("joined getBySpaceId repository errors", () => {
  it.each([
    "40001",
    "40P01",
  ])("maps retryable %s at the query boundary", async (code) => {
    dbMock.select.mockImplementation(() => {
      throw createPostgreSQLError(code);
    });
    expect((await operation("space")).error?.code).toBe(
      CustomError.codes.RETRY,
    );
    expect(loggerMock).not.toHaveBeenCalled();
  });
  it("preserves explicit errors without hiding them behind incomplete query mocks", async () => {
    const error = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "retry",
    });
    dbMock.select.mockImplementation(() => {
      throw error;
    });
    expect(await operation("space")).toEqual({
      error,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });
  it("logs fatal failures using the original error", async () => {
    const error = new Error("query failed");
    dbMock.select.mockImplementation(() => {
      throw error;
    });
    expect((await operation("space")).error?.code).toBe(
      CustomError.codes.FATAL,
    );
    expect(loggerMock).toHaveBeenCalledWith(error);
  });
});
