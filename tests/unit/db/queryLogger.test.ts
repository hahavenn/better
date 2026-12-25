import process from "node:process";
import { expect, it, vi } from "vitest";

import queryLogger from "~~/server/db/__queryLogger.js";

it("prints only templates after explicit development opt-in", () => {
  expect(queryLogger(false, "true")).toBe(false);
  expect(queryLogger(true, undefined)).toBe(false);
  expect(queryLogger(true, "false")).toBe(false);
  const logger = queryLogger(true, "true");
  if (!logger) {
    throw new Error("Expected a Drizzle logger");
  }
  const write = vi.spyOn(process.stdout, "write").mockReturnValue(true);
  try {
    logger.logQuery("SELECT $1", [
      "secret",
    ]);
    expect(write.mock.calls).toEqual([
      [
        "[Drizzle] SELECT $1\n",
      ],
    ]);
  } finally {
    write.mockRestore();
  }
});
