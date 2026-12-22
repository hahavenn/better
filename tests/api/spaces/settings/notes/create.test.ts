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

describe(`${SPACES_ENDPOINTS.CREATE} (notes settings)`, () => {
  let user: Awaited<ReturnType<typeof UsersHelper.register>>["user"];
  let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];

  beforeAll(async () => {
    const { Cookie: c, user: u } = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });

    user = u;
    Cookie = c;
  });

  describe("defaultExpanded", () => {
    it("should create notes settings row with provided defaultExpanded", async ({
      expect,
    }) => {
      const settingsToCreate = SpacesNotesSettingsHelper.createBaseData({
        defaultExpanded: false,
      });

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
        settings: settingsToCreate,
      });

      const { data } = await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(data.failed.length).toBe(0);

      const spaceId = data.success[0]?.id;
      if (!spaceId) {
        throw new Error("SpaceId not defined");
      }

      const settings =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      SpacesNotesSettingsHelper.expectToMatch(settingsToCreate, settings);
    });

    it("shouldn't create space with incorrect defaultExpanded", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        settings: {
          progressBar: true,
          defaultExpanded: "_incorrect_type",
        },
      };

      const response = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        "Space defaultExpanded must be boolean",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("deleteNoteItemsWithoutConfirm", () => {
    it("should create notes settings row with provided deleteNoteItemsWithoutConfirm", async ({
      expect,
    }) => {
      const settingsToCreate = SpacesNotesSettingsHelper.createBaseData({
        deleteNoteItemsWithoutConfirm: true,
      });

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
        settings: settingsToCreate,
      });

      const { data } = await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(data.failed.length).toBe(0);

      const spaceId = data.success[0]?.id;
      if (!spaceId) {
        throw new Error("SpaceId not defined");
      }

      const settings =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      SpacesNotesSettingsHelper.expectToMatch(settingsToCreate, settings);
    });

    it("shouldn't create space with incorrect deleteNoteItemsWithoutConfirm", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        settings: {
          defaultExpanded: true,
          deleteNoteItemsWithoutConfirm: "_incorrect_type",
          deleteNotesWithoutConfirm: false,
          progressBar: true,
        },
      };

      const response = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        "Space deleteNoteItemsWithoutConfirm must be boolean",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("deleteNotesWithoutConfirm", () => {
    it("should create notes settings row with provided deleteNotesWithoutConfirm", async ({
      expect,
    }) => {
      const settingsToCreate = SpacesNotesSettingsHelper.createBaseData({
        deleteNotesWithoutConfirm: true,
      });

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
        settings: settingsToCreate,
      });

      const { data } = await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(data.failed.length).toBe(0);

      const spaceId = data.success[0]?.id;
      if (!spaceId) {
        throw new Error("SpaceId not defined");
      }

      const settings =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      SpacesNotesSettingsHelper.expectToMatch(settingsToCreate, settings);
    });

    it("shouldn't create space with incorrect deleteNotesWithoutConfirm", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        settings: {
          defaultExpanded: true,
          deleteNoteItemsWithoutConfirm: false,
          deleteNotesWithoutConfirm: "_incorrect_type",
          progressBar: true,
        },
      };

      const response = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        "Space deleteNotesWithoutConfirm must be boolean",
      );

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("progressBar", () => {
    it("should create notes settings row with provided progressBar", async ({
      expect,
    }) => {
      const settingsToCreate = SpacesNotesSettingsHelper.createBaseData({
        progressBar: true,
      });

      const toCreate = SpacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
        settings: settingsToCreate,
      });

      const { data } = await SpacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      expect(data.failed.length).toBe(0);

      const spaceId = data.success[0]?.id;
      if (!spaceId) {
        throw new Error("SpaceId not defined");
      }

      const settings =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      SpacesNotesSettingsHelper.expectToMatch(settingsToCreate, settings);
    });

    it("shouldn't create space with incorrect progressBar", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        settings: {
          defaultExpanded: true,
          deleteNoteItemsWithoutConfirm: false,
          deleteNotesWithoutConfirm: false,
          progressBar: "_incorrect_type",
        },
      };

      const response = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Space progressBar must be boolean");

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("other", () => {
    it("shouldn't create notes space with null settings", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...SpacesHelper.notes.createBaseData(user.id, {
          name,
        }),
        settings: null,
      };

      const response = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
        body: JSON.stringify([
          toCreate,
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      });

      expect(response.status).toBe(400);

      await SpacesHelper.ensureNotInDb({
        name,
      });
    });
  });
});
