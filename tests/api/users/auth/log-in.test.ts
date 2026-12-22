/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { describe, expect, it } from "vitest";

import type { UsersAuthLogInResponse } from "~~/shared/apiResponses/users/auth/logIn.js";

import {
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
  USERS_ENDPOINTS,
} from "~~/shared/constants/users.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(USERS_ENDPOINTS.AUTH.LOG_IN, () => {
  function logInUser(user: unknown) {
    return ApiHelper.fetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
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
    ])("should log in with username %s<unique>%s", async (prefix, suffix) => {
      const credentials = {
        password: ApiHelper.generate(),
        username: `${prefix}${ApiHelper.generate()}${suffix}`,
      };
      const registered = await UsersHelper.register(credentials);

      const response = await logInUser(credentials);

      expect(ApiHelper.checkAuth(response)).toBe(true);
      expect(response.status).toBe(200);
      expect(await response.json()).toStrictEqual(registered.user);
    });

    it("should log in with username at max length boundary", async () => {
      const suffix = ApiHelper.generate();
      const credentials = {
        password: ApiHelper.generate(),
        username: `${"a".repeat(MAX_USERNAME_LENGTH - suffix.length)}${suffix}`,
      };
      await UsersHelper.register(credentials);

      const response = await logInUser(credentials);

      expect(ApiHelper.checkAuth(response)).toBe(true);
      expect(response.status).toBe(200);
    });

    it("should not log in with username in different case", async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      await UsersHelper.register(credentials);
      const username = credentials.username.toUpperCase();

      const response = await logInUser({
        password: credentials.password,
        username,
      });

      expect(ApiHelper.checkAuth(response)).toBe(false);
      expect(response.status).toBe(401);
      expect(response.statusMessage).toBe("Invalid username or password");
      await UsersHelper.ensureNotInDb(username);
    });

    it("should not log in a non-existing user", async () => {
      const username = ApiHelper.generate();
      const response = await logInUser({
        password: ApiHelper.generate(),
        username,
      });

      expect(ApiHelper.checkAuth(response)).toBe(false);
      expect(response.status).toBe(401);
      expect(response.statusMessage).toBe("Invalid username or password");
      await UsersHelper.ensureNotInDb(username);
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
        "admin**#((@(*@*",
        "Username can contain only: letters, hieroglyphs, numbers, underscore, dash, @ and dot",
      ],
      [
        "long",
        "a".repeat(MAX_USERNAME_LENGTH + 1),
        `Max username length is ${MAX_USERNAME_LENGTH}`,
      ],
    ])(
      "should not log in with %s username",
      async (_name, username, statusMessage) => {
        const credentials = {
          password: ApiHelper.generate(),
          username,
        };

        const response = await logInUser(credentials);

        expect(ApiHelper.checkAuth(response)).toBe(false);
        expect(response.status).toBe(422);
        expect(response.statusMessage).toBe(statusMessage);
      },
    );
  });

  describe("password", () => {
    it("should log in with password at max length boundary", async () => {
      const credentials = {
        password: "a".repeat(MAX_PASSWORD_LENGTH),
        username: ApiHelper.generate(),
      };
      await UsersHelper.register(credentials);

      const response = await logInUser(credentials);

      expect(ApiHelper.checkAuth(response)).toBe(true);
      expect(response.status).toBe(200);
    });

    it("should not log in with incorrect password", async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      await UsersHelper.register(credentials);

      const response = await logInUser({
        password: ApiHelper.generate(),
        username: credentials.username,
      });

      expect(ApiHelper.checkAuth(response)).toBe(false);
      expect(response.status).toBe(401);
      expect(response.statusMessage).toBe("Invalid username or password");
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
      "should not log in with %s password",
      async (_name, password, statusMessage) => {
        const credentials = {
          password,
          username: ApiHelper.generate(),
        };

        const response = await logInUser(credentials);

        expect(ApiHelper.checkAuth(response)).toBe(false);
        expect(response.status).toBe(422);
        expect(response.statusMessage).toBe(statusMessage);
      },
    );
  });

  describe("combined", () => {
    it("should log in an existing user", async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      const registered = await UsersHelper.register(credentials);

      const response = await logInUser(credentials);

      expect(ApiHelper.checkAuth(response)).toBe(true);
      expect(response.status).toBe(200);
      const body: UsersAuthLogInResponse = await response.json();
      expect(body).toStrictEqual({
        groups: [],
        id: registered.user.id,
        username: credentials.username,
      });
    });

    it("should log in twice with the same credentials", async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      await UsersHelper.register(credentials);

      const firstResponse = await logInUser(credentials);
      const secondResponse = await logInUser(credentials);

      expect(ApiHelper.checkAuth(firstResponse)).toBe(true);
      expect(firstResponse.status).toBe(200);
      expect(ApiHelper.checkAuth(secondResponse)).toBe(true);
      expect(secondResponse.status).toBe(200);
    });

    it("should not change user data in database on log in", async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      await UsersHelper.register(credentials);
      const userBefore = await UsersHelper.getByUsernameFromDb(
        credentials.username,
      );

      const response = await logInUser(credentials);

      expect(response.status).toBe(200);
      const userAfter = await UsersHelper.getByUsernameFromDb(
        credentials.username,
      );
      expect(userAfter).toStrictEqual(userBefore);
      UsersHelper.expectToMatch(credentials, userAfter);
    });
  });

  describe("other", () => {
    it("should not log in with empty body", async () => {
      const response = await logInUser("");
      expect(ApiHelper.checkAuth(response)).toBe(false);
      expect(response.status).toBe(422);
    });

    it("should not log in with unexpected property", async () => {
      const response = await logInUser({
        password: ApiHelper.generate(),
        unexpectedProperty: "unexpected",
        username: ApiHelper.generate(),
      });

      expect(ApiHelper.checkAuth(response)).toBe(false);
      expect(response.status).toBe(422);
      expect(response.statusMessage).toBe(
        'Unrecognized key: "unexpectedProperty"',
      );
    });

    it("should not log in with server-generated fields", async () => {
      const response = await logInUser({
        createdAt: new Date().toISOString(),
        id: "test-id",
        password: ApiHelper.generate(),
        updatedAt: new Date().toISOString(),
        username: ApiHelper.generate(),
      });

      expect(ApiHelper.checkAuth(response)).toBe(false);
      expect(response.status).toBe(422);
      expect(response.statusMessage).toBe(
        'Unrecognized keys: "createdAt", "id", "updatedAt"',
      );
    });

    it("should not log in with incorrect body type", async () => {
      const response = await logInUser(123);
      expect(ApiHelper.checkAuth(response)).toBe(false);
      expect(response.status).toBe(422);
      expect(response.statusMessage).toBe(
        "Invalid input: expected object, received number",
      );
    });
  });
});
