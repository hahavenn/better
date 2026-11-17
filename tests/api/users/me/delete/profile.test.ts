/**
 * Account-owned profile deletion.
 *
 * @module-tag profile
 * @module-tag settings
 */
import { expect, it } from "vitest";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UserProfilesHelper from "~~/tests/helpers/userProfiles/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

it("cascades the deleted account's profile while preserving another owner", async () => {
  const credentials = {
    username: ApiHelper.generate(),
    password: ApiHelper.generate(),
  };
  const owner = await UsersHelper.register(credentials);
  const other = await UsersHelper.register({
    username: ApiHelper.generate(),
    password: ApiHelper.generate(),
  });
  await UserProfilesHelper.update(
    owner.Cookie,
    UserProfilesHelper.createBaseData(),
  );
  await UserProfilesHelper.update(
    other.Cookie,
    UserProfilesHelper.createBaseData(),
  );
  const response = await ApiHelper.fetch(USERS_ENDPOINTS.ME.DELETE, {
    method: "DELETE",
    headers: {
      Cookie: owner.Cookie,
    },
    body: JSON.stringify(credentials),
  });
  expect(response.status).toBe(204);
  await expect(
    UserProfilesHelper.getByUserIdFromDb(owner.user.id),
  ).resolves.toBeUndefined();
  await expect(
    UserProfilesHelper.getByUserIdFromDb(other.user.id),
  ).resolves.toBeDefined();
});
