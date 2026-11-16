/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { describe, expect, it } from "vitest";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(USERS_ENDPOINTS.ME.PASSWORD, () => {
  async function update(body: unknown, Cookie?: string) {
    return await ApiHelper.fetch(USERS_ENDPOINTS.ME.PASSWORD, {
      body: JSON.stringify(body),
      ...(Cookie
        ? {
            headers: {
              Cookie,
            },
          }
        : {}),
      method: "PATCH",
    });
  }

  describe("password", () => {
    it("should update password, timestamp, version and preserve the current session", {
      tags: [
        "auth",
      ],
    }, async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      const registered = await UsersHelper.register(credentials);
      const before = await UsersHelper.getByUsernameFromDb(
        credentials.username,
      );
      const password = ApiHelper.generate();

      const response = await update(
        {
          currentPassword: credentials.password,
          password,
        },
        registered.Cookie,
      );
      expect(response.status).toBe(200);
      const after = await UsersHelper.getByUsernameFromDb(credentials.username);
      expect(after.password).not.toBe(before.password);
      expect(after.updatedAt >= before.updatedAt).toBe(true);
      expect(after.sessionVersion).toBe(before.sessionVersion + 1);

      const refreshedCookie = response.headers.getSetCookie().join("; ");
      expect(
        (
          await ApiHelper.fetch(USERS_ENDPOINTS.ME.VERIFY_PASSWORD, {
            body: JSON.stringify({
              password,
            }),
            headers: {
              Cookie: refreshedCookie,
            },
            method: "POST",
          })
        ).status,
      ).toBe(204);
      expect(
        (
          await ApiHelper.fetch(USERS_ENDPOINTS.ME.VERIFY_PASSWORD, {
            body: JSON.stringify({
              password,
            }),
            headers: {
              Cookie: registered.Cookie,
            },
            method: "POST",
          })
        ).status,
      ).toBe(401);
      expect(
        (
          await UsersHelper.logIn({
            password,
            username: credentials.username,
          })
        ).status,
      ).toBe(200);
    });

    it("should reject the same new password", async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      const registered = await UsersHelper.register(credentials);
      expect(
        (
          await update(
            {
              currentPassword: credentials.password,
              password: credentials.password,
            },
            registered.Cookie,
          )
        ).status,
      ).toBe(409);
    });
  });

  describe("auth", () => {
    it("should require authorization and the correct current password", async () => {
      expect(
        (
          await update({
            currentPassword: "old",
            password: "new",
          })
        ).status,
      ).toBe(401);
      const registered = await UsersHelper.register({
        password: "password",
        username: ApiHelper.generate(),
      });
      expect(
        (
          await update(
            {
              currentPassword: "wrong",
              password: "new",
            },
            registered.Cookie,
          )
        ).status,
      ).toBe(403);
    });
  });

  describe("other", () => {
    it("should reject invalid and unexpected fields", async () => {
      const registered = await UsersHelper.register({
        password: "password",
        username: ApiHelper.generate(),
      });
      expect(
        (
          await update(
            {
              currentPassword: "password",
              password: "",
            },
            registered.Cookie,
          )
        ).status,
      ).toBe(422);
      expect(
        (
          await update(
            {
              currentPassword: "password",
              extra: true,
              password: "new",
            },
            registered.Cookie,
          )
        ).status,
      ).toBe(422);
    });
  });
});
