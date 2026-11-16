/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { describe, expect, it } from "vitest";

import type { UserCredentialsValidationIssue } from "~~/shared/types/users.js";

import credentialsValidationMessageKey from "~~/app/utils/user/credentialsValidationMessageKey.js";

describe("credentialsValidationMessageKey", () => {
  it.each([
    [
      "username",
      "invalid_type",
      "auth.validation.username.required",
    ],
    [
      "username",
      "too_small",
      "auth.validation.username.required",
    ],
    [
      "username",
      "invalid_format",
      "auth.validation.username.invalid_characters",
    ],
    [
      "username",
      "too_big",
      "auth.validation.username.too_long",
    ],
    [
      "password",
      "invalid_type",
      "auth.validation.password.required",
    ],
    [
      "password",
      "too_small",
      "auth.validation.password.required",
    ],
    [
      "password",
      "too_big",
      "auth.validation.password.too_long",
    ],
    [
      null,
      "unknown",
      "auth.errors.invalid_data",
    ],
  ] as const)("maps %s %s issue", (field, code, expected) => {
    const issue = {
      code,
      field,
      message: "Server message",
    } as UserCredentialsValidationIssue;

    expect(credentialsValidationMessageKey(issue)).toBe(expected);
  });
});
