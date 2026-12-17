import { describe, expect, it } from "vitest";

import errorMessageKey from "~~/app/utils/errors/errorMessageKey.js";

describe("errorMessageKey", () => {
  it.each([
    [
      0,
      "errors.network",
    ],
    [
      400,
      "errors.bad_request",
    ],
    [
      401,
      "errors.unauthorized",
    ],
    [
      403,
      "errors.forbidden",
    ],
    [
      404,
      "errors.not_found",
    ],
    [
      409,
      "errors.conflict",
    ],
    [
      413,
      "errors.file_too_large",
    ],
    [
      422,
      "errors.validation",
    ],
    [
      500,
      "errors.server",
    ],
    [
      503,
      "errors.unavailable",
    ],
  ])("maps HTTP status %i to %s", (code, expected) => {
    expect(errorMessageKey(code)).toBe(expected);
  });

  it("returns the unknown error key for an unmapped status", () => {
    expect(errorMessageKey(418)).toBe("errors.unknown");
  });
});
