/**
 * Notes space tests.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import operation from "~~/server/repositories/spaces/values/notes/items/files/__getAccessibleUploadIds.js";

beforeEach(() => vi.clearAllMocks());

describe("NoteFilesRepository.getAccessibleUploadIds errors", () => {
  it.each([
    "40001",
    "40P01",
  ])("maps retryable %s without logging a fatal error", async (code) => {
    const error = createPostgreSQLError(code);
    dbMock.select.mockImplementation(() => {
      throw error;
    });
    expect(
      (
        await operation("owner", [
          "resource",
        ])
      ).error?.code,
    ).toBe(CustomError.codes.RETRY);
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("preserves explicit business errors", async () => {
    const error = CustomError.create({
      code: CustomError.codes.CONFLICT,
      message: "conflict",
    });
    dbMock.select.mockImplementation(() => {
      throw error;
    });
    expect(
      await operation("owner", [
        "resource",
      ]),
    ).toEqual({
      error,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs fatal database and unexpected failures", async () => {
    const error = createPostgreSQLError("23503");
    dbMock.select.mockImplementation(() => {
      throw error;
    });
    expect(
      (
        await operation("owner", [
          "resource",
        ])
      ).error?.code,
    ).toBe(CustomError.codes.FATAL);
    expect(loggerMock).toHaveBeenCalledWith("23503", {
      type: LOG_TYPES.DATABASE,
    });
    const unexpected = new Error("unexpected");
    dbMock.select.mockImplementation(() => {
      throw unexpected;
    });
    expect(
      (
        await operation("owner", [
          "resource",
        ])
      ).error?.code,
    ).toBe(CustomError.codes.FATAL);
    expect(loggerMock).toHaveBeenCalledWith(unexpected);
  });
});
