/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, it } from "vitest";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import SpacesNotesSettingsHelper from "~~/tests/helpers/spaces/settings/notes/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(`${SPACES_ENDPOINTS.DELETE.name} (notes settings)`, () => {
  let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];
  let userId: Awaited<ReturnType<typeof UsersHelper.register>>["user"]["id"];

  beforeAll(async () => {
    const { Cookie: c, user } = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });

    Cookie = c;
    userId = user.id;
  });

  describe("auth", () => {
    it("should keep notes settings row when deletion fails", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      const settingsBefore =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      expect(settingsBefore).not.toBeNull();

      const response = await SpacesHelper.delete(spaceId, foreignCookie);

      expect(response.status).toBe(404);
      expect(response.statusMessage).toBe("Space not found");
      await expect(
        SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId),
      ).resolves.toStrictEqual(settingsBefore);
    });
  });

  describe("other", () => {
    it("should cascade notes settings when deleting the space", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await SpacesHelper.delete(spaceId, Cookie);

      expect(response.status).toBe(204);
      await SpacesNotesSettingsHelper.ensureNotInDb(spaceId);
    });
  });
});
