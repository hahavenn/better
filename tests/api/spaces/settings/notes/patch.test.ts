/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, it } from "vitest";

import type { NotesSettings } from "~~/shared/types/spaces/settings/notes.js";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import SpacesNotesSettingsHelper from "~~/tests/helpers/spaces/settings/notes/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(`${SPACES_ENDPOINTS.PATCH.name} (notes settings)`, () => {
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

  describe("defaultExpanded", () => {
    it("should update notes settings row in db", async ({ expect }) => {
      const defaultExpandedAfter: NotesSettings["defaultExpanded"] = false;

      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const settingsBefore =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);
      expect(settingsBefore?.defaultExpanded).toBe(true);

      await SpacesHelper.patch(
        spaceId,
        {
          settings: {
            defaultExpanded: defaultExpandedAfter,
          },
        },
        Cookie,
      );

      const settingsAfter =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      SpacesNotesSettingsHelper.expectToMatch(
        SpacesNotesSettingsHelper.createBaseData({
          defaultExpanded: defaultExpandedAfter,
        }),
        settingsAfter,
      );
    });

    it("shouldn't overwrite progressBar when patching defaultExpanded only", async () => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      await SpacesHelper.patch(
        spaceId,
        {
          settings: {
            progressBar: true,
          },
        },
        Cookie,
      );

      await SpacesHelper.patch(
        spaceId,
        {
          settings: {
            defaultExpanded: false,
          },
        },
        Cookie,
      );

      const settingsAfter =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      SpacesNotesSettingsHelper.expectToMatch(
        SpacesNotesSettingsHelper.createBaseData({
          progressBar: true,
          defaultExpanded: false,
        }),
        settingsAfter,
      );
    });

    it("should fail with non-boolean defaultExpanded", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const settingsBefore =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      const response = await ApiHelper.fetch(SPACES_ENDPOINTS.PATCH(spaceId), {
        body: JSON.stringify({
          settings: {
            defaultExpanded: "1",
          },
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      });

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        "Space defaultExpanded must be boolean",
      );

      const settingsAfter =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      expect(settingsAfter).toStrictEqual(settingsBefore);
    });
  });

  describe("deleteNoteItemsWithoutConfirm", () => {
    it("should update notes settings row in db", async ({ expect }) => {
      const deleteNoteItemsWithoutConfirmAfter: NotesSettings["deleteNoteItemsWithoutConfirm"] = true;

      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const settingsBefore =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);
      expect(settingsBefore?.deleteNoteItemsWithoutConfirm).toBe(false);

      await SpacesHelper.patch(
        spaceId,
        {
          settings: {
            deleteNoteItemsWithoutConfirm: deleteNoteItemsWithoutConfirmAfter,
          },
        },
        Cookie,
      );

      const settingsAfter =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      SpacesNotesSettingsHelper.expectToMatch(
        SpacesNotesSettingsHelper.createBaseData({
          deleteNoteItemsWithoutConfirm: deleteNoteItemsWithoutConfirmAfter,
        }),
        settingsAfter,
      );
    });

    it("shouldn't overwrite other settings when patching deleteNoteItemsWithoutConfirm only", async () => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      await SpacesHelper.patch(
        spaceId,
        {
          settings: {
            progressBar: true,
            deleteNotesWithoutConfirm: true,
          },
        },
        Cookie,
      );

      await SpacesHelper.patch(
        spaceId,
        {
          settings: {
            deleteNoteItemsWithoutConfirm: true,
          },
        },
        Cookie,
      );

      const settingsAfter =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      SpacesNotesSettingsHelper.expectToMatch(
        SpacesNotesSettingsHelper.createBaseData({
          deleteNoteItemsWithoutConfirm: true,
          deleteNotesWithoutConfirm: true,
          progressBar: true,
        }),
        settingsAfter,
      );
    });

    it("should fail with non-boolean deleteNoteItemsWithoutConfirm", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const settingsBefore =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      const response = await ApiHelper.fetch(SPACES_ENDPOINTS.PATCH(spaceId), {
        body: JSON.stringify({
          settings: {
            deleteNoteItemsWithoutConfirm: "1",
          },
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      });

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        "Space deleteNoteItemsWithoutConfirm must be boolean",
      );

      const settingsAfter =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      expect(settingsAfter).toStrictEqual(settingsBefore);
    });
  });

  describe("deleteNotesWithoutConfirm", () => {
    it("should update notes settings row in db", async ({ expect }) => {
      const deleteNotesWithoutConfirmAfter: NotesSettings["deleteNotesWithoutConfirm"] = true;

      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const settingsBefore =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);
      expect(settingsBefore?.deleteNotesWithoutConfirm).toBe(false);

      await SpacesHelper.patch(
        spaceId,
        {
          settings: {
            deleteNotesWithoutConfirm: deleteNotesWithoutConfirmAfter,
          },
        },
        Cookie,
      );

      const settingsAfter =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      SpacesNotesSettingsHelper.expectToMatch(
        SpacesNotesSettingsHelper.createBaseData({
          deleteNotesWithoutConfirm: deleteNotesWithoutConfirmAfter,
        }),
        settingsAfter,
      );
    });

    it("shouldn't overwrite other settings when patching deleteNotesWithoutConfirm only", async () => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      await SpacesHelper.patch(
        spaceId,
        {
          settings: {
            deleteNoteItemsWithoutConfirm: true,
            progressBar: true,
          },
        },
        Cookie,
      );

      await SpacesHelper.patch(
        spaceId,
        {
          settings: {
            deleteNotesWithoutConfirm: true,
          },
        },
        Cookie,
      );

      const settingsAfter =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      SpacesNotesSettingsHelper.expectToMatch(
        SpacesNotesSettingsHelper.createBaseData({
          deleteNoteItemsWithoutConfirm: true,
          deleteNotesWithoutConfirm: true,
          progressBar: true,
        }),
        settingsAfter,
      );
    });

    it("should fail with non-boolean deleteNotesWithoutConfirm", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const settingsBefore =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      const response = await ApiHelper.fetch(SPACES_ENDPOINTS.PATCH(spaceId), {
        body: JSON.stringify({
          settings: {
            deleteNotesWithoutConfirm: "1",
          },
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      });

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe(
        "Space deleteNotesWithoutConfirm must be boolean",
      );

      const settingsAfter =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      expect(settingsAfter).toStrictEqual(settingsBefore);
    });
  });

  describe("progressBar", () => {
    it("should update notes settings row in db", async ({ expect }) => {
      const progressBarAfter: NotesSettings["progressBar"] = true;

      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const settingsBefore =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);
      expect(settingsBefore?.progressBar).toBe(false);

      await SpacesHelper.patch(
        spaceId,
        {
          settings: {
            progressBar: progressBarAfter,
          },
        },
        Cookie,
      );

      const settingsAfter =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      SpacesNotesSettingsHelper.expectToMatch(
        SpacesNotesSettingsHelper.createBaseData({
          progressBar: progressBarAfter,
        }),
        settingsAfter,
      );
    });

    it("should fail with non-boolean progressBar", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const settingsBefore =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      const response = await ApiHelper.fetch(SPACES_ENDPOINTS.PATCH(spaceId), {
        body: JSON.stringify({
          settings: {
            progressBar: "1",
          },
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      });

      expect(response.status).toBe(400);
      expect(response.statusMessage).toBe("Space progressBar must be boolean");

      const settingsAfter =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      expect(settingsAfter).toStrictEqual(settingsBefore);
    });
  });

  describe("combined", () => {
    it("shouldn't update notes settings when patching other space properties", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const settingsBefore =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      await SpacesHelper.patch(
        spaceId,
        {
          description: ApiHelper.generate(),
          name: ApiHelper.generate(),
        },
        Cookie,
      );

      const settingsAfter =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      expect(settingsAfter).toStrictEqual(settingsBefore);
    });

    it("should update notes settings together with other space properties", async () => {
      const progressBarAfter: NotesSettings["progressBar"] = true;

      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      await SpacesHelper.patch(
        spaceId,
        {
          description: ApiHelper.generate(),
          name: ApiHelper.generate(),
          settings: {
            progressBar: progressBarAfter,
          },
        },
        Cookie,
      );

      const settingsAfter =
        await SpacesNotesSettingsHelper.getBySpaceIdFromDb(spaceId);

      SpacesNotesSettingsHelper.expectToMatch(
        SpacesNotesSettingsHelper.createBaseData({
          progressBar: progressBarAfter,
        }),
        settingsAfter,
      );
    });
  });
});
