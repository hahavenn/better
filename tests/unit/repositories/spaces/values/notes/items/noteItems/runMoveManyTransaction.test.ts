/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";

import operation from "~~/server/repositories/spaces/values/notes/items/noteItems/__runMoveManyTransaction.js";

describe("runMoveManyTransaction transaction error propagation", () => {
  it.each([
    "40001",
    "40P01",
    "23503",
  ])("lets the outer transaction handle PostgreSQL %s", async (code) => {
    const error = createPostgreSQLError(code);
    const tx = {
      select: () => {
        throw error;
      },
    };
    await expect(
      operation(
        tx as never,
        "source",
        [
          "item",
        ],
        "target",
        true,
        "2026-01-01T00:00:00.000Z",
      ),
    ).rejects.toBe(error);
  });
  it("preserves unexpected errors for transaction rollback", async () => {
    const error = new Error("Transaction failed");
    const tx = {
      select: () => {
        throw error;
      },
    };
    await expect(
      operation(
        tx as never,
        "source",
        [
          "item",
        ],
        "target",
        true,
        "2026-01-01T00:00:00.000Z",
      ),
    ).rejects.toBe(error);
  });
});
