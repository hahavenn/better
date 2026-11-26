/**
 * Private profile reads.
 *
 * @module-tag profile
 */
import { describe, expect, it } from "vitest";

import { DEFAULT_PROFILE } from "~~/shared/constants/profile.js";
import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UserProfilesHelper from "~~/tests/helpers/userProfiles/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe("GET own profile", () => {
  describe("auth", () => {
    it("rejects anonymous access", async () => {
      expect(
        (
          await ApiHelper.fetch(USERS_ENDPOINTS.ME.PROFILE, {
            method: "GET",
          })
        ).status,
      ).toBe(401);
    });
    it("returns only the current owner's data", async () => {
      const first = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      const second = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      const data = UserProfilesHelper.createBaseData();
      await UserProfilesHelper.update(first.Cookie, data);
      await expect(UserProfilesHelper.get(first.Cookie)).resolves.toEqual(data);
      await expect(UserProfilesHelper.get(second.Cookie)).resolves.toEqual(
        DEFAULT_PROFILE,
      );
    });
  });
  describe("other", () => {
    it("returns all default keys without creating a row or exposing metadata", async () => {
      const registered = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      await expect(UserProfilesHelper.get(registered.Cookie)).resolves.toEqual(
        DEFAULT_PROFILE,
      );
      await expect(
        UserProfilesHelper.getByUserIdFromDb(registered.user.id),
      ).resolves.toBeUndefined();
    });
    it("hides legacy blank values without changing unrelated stored data on read", async () => {
      const registered = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      const data = UserProfilesHelper.createBaseData({
        emails: [
          {
            label: "Label only",
            value: "",
          },
          {
            label: null,
            value: "retained",
          },
        ],
        phones: [
          {
            label: null,
            value: "\n ",
          },
        ],
        links: [],
      });
      await UserProfilesHelper.createInDb(registered.user.id, data);
      await expect(UserProfilesHelper.get(registered.Cookie)).resolves.toEqual({
        ...data,
        emails: [
          {
            label: null,
            value: "retained",
          },
        ],
        phones: [],
      });
      expect(
        (await UserProfilesHelper.getByUserIdFromDb(registered.user.id))
          ?.emails,
      ).toHaveLength(2);
    });
  });
});
