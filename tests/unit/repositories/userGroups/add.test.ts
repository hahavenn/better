/**
 * Administrative access and group contracts.
 *
 * @module-tag admin
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import createPostgresError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import {
  dbMock,
  loggerMock,
} from "~~/tests/helpers/repositories/__mockImports.js";

import operation from "~~/server/repositories/userGroups/__add.js";

beforeEach(() => vi.clearAllMocks());
describe("membership repository errors", () => {
  it.each([
    [
      "40001",
      "retry",
    ],
    [
      "40P01",
      "retry",
    ],
    [
      "23503",
      "fatal",
    ],
  ])(
    "maps PostgreSQL %s without exposing query values",
    async (code, expected) => {
      const error = createPostgresError(code);
      dbMock.insert.mockReturnValue({
        values: () => ({
          onConflictDoNothing: () => Promise.reject(error),
        }),
      });
      expect(await operation("owner", "group")).toMatchObject({
        error: {
          code: expected,
        },
      });
      if (expected === "retry") {
        expect(loggerMock).not.toHaveBeenCalled();
      }
    },
  );
  it("maps unexpected failures", async () => {
    const error = new Error("transport unavailable");
    dbMock.insert.mockReturnValue({
      values: () => ({
        onConflictDoNothing: () => Promise.reject(error),
      }),
    });
    expect(await operation("owner", "group")).toMatchObject({
      error: {
        code: "fatal",
      },
    });
  });
});
