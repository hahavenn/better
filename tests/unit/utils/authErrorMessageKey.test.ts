/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { describe, expect, it } from "vitest";

import authErrorMessageKey from "~~/app/utils/user/authErrorMessageKey.js";

describe("authErrorMessageKey", () => {
  it.each([
    [
      "logIn",
      401,
      "auth.errors.invalid_credentials",
    ],
    [
      "logIn",
      404,
      "errors.unknown",
    ],
    [
      "register",
      409,
      "auth.errors.username_taken",
    ],
    [
      "logIn",
      0,
      "errors.network",
    ],
    [
      "register",
      422,
      "auth.errors.invalid_data",
    ],
    [
      "logIn",
      500,
      "errors.server",
    ],
    [
      "register",
      503,
      "errors.unavailable",
    ],
    [
      "register",
      418,
      "errors.unknown",
    ],
  ] as const)("maps %s error %i to %s", (action, code, expected) => {
    expect(authErrorMessageKey(action, code)).toBe(expected);
  });
});
