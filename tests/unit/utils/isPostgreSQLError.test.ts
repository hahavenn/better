import { describe, expect, it } from "vitest";

import isPostgreSQLError from "~~/server/utils/typeGuards/isPostgreSQLError.js";
import __createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";

describe("isPostgreSQLError", () => {
  it("returns true for a Drizzle query error with PostgreSQL cause", () => {
    expect(isPostgreSQLError(__createPostgreSQLError("40001"))).toBe(true);
  });

  it("narrows the error type so cause.code is accessible", () => {
    const error: unknown = __createPostgreSQLError("40P01");

    if (isPostgreSQLError(error)) {
      expect(error.cause.code).toBe("40P01");
    } else {
      expect.unreachable("expected a PostgreSQL error");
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
      "database error",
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
    expect(isPostgreSQLError(value)).toBe(false);
  });

  it("returns false for object without cause", () => {
    expect(isPostgreSQLError(new Error("no cause"))).toBe(false);
  });

  it("returns false for object with null cause", () => {
    const error = Object.assign(new Error("null cause"), {
      cause: null,
    });

    expect(isPostgreSQLError(error)).toBe(false);
  });

  it("returns false for object with non-object cause", () => {
    const error = Object.assign(new Error("string cause"), {
      cause: "40001",
    });

    expect(isPostgreSQLError(error)).toBe(false);
  });

  it.each([
    [
      "code",
      {
        name: "error",
        severity: "ERROR",
      },
    ],
    [
      "name",
      {
        code: "40001",
        severity: "ERROR",
      },
    ],
    [
      "severity",
      {
        code: "40001",
        name: "error",
      },
    ],
  ])("returns false when cause.%s is missing", (_property, cause) => {
    const error = Object.assign(new Error("incomplete cause"), {
      cause,
    });

    expect(isPostgreSQLError(error)).toBe(false);
  });

  it.each([
    [
      "code",
      {
        code: 40_001,
        name: "error",
        severity: "ERROR",
      },
    ],
    [
      "name",
      {
        code: "40001",
        name: 5,
        severity: "ERROR",
      },
    ],
    [
      "severity",
      {
        code: "40001",
        name: "error",
        severity: 5,
      },
    ],
  ])("returns false when cause.%s is not a string", (_property, cause) => {
    const error = Object.assign(new Error("invalid cause"), {
      cause,
    });

    expect(isPostgreSQLError(error)).toBe(false);
  });
});
