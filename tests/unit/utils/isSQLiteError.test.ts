import { describe, expect, it } from "vitest";

import isSQLiteError from "~~/server/utils/typeGuards/isSQLiteError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";

describe("isSQLiteError", () => {
  it("returns true for error shaped like DrizzleQueryError with LibsqlError cause", () => {
    expect(isSQLiteError(__createSQLiteError("SQLITE_BUSY"))).toBe(true);
  });

  it("returns true for raw LibsqlError-shaped object", () => {
    const rawLibsqlError = {
      cause: {
        code: "SQLITE_CONSTRAINT",
        name: "SqliteError",
        rawCode: 2067,
      },
    };

    expect(isSQLiteError(rawLibsqlError)).toBe(true);
  });

  it("narrows the error type so cause.code is accessible", () => {
    const error: unknown = __createSQLiteError("SQLITE_BUSY");

    if (isSQLiteError(error)) {
      expect(error.cause.code).toBe("SQLITE_BUSY");
    } else {
      expect.unreachable("expected error to be narrowed as SQLite error");
    }
  });

  it.each([
    [
      "null",
      null,
    ],
    [
      "undefined",
      undefined,
    ],
    [
      "string",
      "sqlite error",
    ],
    [
      "number",
      5,
    ],
    [
      "boolean",
      true,
    ],
  ])("returns false for %s", (_name, value) => {
    expect(isSQLiteError(value)).toBe(false);
  });

  it("returns false for object without cause", () => {
    expect(isSQLiteError(new Error("no cause"))).toBe(false);
  });

  it("returns false for object with null cause", () => {
    const error = Object.assign(new Error("null cause"), {
      cause: null,
    });

    expect(isSQLiteError(error)).toBe(false);
  });

  it("returns false for object with non-object cause", () => {
    const error = Object.assign(new Error("string cause"), {
      cause: "SQLITE_BUSY",
    });

    expect(isSQLiteError(error)).toBe(false);
  });

  it("returns false when cause.code is missing", () => {
    const error = Object.assign(new Error("missing code"), {
      cause: {
        name: "SqliteError",
        rawCode: 5,
      },
    });

    expect(isSQLiteError(error)).toBe(false);
  });

  it("returns false when cause.code is not a string", () => {
    const error = Object.assign(new Error("non-string code"), {
      cause: {
        code: 5,
        name: "SqliteError",
        rawCode: 5,
      },
    });

    expect(isSQLiteError(error)).toBe(false);
  });

  it("returns false when cause.rawCode is missing", () => {
    const error = Object.assign(new Error("missing rawCode"), {
      cause: {
        code: "SQLITE_BUSY",
        name: "SqliteError",
      },
    });

    expect(isSQLiteError(error)).toBe(false);
  });

  it("returns false when cause.rawCode is not a number", () => {
    const error = Object.assign(new Error("non-number rawCode"), {
      cause: {
        code: "SQLITE_BUSY",
        name: "SqliteError",
        rawCode: "5",
      },
    });

    expect(isSQLiteError(error)).toBe(false);
  });

  it("returns false when cause.name is missing", () => {
    const error = Object.assign(new Error("missing name"), {
      cause: {
        code: "SQLITE_BUSY",
        rawCode: 5,
      },
    });

    expect(isSQLiteError(error)).toBe(false);
  });

  it("returns false when cause.name is not a string", () => {
    const error = Object.assign(new Error("non-string name"), {
      cause: {
        code: "SQLITE_BUSY",
        name: 5,
        rawCode: 5,
      },
    });

    expect(isSQLiteError(error)).toBe(false);
  });
});
