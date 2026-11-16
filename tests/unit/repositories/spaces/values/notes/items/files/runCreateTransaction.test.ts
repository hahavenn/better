/**
 * Notes space tests.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { describe, expect, it } from "vitest";

import createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";

import operation from "~~/server/repositories/spaces/values/notes/items/files/__runCreateTransaction.js";

describe("runCreateTransaction transaction failures", () => {
  it.each([
    "40001",
    "40P01",
    "23503",
  ])(
    "propagates PostgreSQL %s to roll back the owning transaction",
    async (code) => {
      const error = createPostgreSQLError(code);
      const tx = {
        select: () => {
          throw error;
        },
      };
      await expect(
        operation(
          tx as never,
          "owner",
          {
            spaceId: "space",
            noteId: "note",
            files: [],
          },
          [],
        ),
      ).rejects.toBe(error);
    },
  );
});
