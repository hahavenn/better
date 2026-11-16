/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { describe, expect, it } from "vitest";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(USERS_ENDPOINTS.ME.DELETE, () => {
  async function deleteAccount(
    credentials: unknown,
    Cookie?: string,
  ): Promise<Response> {
    return await ApiHelper.fetch(USERS_ENDPOINTS.ME.DELETE, {
      body: JSON.stringify(credentials),
      ...(Cookie
        ? {
            headers: {
              Cookie,
            },
          }
        : {}),
      method: "DELETE",
    });
  }

  describe("auth", () => {
    it("should require authorization", async () => {
      const response = await deleteAccount({
        password: "password",
        username: "username",
      });

      expect(response.status).toBe(401);
    });

    it("should reject an incorrect username without ending the session", {
      tags: [
        "auth",
      ],
    }, async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      const registered = await UsersHelper.register(credentials);

      const response = await deleteAccount(
        {
          ...credentials,
          username: ApiHelper.generate(),
        },
        registered.Cookie,
      );

      expect(response.status).toBe(403);
      expect(response.statusText).toBe("Invalid username or password");
      expect(response.headers.getSetCookie()).toHaveLength(0);
      await expect(
        UsersHelper.getByUsernameFromDb(credentials.username),
      ).resolves.toBeDefined();
    });

    it("should reject an incorrect password without ending the session", {
      tags: [
        "auth",
      ],
    }, async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      const registered = await UsersHelper.register(credentials);

      const response = await deleteAccount(
        {
          ...credentials,
          password: "wrong-password",
        },
        registered.Cookie,
      );

      expect(response.status).toBe(403);
      expect(response.statusText).toBe("Invalid username or password");
      expect(response.headers.getSetCookie()).toHaveLength(0);
      await expect(
        UsersHelper.getByUsernameFromDb(credentials.username),
      ).resolves.toBeDefined();
    });
  });

  describe("other", () => {
    it("should reject invalid credentials", async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      const registered = await UsersHelper.register(credentials);

      const response = await deleteAccount({}, registered.Cookie);

      expect(response.status).toBe(422);
    });

    it("should reject unexpected credential properties", async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      const registered = await UsersHelper.register(credentials);

      const response = await deleteAccount(
        {
          ...credentials,
          userId: registered.user.id,
        },
        registered.Cookie,
      );

      expect(response.status).toBe(422);
      await expect(
        UsersHelper.getByUsernameFromDb(credentials.username),
      ).resolves.toBeDefined();
    });

    it("should delete the account, settings and current session", {
      tags: [
        "auth",
      ],
    }, async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      const registered = await UsersHelper.register(credentials);

      const response = await deleteAccount(credentials, registered.Cookie);

      expect(response.status).toBe(204);
      expect(response.headers.getSetCookie()).not.toHaveLength(0);
      await UsersHelper.ensureNotInDb(credentials.username);
      await UserSettingsHelper.ensureNotInDb(registered.user.id);
    });

    it("should invalidate another existing session after deletion", {
      tags: [
        "auth",
      ],
    }, async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      const registered = await UsersHelper.register(credentials);
      const secondSession = await UsersHelper.logIn(credentials);

      expect((await deleteAccount(credentials, registered.Cookie)).status).toBe(
        204,
      );

      const protectedResponse = await ApiHelper.fetch(
        USERS_ENDPOINTS.ME.VERIFY_PASSWORD,
        {
          body: JSON.stringify({
            password: credentials.password,
          }),
          headers: {
            Cookie: secondSession.Cookie,
          },
          method: "POST",
        },
      );

      expect(protectedResponse.status).toBe(401);
      expect(protectedResponse.headers.getSetCookie()).not.toHaveLength(0);
    });
  });
});
