/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { describe, expect, it } from "vitest";

import {
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
} from "~~/shared/constants/users.js";

import UsersValidator from "~~/shared/validators/users/index.js";

const USERNAME = "test_user";
const PASSWORD = "password123";

describe("UsersValidator.credentials", () => {
  it("returns validated credentials", () => {
    const credentials = {
      password: PASSWORD,
      username: USERNAME,
    };

    expect(UsersValidator.credentials(credentials)).toStrictEqual({
      data: credentials,
    });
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
      "credentials",
    ],
    [
      "number",
      5,
    ],
    [
      "boolean",
      true,
    ],
  ])(
    "returns an unscoped error for %s as credentials",
    (_name, credentials) => {
      const result = UsersValidator.credentials(credentials);

      expect(result).toStrictEqual({
        error: {
          issues: [
            {
              code: "invalid_type",
              field: null,
              message: expect.any(String),
            },
          ],
          message: expect.any(String),
        },
      });
    },
  );

  it.each([
    [
      "missing password",
      {
        username: USERNAME,
      },
      "password",
      "invalid_type",
      "Password must be string",
    ],
    [
      "missing username",
      {
        password: PASSWORD,
      },
      "username",
      "invalid_type",
      "Username must be string",
    ],
    [
      "empty password",
      {
        password: "",
        username: USERNAME,
      },
      "password",
      "too_small",
      "Password can't be empty",
    ],
    [
      "long password",
      {
        password: "p".repeat(MAX_PASSWORD_LENGTH + 1),
        username: USERNAME,
      },
      "password",
      "too_big",
      `Max password length is ${MAX_PASSWORD_LENGTH}`,
    ],
    [
      "empty username",
      {
        password: PASSWORD,
        username: "",
      },
      "username",
      "too_small",
      "Username can't be empty",
    ],
    [
      "username with forbidden characters",
      {
        password: PASSWORD,
        username: "bad username!",
      },
      "username",
      "invalid_format",
      "Username can contain only: letters, hieroglyphs, numbers, underscore, dash, @ and dot",
    ],
    [
      "long username",
      {
        password: PASSWORD,
        username: "u".repeat(MAX_USERNAME_LENGTH + 1),
      },
      "username",
      "too_big",
      `Max username length is ${MAX_USERNAME_LENGTH}`,
    ],
  ] as const)(
    "returns a structured error for %s",
    (_name, credentials, field, code, message) => {
      expect(UsersValidator.credentials(credentials)).toStrictEqual({
        error: {
          issues: [
            {
              code,
              field,
              message,
            },
          ],
          message,
        },
      });
    },
  );

  it("returns all field issues", () => {
    const result = UsersValidator.credentials({
      password: "",
      username: "",
    });

    expect(result.error?.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "password",
        }),
        expect.objectContaining({
          field: "username",
        }),
      ]),
    );
  });

  it("allows username with letters, numbers, underscore and dash", () => {
    const credentials = {
      password: PASSWORD,
      username: "User_name-123",
    };

    expect(UsersValidator.credentials(credentials)).toStrictEqual({
      data: credentials,
    });
  });

  it.each([
    "@user",
    "user@",
    "user@@name",
    "@",
    "@@",
    ".user",
    "user.",
    "user..name",
    ".",
    "...",
    "@.@",
    "ivan@example.com",
    "用户.кириллица@123_-",
    "@".repeat(MAX_USERNAME_LENGTH),
    ".".repeat(MAX_USERNAME_LENGTH),
  ])("accepts username %s without changing it", (username) => {
    const credentials = {
      password: PASSWORD,
      username,
    };

    expect(UsersValidator.credentials(credentials)).toStrictEqual({
      data: credentials,
    });
  });

  it.each([
    "user@ name",
    "user.name!",
    "user/name",
    "user@name\n",
  ])("still rejects forbidden characters in %j", (username) => {
    expect(
      UsersValidator.credentials({
        password: PASSWORD,
        username,
      }).error?.issues,
    ).toStrictEqual([
      {
        code: "invalid_format",
        field: "username",
        message:
          "Username can contain only: letters, hieroglyphs, numbers, underscore, dash, @ and dot",
      },
    ]);
  });

  it.each([
    "@".repeat(MAX_USERNAME_LENGTH + 1),
    ".".repeat(MAX_USERNAME_LENGTH + 1),
  ])("still rejects an overlong punctuation username %s", (username) => {
    expect(
      UsersValidator.credentials({
        password: PASSWORD,
        username,
      }).error?.issues,
    ).toStrictEqual([
      {
        code: "too_big",
        field: "username",
        message: `Max username length is ${MAX_USERNAME_LENGTH}`,
      },
    ]);
  });

  it("returns an unscoped error for unknown fields", () => {
    const result = UsersValidator.credentials({
      password: PASSWORD,
      unknown: "field",
      username: USERNAME,
    });

    expect(result.error?.issues).toContainEqual({
      code: "unknown",
      field: null,
      message: expect.any(String),
    });
  });
});
