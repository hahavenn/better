/**
 * Complete atomic profile updates.
 *
 * @module-tag profile
 */
import { describe, expect, it } from "vitest";

import { DEFAULT_PROFILE } from "~~/shared/constants/profile.js";
import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";
import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UserProfilesHelper from "~~/tests/helpers/userProfiles/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe("PATCH own profile", () => {
  describe("createdAt & updatedAt", () => {
    it("upserts one row and preserves creation time across complete replacements", async () => {
      const registered = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      await UserProfilesHelper.update(
        registered.Cookie,
        UserProfilesHelper.createBaseData(),
      );
      const before = await UserProfilesHelper.getByUserIdFromDb(
        registered.user.id,
      );
      const data = UserProfilesHelper.createBaseData({
        fullname: "Changed",
        gender: "male",
        emails: [],
      });
      expect(await UserProfilesHelper.update(registered.Cookie, data)).toEqual(
        data,
      );
      const after = await UserProfilesHelper.getByUserIdFromDb(
        registered.user.id,
      );
      expect(after).toMatchObject({
        ...data,
        userId: registered.user.id,
        createdAt: before?.createdAt,
      });
      expect(after?.createdAt).toMatch(ISO_DATETIME_REGEX);
      expect(after?.updatedAt).toMatch(ISO_DATETIME_REGEX);
      expect(
        after?.updatedAt &&
          before?.updatedAt &&
          after.updatedAt >= before.updatedAt,
      ).toBe(true);
    });
  });
  describe("auth", () => {
    it("requires authentication", async () => {
      expect(
        (
          await ApiHelper.fetch(USERS_ENDPOINTS.ME.PROFILE, {
            method: "PATCH",
            body: JSON.stringify(DEFAULT_PROFILE),
          })
        ).status,
      ).toBe(401);
    });
    it("rejects a supplied owner and cannot alter another account", async () => {
      const owner = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      const other = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      const response = await ApiHelper.fetch(USERS_ENDPOINTS.ME.PROFILE, {
        method: "PATCH",
        headers: {
          Cookie: owner.Cookie,
        },
        body: JSON.stringify({
          ...DEFAULT_PROFILE,
          userId: other.user.id,
        }),
      });
      expect(response.status).toBe(422);
      await expect(
        UserProfilesHelper.getByUserIdFromDb(other.user.id),
      ).resolves.toBeUndefined();
    });
  });
  describe("combined", () => {
    it("accepts arbitrary long values and discards blank/label-only rows in the database", async () => {
      const registered = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      const entries = [
        {
          label: "Label only",
          value: "",
        },
        {
          label: null,
          value: " \t ",
        },
        {
          label: " Retained ",
          value: ` ${"arbitrary".repeat(600)} `,
        },
      ];
      const data = UserProfilesHelper.createBaseData({
        emails: entries,
        links: entries,
        phones: entries,
      });
      const canonical = await UserProfilesHelper.update(
        registered.Cookie,
        data,
      );
      const retained = [
        {
          label: "Retained",
          value: "arbitrary".repeat(600),
        },
      ];
      expect(canonical).toEqual({
        ...data,
        emails: retained,
        links: retained,
        phones: retained,
      });
      await expect(
        UserProfilesHelper.getByUserIdFromDb(registered.user.id),
      ).resolves.toMatchObject(canonical);
    });

    it("clears all optional values and entry lists together", async () => {
      const registered = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      await UserProfilesHelper.update(
        registered.Cookie,
        UserProfilesHelper.createBaseData(),
      );
      await expect(
        UserProfilesHelper.update(
          registered.Cookie,
          structuredClone(DEFAULT_PROFILE),
        ),
      ).resolves.toEqual(DEFAULT_PROFILE);
      await expect(UserProfilesHelper.get(registered.Cookie)).resolves.toEqual(
        DEFAULT_PROFILE,
      );
    });
  });
  describe("other", () => {
    it.each([
      {},
      {
        ...DEFAULT_PROFILE,
        birthDate: "2001-02-29",
      },
      {
        ...DEFAULT_PROFILE,
        gender: "other",
      },
      {
        ...DEFAULT_PROFILE,
        phones: Array.from(
          {
            length: 11,
          },
          () => ({
            label: null,
            value: "x",
          }),
        ),
      },
    ])("rejects invalid updates atomically: %j", async (body) => {
      const registered = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      const original = UserProfilesHelper.createBaseData();
      await UserProfilesHelper.update(registered.Cookie, original);
      const response = await ApiHelper.fetch(USERS_ENDPOINTS.ME.PROFILE, {
        method: "PATCH",
        headers: {
          Cookie: registered.Cookie,
        },
        body: JSON.stringify(body),
      });
      expect(response.status).toBe(422);
      await expect(UserProfilesHelper.get(registered.Cookie)).resolves.toEqual(
        original,
      );
    });
  });
});
