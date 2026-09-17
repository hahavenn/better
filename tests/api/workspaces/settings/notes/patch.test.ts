import { beforeAll, describe, it } from "vitest";

import type { NotesSettings } from "~~/shared/types/workspaces/settings/notes.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import WorkspacesNotesSettingsHelper from "~~/tests/helpers/workspaces/settings/notes/index.js";

describe(`${WORKSPACES_ENDPOINTS.PATCH.name} (notes settings)`, () => {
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
    it("should update notes settings row in db", async ({ expect }) => {
      const progressBarAfter: NotesSettings["progressBar"] = true;

      const workspaceId = await WorkspacesHelper.createOne(Cookie, userId);

      const settingsBefore =
        await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(workspaceId);
      expect(settingsBefore?.progressBar).toBe(false);

      await WorkspacesHelper.patch(
        workspaceId,
        {
          settings: {
            progressBar: progressBarAfter,
          },
        },
        Cookie,
      );

      const settingsAfter =
        await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(workspaceId);

      WorkspacesNotesSettingsHelper.expectToMatch(
        WorkspacesNotesSettingsHelper.createBaseData({
          progressBar: progressBarAfter,
        }),
        settingsAfter,
      );
    });

    it("should fail with non-boolean progressBar", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.createOne(Cookie, userId);

      const settingsBefore =
        await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(workspaceId);

      const response = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.PATCH(workspaceId),
        {
          body: JSON.stringify({
            settings: {
              progressBar: "1",
            },
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Workspace progressBar must be boolean");

      const settingsAfter =
        await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(workspaceId);

      expect(settingsAfter).toStrictEqual(settingsBefore);
    });
  });

  describe("combined", () => {
    it("shouldn't update notes settings when patching other workspace properties", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.createOne(Cookie, userId);

      const settingsBefore =
        await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(workspaceId);

      await WorkspacesHelper.patch(
        workspaceId,
        {
          description: ApiHelper.generate(),
          name: ApiHelper.generate(),
        },
        Cookie,
      );

      const settingsAfter =
        await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(workspaceId);

      expect(settingsAfter).toStrictEqual(settingsBefore);
    });

    it("should update notes settings together with other workspace properties", async () => {
      const progressBarAfter: NotesSettings["progressBar"] = true;

      const workspaceId = await WorkspacesHelper.createOne(Cookie, userId);

      await WorkspacesHelper.patch(
        workspaceId,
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
        await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(workspaceId);

      WorkspacesNotesSettingsHelper.expectToMatch(
        WorkspacesNotesSettingsHelper.createBaseData({
          progressBar: progressBarAfter,
        }),
        settingsAfter,
      );
    });
  });
});
