import { beforeAll, describe, it } from "vitest";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import WorkspacesNotesSettingsHelper from "~~/tests/helpers/workspaces/settings/notes/index.js";

describe(`${WORKSPACES_ENDPOINTS.GET_FULL.name} (notes settings)`, () => {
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
      const settingsToCreate = WorkspacesNotesSettingsHelper.createBaseData({
        progressBar: true,
      });

      const toCreate = WorkspacesHelper.notes.createBaseData(userId, {
        settings: settingsToCreate,
      });

      const createResult = await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      const workspaceId = createResult.data.success[0]?.id;
      if (!workspaceId) {
        throw new Error("WorkspaceId not defined");
      }

      const { workspace } = await WorkspacesHelper.getById(Cookie, workspaceId);

      const settingsFromDb =
        await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(workspaceId);

      WorkspacesNotesSettingsHelper.expectToMatch(
        settingsToCreate,
        workspace.settings,
      );
      WorkspacesNotesSettingsHelper.expectToMatch(
        settingsToCreate,
        settingsFromDb,
      );
    });
  });

  describe("combined", () => {
    it("should return settings matching the settings row in db", async () => {
      const settingsToCreate = WorkspacesNotesSettingsHelper.createBaseData({
        deleteNoteValuesWithoutConfirm: false,
        deleteNotesWithoutConfirm: true,
      });

      const toCreate = WorkspacesHelper.notes.createBaseData(userId, {
        settings: settingsToCreate,
      });

      const createResult = await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      const workspaceId = createResult.data.success[0]?.id;
      if (!workspaceId) {
        throw new Error("WorkspaceId not defined");
      }

      const { workspace } = await WorkspacesHelper.getById(Cookie, workspaceId);

      const settingsFromDb =
        await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(workspaceId);

      WorkspacesNotesSettingsHelper.expectToMatch(
        settingsToCreate,
        workspace.settings,
      );
      WorkspacesNotesSettingsHelper.expectToMatch(
        settingsToCreate,
        settingsFromDb,
      );
    });
  });
});
