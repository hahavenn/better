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

describe(`${SPACES_ENDPOINTS.GET_FULL.name} (notes settings)`, () => {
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

  describe("progressBar", () => {
    it("should return settings matching the settings row in db", async () => {
      const settingsToCreate = SpacesNotesSettingsHelper.createBaseData({
        progressBar: true,
      });

      const toCreate = SpacesHelper.notes.createBaseData(userId, {
        settings: settingsToCreate,
      });

      const createResult = await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      const spaceId = createResult.data.success[0]?.id;
      if (!spaceId) {
        throw new Error("SpaceId not defined");
      }

      const { space } = await SpacesHelper.getById(Cookie, spaceId);

      const settingsFromDb =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      SpacesNotesSettingsHelper.expectToMatch(settingsToCreate, space.settings);
      SpacesNotesSettingsHelper.expectToMatch(settingsToCreate, settingsFromDb);
    });
  });

  describe("combined", () => {
    it("should return settings matching the settings row in db", async () => {
      const settingsToCreate = SpacesNotesSettingsHelper.createBaseData({
        deleteNoteItemsWithoutConfirm: false,
        deleteNotesWithoutConfirm: true,
      });

      const toCreate = SpacesHelper.notes.createBaseData(userId, {
        settings: settingsToCreate,
      });

      const createResult = await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      const spaceId = createResult.data.success[0]?.id;
      if (!spaceId) {
        throw new Error("SpaceId not defined");
      }

      const { space } = await SpacesHelper.getById(Cookie, spaceId);

      const settingsFromDb =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      SpacesNotesSettingsHelper.expectToMatch(settingsToCreate, space.settings);
      SpacesNotesSettingsHelper.expectToMatch(settingsToCreate, settingsFromDb);
    });
  });
});
