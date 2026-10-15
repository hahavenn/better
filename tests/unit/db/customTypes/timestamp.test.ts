import { pgTable } from "drizzle-orm/pg-core";
import { describe, expect, expectTypeOf, it } from "vitest";

import timestamp from "~~/server/db/customTypes/timestamp.js";

const table = pgTable("timestamp_test", {
  createdAt: timestamp().notNull(),
});

describe("timestamp", () => {
  it("uses timestamptz with millisecond precision", () => {
    expect(table.createdAt.getSQLType()).toBe("timestamp(3) with time zone");
  });

  it("keeps strings in the application model", () => {
    expectTypeOf<typeof table.$inferInsert.createdAt>().toEqualTypeOf<string>();
    expectTypeOf<typeof table.$inferSelect.createdAt>().toEqualTypeOf<string>();
  });

  it("maps an ISO string to a driver Date", () => {
    const value = "2026-10-15T12:34:56.789Z";
    const result = table.createdAt.mapToDriverValue(value);

    expect(result).toBeInstanceOf(Date);
    expect(result).toEqual(new Date(value));
  });

  it.each([
    new Date("2026-10-15T15:34:56.789+03:00"),
    "2026-10-15 15:34:56.789+03",
  ])("maps a driver value to an exact UTC ISO string", (value) => {
    const result = table.createdAt.mapFromDriverValue(value);

    expect(result).toBe("2026-10-15T12:34:56.789Z");
  });

  it("rejects an invalid timestamp", () => {
    expect(() => table.createdAt.mapToDriverValue("invalid")).toThrow(
      new TypeError("Invalid timestamp: invalid"),
    );
  });
});
