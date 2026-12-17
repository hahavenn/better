/**
 * Administrative membership authorization and session freshness.
 *
 * @module-tag admin
 */
import { and, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import {
  ADMIN_ENDPOINTS,
  USER_GROUP_IDS,
} from "~~/shared/constants/userGroups.js";
import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import GroupsHelper from "~~/tests/helpers/userGroups/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

import { groupsTable } from "~~/server/db/schemas/groups.js";
import { userGroupsTable } from "~~/server/db/schemas/userGroups.js";

import db from "~~/server/db/index.js";

async function account() {
  const credentials = {
    username: ApiHelper.generate(),
    password: ApiHelper.generate(),
  };
  return {
    ...(await UsersHelper.register(credentials)),
    credentials,
  };
}
const access = (Cookie?: string) =>
  ApiHelper.fetch(ADMIN_ENDPOINTS.ACCESS, {
    headers: Cookie
      ? {
          Cookie,
        }
      : {},
  });

describe(ADMIN_ENDPOINTS.ACCESS, () => {
  describe("groups", () => {
    it("denies display-name impersonation and ordinary memberships, then honors grants and revocation with the same cookie", async () => {
      const owner = await account();
      expect(owner.user.groups).toEqual([]);
      const fake = await GroupsHelper.create("Administrators");
      await GroupsHelper.add(owner.user.id, fake.id);
      expect((await access(owner.Cookie)).status).toBe(403);
      await GroupsHelper.add(owner.user.id, USER_GROUP_IDS.ADMIN);
      const granted = await access(owner.Cookie);
      expect(granted.status).toBe(204);
      expect(await granted.text()).toBe("");
      expect(granted.headers.get("cache-control")).toBe("private, no-store");
      const read = await ApiHelper.fetch("/api/_auth/session", {
        headers: {
          Cookie: owner.Cookie,
        },
      });
      expect(
        (await read.json()).user.groups.toSorted((a: string, b: string) =>
          a.localeCompare(b),
        ),
      ).toEqual(
        [
          fake.id,
          USER_GROUP_IDS.ADMIN,
        ].toSorted((a: string, b: string) => a.localeCompare(b)),
      );
      const loggedIn = await UsersHelper.logIn(owner.credentials);
      expect(
        loggedIn.user.groups.toSorted((a: string, b: string) =>
          a.localeCompare(b),
        ),
      ).toEqual(
        [
          fake.id,
          USER_GROUP_IDS.ADMIN,
        ].toSorted((a: string, b: string) => a.localeCompare(b)),
      );
      await GroupsHelper.remove(owner.user.id, USER_GROUP_IDS.ADMIN);
      expect((await access(loggedIn.Cookie)).status).toBe(403);
      expect((await access(owner.Cookie)).status).toBe(403);
    });
    it("enforces unique memberships, foreign keys and restricted group deletion", async () => {
      const owner = await account();
      const group = await GroupsHelper.create("Constraints");
      await Promise.all([
        GroupsHelper.add(owner.user.id, group.id),
        GroupsHelper.add(owner.user.id, group.id),
      ]);
      expect(
        await db
          .select()
          .from(userGroupsTable)
          .where(eq(userGroupsTable.userId, owner.user.id)),
      ).toHaveLength(1);
      await expect(
        db.insert(userGroupsTable).values({
          groupId: group.id,
          userId: owner.user.id,
        }),
      ).rejects.toMatchObject({
        cause: {
          code: "23505",
        },
      });
      await expect(
        db.insert(userGroupsTable).values({
          groupId: "00000000-0000-4000-8000-000000000000",
          userId: owner.user.id,
        }),
      ).rejects.toMatchObject({
        cause: {
          code: "23503",
        },
      });
      await expect(
        db.delete(groupsTable).where(eq(groupsTable.id, group.id)),
      ).rejects.toMatchObject({
        cause: {
          code: "23503",
        },
      });
    });
  });
  describe("auth", () => {
    it("rejects anonymous requests and injected groups in credentials", async () => {
      expect((await access()).status).toBe(401);
      await Promise.all(
        [
          USERS_ENDPOINTS.AUTH.REGISTER,
          USERS_ENDPOINTS.AUTH.LOG_IN,
        ].map(async (endpoint) => {
          const response = await ApiHelper.fetch(endpoint, {
            method: "POST",
            body: JSON.stringify({
              username: ApiHelper.generate(),
              password: "password",
              groups: [
                USER_GROUP_IDS.ADMIN,
              ],
            }),
          });
          expect(response.status).toBe(422);
        }),
      );
    });
  });
  describe("combined", () => {
    it("keeps groups through password and username changes, and removes only the deleted account's links", {
      tags: [
        "settings",
        "auth",
      ],
    }, async () => {
      const first = await account();
      const second = await account();
      await GroupsHelper.add(first.user.id, USER_GROUP_IDS.ADMIN);
      await GroupsHelper.add(second.user.id, USER_GROUP_IDS.ADMIN);
      const username = ApiHelper.generate();
      const renamed = await ApiHelper.fetch(USERS_ENDPOINTS.ME.USERNAME, {
        method: "PATCH",
        headers: {
          Cookie: first.Cookie,
        },
        body: JSON.stringify({
          username,
          password: first.credentials.password,
        }),
      });
      expect(renamed.status).toBe(200);
      expect((await renamed.json()).groups).toEqual([
        USER_GROUP_IDS.ADMIN,
      ]);
      const cookie = renamed.headers.getSetCookie().join("; ");
      const password = ApiHelper.generate();
      const changed = await ApiHelper.fetch(USERS_ENDPOINTS.ME.PASSWORD, {
        method: "PATCH",
        headers: {
          Cookie: cookie,
        },
        body: JSON.stringify({
          currentPassword: first.credentials.password,
          password,
        }),
      });
      expect(changed.status).toBe(200);
      expect((await changed.json()).groups).toEqual([
        USER_GROUP_IDS.ADMIN,
      ]);
      const currentCookie = changed.headers.getSetCookie().join("; ");
      expect((await access(currentCookie)).status).toBe(204);
      const removed = await ApiHelper.fetch(USERS_ENDPOINTS.ME.DELETE, {
        method: "DELETE",
        headers: {
          Cookie: currentCookie,
        },
        body: JSON.stringify({
          username,
          password,
        }),
      });
      expect(removed.status).toBe(204);
      expect(
        await db
          .select()
          .from(userGroupsTable)
          .where(eq(userGroupsTable.userId, first.user.id)),
      ).toEqual([]);
      expect(
        await db
          .select()
          .from(userGroupsTable)
          .where(
            and(
              eq(userGroupsTable.userId, second.user.id),
              eq(userGroupsTable.groupId, USER_GROUP_IDS.ADMIN),
            ),
          ),
      ).toHaveLength(1);
    });
  });
});
