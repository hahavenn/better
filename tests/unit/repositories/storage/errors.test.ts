/**
 * Storage persistence failure mapping and optional metric isolation.
 *
 * @module-tag admin
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  STORAGE_DEFAULTS,
  STORAGE_MESSAGES,
} from "~~/shared/constants/storage.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import repository from "~~/server/repositories/storage/index.js";

vi.mock("~~/server/utils/db/withDbRetry.js", () => ({
  default: async (run: () => Promise<unknown>) => await run(),
}));
beforeEach(() => vi.resetAllMocks());
describe("storage persistence errors", () => {
  it.each([
    "53100",
    "40001",
    "40P01",
    "23505",
  ])("maps policy query failure %s", async (code) => {
    dbMock.select.mockImplementation(() => {
      throw createPostgreSQLError(code);
    });
    const expected =
      code === "53100"
        ? CustomError.codes.STORAGE
        : code === "23505"
          ? CustomError.codes.FATAL
          : CustomError.codes.RETRY;
    await expect(repository.getSettings()).rejects.toMatchObject({
      code: expected,
    });
    await expect(
      repository.reservations([
        "upload",
      ]),
    ).rejects.toMatchObject({
      code: expected,
    });
    if (code === "53100") {
      expect(loggerMock).not.toHaveBeenCalled();
    }
  });
  it("preserves disk exhaustion for both initial insert and CAS replacement", async () => {
    dbMock.insert.mockImplementation(() => {
      throw createPostgreSQLError("53100");
    });
    dbMock.update.mockImplementation(() => {
      throw createPostgreSQLError("53100");
    });
    await Promise.all(
      [
        0,
        1,
      ].map(async (revision) => {
        await expect(
          repository.update({
            ...STORAGE_DEFAULTS,
            revision,
          }),
        ).rejects.toMatchObject({
          code: CustomError.codes.STORAGE,
          message: STORAGE_MESSAGES.DATABASE,
        });
      }),
    );
  });
  it("returns null and logs no raw diagnostic after a failed database measurement", async () => {
    dbMock.transaction.mockRejectedValue(
      new Error("SQL with private password"),
    );
    await expect(repository.databaseSize()).resolves.toBeNull();
    expect(loggerMock).toHaveBeenCalledExactlyOnceWith(
      "Unable to measure current database size",
    );
  });
});
