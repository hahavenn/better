/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { describe, expect, it } from "vitest";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(USERS_ENDPOINTS.ME.VERIFY_PASSWORD, () => {
  async function verify(password: unknown, Cookie?: string) {
    return await ApiHelper.fetch(USERS_ENDPOINTS.ME.VERIFY_PASSWORD, {
      body: JSON.stringify({
        password,
      }),
      ...(Cookie
        ? {
            headers: {
              Cookie,
            },
          }
        : {}),
      method: "POST",
    });
  }

  describe("password", () => {
    it("should verify the current password", async () => {
      const password = ApiHelper.generate();
      const registered = await UsersHelper.register({
        password,
        username: ApiHelper.generate(),
      });

      const response = await verify(password, registered.Cookie);
      expect(response.status).toBe(204);
      await expect(response.text()).resolves.toBe("");
    });

    it("should reject an incorrect password without ending the session", async () => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await verify("wrong-password", registered.Cookie);
      expect(response.status).toBe(403);
      expect(response.headers.getSetCookie()).toHaveLength(0);
    });

    it.each([
      undefined,
      "",
    ])("should reject invalid password %s", async (password) => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      const response = await verify(password, registered.Cookie);
      expect(response.status).toBe(422);
    });
  });

  describe("auth", () => {
    it("should require authorization", async () => {
      expect((await verify("password")).status).toBe(401);
    });
  });
});
