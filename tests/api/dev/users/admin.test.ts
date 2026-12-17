/**
 * Development administrator assignment by username or UUID.
 *
 * @module-tag admin
 */
import { describe, expect, it } from "vitest";

import {
  ADMIN_ENDPOINTS,
  USER_GROUP_IDS,
} from "~~/shared/constants/userGroups.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import GroupsHelper from "~~/tests/helpers/userGroups/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

const ENDPOINT = "/api/dev/users/admin";
const grant = (body: unknown) =>
  ApiHelper.fetch(ENDPOINT, {
    method: "POST",
    body: JSON.stringify(body),
  });
describe(ENDPOINT, () => {
  describe("other", () => {
    it("grants by username and UUID idempotently, preserving other memberships and the existing cookie", async () => {
      const { Cookie, user } = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      const other = await GroupsHelper.create("Another group");
      await GroupsHelper.add(user.id, other.id);
      const byUsername = await grant({
        username: user.username,
      });
      expect(byUsername.status).toBe(200);
      expect(await byUsername.json()).toEqual({
        groupId: USER_GROUP_IDS.ADMIN,
        userId: user.id,
      });
      expect(byUsername.headers.get("cache-control")).toBe("private, no-store");
      const byId = await grant({
        userId: user.id,
      });
      expect(byId.status).toBe(200);
      expect(await byId.json()).toEqual({
        groupId: USER_GROUP_IDS.ADMIN,
        userId: user.id,
      });
      const access = await ApiHelper.fetch(ADMIN_ENDPOINTS.ACCESS, {
        headers: {
          Cookie,
        },
      });
      expect(access.status).toBe(204);
      const session = await ApiHelper.fetch("/api/_auth/session", {
        headers: {
          Cookie,
        },
      });
      expect((await session.json()).user.groups).toEqual(
        expect.arrayContaining([
          other.id,
          USER_GROUP_IDS.ADMIN,
        ]),
      );
    });
    it.each([
      {
        username: "missing_account_for_admin",
      },
      {
        userId: "00000000-0000-4000-8000-000000000000",
      },
    ])("returns 404 for unknown accounts", async (body) => {
      expect((await grant(body)).status).toBe(404);
    });
    it.each([
      {},
      {
        username: "user",
        userId: USER_GROUP_IDS.ADMIN,
      },
      {
        userId: "bad",
      },
    ])("returns 422 for invalid selectors", async (body) => {
      expect((await grant(body)).status).toBe(422);
    });
  });
});
