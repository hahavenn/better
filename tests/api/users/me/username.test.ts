/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { describe, expect, it } from "vitest";

import type { UsersMeUpdateResponse } from "~~/shared/apiResponses/users/me/update.js";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(USERS_ENDPOINTS.ME.USERNAME, () => {
  async function update(body: unknown, Cookie?: string) {
    return await ApiHelper.fetch(USERS_ENDPOINTS.ME.USERNAME, {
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

  describe("username", () => {
    it("should update username, timestamp, session version and current cookie", {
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
      const username = `@.${ApiHelper.generate()}`;

      const response = await update(
        {
          password: credentials.password,
          username,
        },
        registered.Cookie,
      );
      expect(response.status).toBe(200);
      const body = (await response.json()) as UsersMeUpdateResponse;
      expect(body).toStrictEqual({
        groups: [],
        id: registered.user.id,
        username,
      });
      const after = await UsersHelper.getByUsernameFromDb(username);
      expect(after.updatedAt >= before.updatedAt).toBe(true);
      expect(after.sessionVersion).toBe(before.sessionVersion + 1);

      const refreshedCookie = response.headers.getSetCookie().join("; ");
      expect(refreshedCookie).toContain("nuxt-auth-session=");
      expect(
        (
          await ApiHelper.fetch(USERS_ENDPOINTS.ME.VERIFY_PASSWORD, {
            body: JSON.stringify({
              password: credentials.password,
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
              password: credentials.password,
            }),
            headers: {
              Cookie: registered.Cookie,
            },
            method: "POST",
          })
        ).status,
      ).toBe(401);
    });

    it("should reject an unchanged username", async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      const registered = await UsersHelper.register(credentials);
      expect((await update(credentials, registered.Cookie)).status).toBe(409);
    });

    it("should allow a case-only username change", async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: `a${ApiHelper.generate()}`,
      };
      const registered = await UsersHelper.register(credentials);
      expect(
        (
          await update(
            {
              password: credentials.password,
              username: credentials.username.toUpperCase(),
            },
            registered.Cookie,
          )
        ).status,
      ).toBe(200);
    });

    it("should reject an already used username", async () => {
      const first = {
        password: ApiHelper.generate(),
        username: `@.${ApiHelper.generate()}`,
      };
      const second = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      await UsersHelper.register(first);
      const registered = await UsersHelper.register(second);
      expect(
        (
          await update(
            {
              password: second.password,
              username: first.username,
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
            password: "password",
            username: "new",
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
              password: "wrong",
              username: ApiHelper.generate(),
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
              password: "password",
              username: "bad name",
            },
            registered.Cookie,
          )
        ).status,
      ).toBe(422);
      expect(
        (
          await update(
            {
              extra: true,
              password: "password",
              username: "valid",
            },
            registered.Cookie,
          )
        ).status,
      ).toBe(422);
    });
  });
});
