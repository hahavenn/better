import { beforeAll, describe, it } from "vitest";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import WorkspacesNotesSettingsHelper from "~~/tests/helpers/workspaces/settings/notes/index.js";

describe(`${WORKSPACES_ENDPOINTS.DELETE.name} (notes settings)`, () => {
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
      const workspaceId = await WorkspacesHelper.createOne(Cookie, userId);

      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const settingsBefore =
        await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(workspaceId);
      expect(settingsBefore).not.toBeNull();

      const response = await WorkspacesHelper.delete(
        workspaceId,
        foreignCookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");

      const settingsAfter =
        await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(workspaceId);

      expect(settingsAfter).toStrictEqual(settingsBefore);
    });
  });

  describe("other", () => {
    it("should delete notes settings row when deleting workspace", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.createOne(Cookie, userId);

      const settingsBefore =
        await WorkspacesNotesSettingsHelper.getByWorkspaceIdFromDb(workspaceId);
      expect(settingsBefore).not.toBeNull();

      const response = await WorkspacesHelper.delete(workspaceId, Cookie);

      expect(response.status).toBe(204);

      await WorkspacesNotesSettingsHelper.ensureNotInDb(workspaceId);
    });
  });
});
