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
  ])("returns error for %s as credentials", (_name, credentials) => {
    expect(UsersValidator.credentials(credentials)).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error when password is missing", () => {
    expect(
      UsersValidator.credentials({
        username: USERNAME,
      }),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error when username is missing", () => {
    expect(
      UsersValidator.credentials({
        password: PASSWORD,
      }),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for empty password", () => {
    expect(
      UsersValidator.credentials({
        password: "",
        username: USERNAME,
      }),
    ).toStrictEqual({
      error: "Password can't be empty",
    });
  });

  it("returns error for password longer than max length", () => {
    expect(
      UsersValidator.credentials({
        password: "p".repeat(MAX_PASSWORD_LENGTH + 1),
        username: USERNAME,
      }),
    ).toStrictEqual({
      error: `Max password length is ${MAX_PASSWORD_LENGTH}`,
    });
  });

  it("returns error for empty username", () => {
    expect(
      UsersValidator.credentials({
        password: PASSWORD,
        username: "",
      }),
    ).toStrictEqual({
      error: "Username can't be empty",
    });
  });

  it("returns error for username with forbidden characters", () => {
    expect(
      UsersValidator.credentials({
        password: PASSWORD,
        username: "bad username!",
      }),
    ).toStrictEqual({
      error:
        "Username can contain only: letters, hieroglyphs, numbers, underscore and dash",
    });
  });

  it("returns error for username longer than max length", () => {
    expect(
      UsersValidator.credentials({
        password: PASSWORD,
        username: "u".repeat(MAX_USERNAME_LENGTH + 1),
      }),
    ).toStrictEqual({
      error: `Max username length is ${MAX_USERNAME_LENGTH}`,
    });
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

  it("returns error for unknown fields (strict schema)", () => {
    expect(
      UsersValidator.credentials({
        password: PASSWORD,
        unknown: "field",
        username: USERNAME,
      }),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });
});
