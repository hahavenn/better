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
      "Username can contain only: letters, hieroglyphs, numbers, underscore and dash",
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
