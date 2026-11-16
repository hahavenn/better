/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { describe, expect, it } from "vitest";

import UsersValidator from "~~/shared/validators/users/index.js";

describe("users credential update validators", () => {
  it.each([
    "@user.name",
    "user..name@@",
    "ivan@example.com",
    "@",
    ".",
    "...",
    "@.@",
  ])("accepts username update to %s without changing it", (username) => {
    const data = {
      password: "password",
      username,
    };

    expect(UsersValidator.updateUsername(data)).toStrictEqual({
      data,
      success: true,
    });
  });

  it("accepts valid request bodies", () => {
    expect(
      UsersValidator.verifyPassword({
        password: "password",
      }).success,
    ).toBe(true);
    expect(
      UsersValidator.updateUsername({
        password: "password",
        username: "new_user",
      }).success,
    ).toBe(true);
    expect(
      UsersValidator.updatePassword({
        currentPassword: "password",
        password: "new-password",
      }).success,
    ).toBe(true);
  });

  it.each([
    [
      "verify password",
      () =>
        UsersValidator.verifyPassword({
          password: "",
        }),
    ],
    [
      "update username",
      () =>
        UsersValidator.updateUsername({
          password: "password",
          username: "bad name",
        }),
    ],
    [
      "update password",
      () =>
        UsersValidator.updatePassword({
          currentPassword: "",
          password: "new",
        }),
    ],
  ])("rejects invalid %s data", (_name, validate) => {
    expect(validate().success).toBe(false);
  });

  it.each([
    [
      "verify password",
      () =>
        UsersValidator.verifyPassword({
          password: "password",
          extra: true,
        }),
    ],
    [
      "update username",
      () =>
        UsersValidator.updateUsername({
          password: "password",
          username: "user",
          extra: true,
        }),
    ],
    [
      "update password",
      () =>
        UsersValidator.updatePassword({
          currentPassword: "password",
          password: "new",
          extra: true,
        }),
    ],
  ])("rejects unexpected fields in %s", (_name, validate) => {
    expect(validate().success).toBe(false);
  });
});
