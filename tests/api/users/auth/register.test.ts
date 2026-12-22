/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { describe, expect, it } from "vitest";

import type { UsersAuthRegisterResponse } from "~~/shared/apiResponses/users/auth/register.js";

import {
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
  USERS_ENDPOINTS,
} from "~~/shared/constants/users.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(USERS_ENDPOINTS.AUTH.REGISTER, () => {
  function registerUser(user: unknown) {
    return ApiHelper.fetch(USERS_ENDPOINTS.AUTH.REGISTER, {
      body: JSON.stringify(user),
      method: "POST",
    });
  }

  describe("username", () => {
    it.each([
      [
        "@.",
        "",
      ],
      [
        "",
        ".@",
      ],
      [
        "@",
        ".",
      ],
    ])("should register with username %s<unique>%s", async (prefix, suffix) => {
      const credentials = {
        password: ApiHelper.generate(),
        username: `${prefix}${ApiHelper.generate()}${suffix}`,
      };
      const response = await registerUser(credentials);

      expect(ApiHelper.checkAuth(response)).toBe(true);
      expect(response.status).toBe(201);
      const body = (await response.json()) as UsersAuthRegisterResponse;
      expect(body.username).toBe(credentials.username);
      UsersHelper.expectToMatch(
        credentials,
        await UsersHelper.getByUsernameFromDb(credentials.username),
      );
    });

    it("should register with username at max length boundary", async () => {
      const suffix = ApiHelper.generate();
      const credentials = {
        password: ApiHelper.generate(),
        username: `${"a".repeat(MAX_USERNAME_LENGTH - suffix.length)}${suffix}`,
      };
      const response = await registerUser(credentials);

      expect(ApiHelper.checkAuth(response)).toBe(true);
      expect(response.status).toBe(201);
      UsersHelper.expectToMatch(
        credentials,
        await UsersHelper.getByUsernameFromDb(credentials.username),
      );
    });

    it("should register with unicode username", async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: `用户-кириллица_${ApiHelper.generate()}`.slice(
          0,
          MAX_USERNAME_LENGTH,
        ),
      };
      const response = await registerUser(credentials);

      expect(ApiHelper.checkAuth(response)).toBe(true);
      expect(response.status).toBe(201);
      UsersHelper.expectToMatch(
        credentials,
        await UsersHelper.getByUsernameFromDb(credentials.username),
      );
    });

    it.each([
      [
        "missing",
        undefined,
        "Username must be string",
      ],
      [
        "empty",
        "",
        "Username can't be empty",
      ],
      [
        "non-string",
        123,
        "Username must be string",
      ],
      [
        "null",
        null,
        "Username must be string",
      ],
      [
        "with invalid characters",
        "*1&@!!!",
        "Username can contain only: letters, hieroglyphs, numbers, underscore, dash, @ and dot",
      ],
      [
        "long",
        "a".repeat(MAX_USERNAME_LENGTH + 1),
        `Max username length is ${MAX_USERNAME_LENGTH}`,
      ],
    ])(
      "should not register with %s username",
      async (_name, username, statusMessage) => {
        const credentials = {
          password: ApiHelper.generate(),
          username,
        };

        const response = await registerUser(credentials);

        expect(ApiHelper.checkAuth(response)).toBe(false);
        expect(response.status).toBe(422);
        expect(response.statusMessage).toBe(statusMessage);
        if (typeof username === "string") {
          await UsersHelper.ensureNotInDb(username);
        }
      },
    );
  });

  describe("password", () => {
    it("should register with password at max length boundary", async () => {
      const credentials = {
        password: "a".repeat(MAX_PASSWORD_LENGTH),
        username: ApiHelper.generate(),
      };
      const response = await registerUser(credentials);

      expect(ApiHelper.checkAuth(response)).toBe(true);
      expect(response.status).toBe(201);
      UsersHelper.expectToMatch(
        credentials,
        await UsersHelper.getByUsernameFromDb(credentials.username),
      );
    });

    it.each([
      [
        "missing",
        undefined,
        "Password must be string",
      ],
      [
        "empty",
        "",
        "Password can't be empty",
      ],
      [
        "non-string",
        123,
        "Password must be string",
      ],
      [
        "null",
        null,
        "Password must be string",
      ],
      [
        "long",
        "a".repeat(MAX_PASSWORD_LENGTH + 1),
        `Max password length is ${MAX_PASSWORD_LENGTH}`,
      ],
    ])(
      "should not register with %s password",
      async (_name, password, statusMessage) => {
        const username = ApiHelper.generate();
        const credentials = {
          password,
          username,
        };

        const response = await registerUser(credentials);

        expect(ApiHelper.checkAuth(response)).toBe(false);
        expect(response.status).toBe(422);
        expect(response.statusMessage).toBe(statusMessage);
        await UsersHelper.ensureNotInDb(username);
      },
    );
  });

  describe("combined", () => {
    it("should register a new user", async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      const response = await registerUser(credentials);

      expect(ApiHelper.checkAuth(response)).toBe(true);
      expect(response.status).toBe(201);
      const body: UsersAuthRegisterResponse = await response.json();
      expect(body).toStrictEqual({
        groups: [],
        id: expect.any(String),
        username: credentials.username,
      });
      expect(body.id)._toBeUUIDv4();
      UsersHelper.expectToMatch(
        credentials,
        await UsersHelper.getByUsernameFromDb(credentials.username),
      );
    });

    it("should not register an existing user", async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      await registerUser(credentials);
      const userBefore = await UsersHelper.getByUsernameFromDb(
        credentials.username,
      );

      const response = await registerUser(credentials);

      expect(ApiHelper.checkAuth(response)).toBe(false);
      expect(response.status).toBe(409);
      expect(response.statusMessage).toBe(
        `User with username "${credentials.username}" already exist`,
      );
      expect(
        await UsersHelper.getByUsernameFromDb(credentials.username),
      ).toStrictEqual(userBefore);
    });

    it("should allow log in after registration with the same credentials", async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      const response = await registerUser(credentials);

      expect(ApiHelper.checkAuth(response)).toBe(true);
      expect(response.status).toBe(201);
      const logInResponse = await UsersHelper.logIn(credentials);
      expect(logInResponse.status).toBe(200);
      expect(logInResponse.Cookie).toContain("nuxt-auth-session=");
    });

    it("should create different hashes for the same password", async () => {
      const password = ApiHelper.generate();
      const username1 = ApiHelper.generate();
      const username2 = ApiHelper.generate();
      await registerUser({
        password,
        username: username1,
      });
      await registerUser({
        password,
        username: username2,
      });

      const user1 = await UsersHelper.getByUsernameFromDb(username1);
      const user2 = await UsersHelper.getByUsernameFromDb(username2);
      expect(user1.password).not.toBe(user2.password);
    });
  });

  describe("other", () => {
    it("sets a secure HTTP-only session cookie over HTTPS", async () => {
      const response = await registerUser({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      expect(response.status).toBe(201);
      expect(new URL(response.url).protocol).toBe("https:");
      const session = response.headers
        .getSetCookie()
        .find((cookie) => cookie.startsWith("nuxt-auth-session="));
      expect(session?.split("; ")).toEqual(
        expect.arrayContaining([
          "Secure",
          "HttpOnly",
        ]),
      );
    });

    it("should not register with empty body", async () => {
      const response = await registerUser("");
      expect(ApiHelper.checkAuth(response)).toBe(false);
      expect(response.status).toBe(422);
    });

    it("should not register with unexpected property", async () => {
      const username = ApiHelper.generate();
      const response = await registerUser({
        password: ApiHelper.generate(),
        unexpectedProperty: "unexpected",
        username,
      });

      expect(ApiHelper.checkAuth(response)).toBe(false);
      expect(response.status).toBe(422);
      expect(response.statusMessage).toBe(
        'Unrecognized key: "unexpectedProperty"',
      );
      await UsersHelper.ensureNotInDb(username);
    });

    it("should not register with server-generated fields", async () => {
      const username = ApiHelper.generate();
      const response = await registerUser({
        createdAt: new Date().toISOString(),
        id: "test-id",
        password: ApiHelper.generate(),
        updatedAt: new Date().toISOString(),
        username,
      });

      expect(ApiHelper.checkAuth(response)).toBe(false);
      expect(response.status).toBe(422);
      expect(response.statusMessage).toBe(
        'Unrecognized keys: "createdAt", "id", "updatedAt"',
      );
      await UsersHelper.ensureNotInDb(username);
    });

    it("should not register with incorrect body type", async () => {
      const response = await registerUser(123);
      expect(ApiHelper.checkAuth(response)).toBe(false);
      expect(response.status).toBe(422);
      expect(response.statusMessage).toBe(
        "Invalid input: expected object, received number",
      );
    });
  });
});
