import { beforeAll, describe, it } from "vitest";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesBaseSettingsHelper from "~~/tests/helpers/workspaces/baseSettings/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";

describe(WORKSPACES_ENDPOINTS.DELETE.name, () => {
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

  describe("baseSettings", () => {
    it("should delete workspace base settings with the workspace (cascade)", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await WorkspacesHelper.delete(workspaceId, Cookie);

      expect(response.status).toBe(204);

      await WorkspacesHelper.ensureNotInDb({
        id: workspaceId,
      });
      await WorkspacesBaseSettingsHelper.ensureNotInDb(workspaceId);
    });

    it("should keep workspace base settings when deletion fails", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await WorkspacesHelper.delete(
        workspaceId,
        foreignCookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");

      // The failed deletion leaves both the workspace and its base settings
      // in place
      const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);
      expect(workspace.baseSettings.pinned).toBe(false);
    });
  });

  describe("auth", () => {
    it("should fail without auth", async ({ expect }) => {
      const response = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.DELETE("ec300de8-1cd5-4607-8a7b-6bf598f0fb61"),
        {
          method: "DELETE",
        },
      );

      expect(response.status).toBe(401);
      expect(response.statusText).toBe("Unauthorized");
    });

    it("should fail when workspace belongs to another user", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );
      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await WorkspacesHelper.delete(
        workspaceId,
        foreignCookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");

      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
    });
  });

  describe("other", () => {
    it("should delete workspace", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const response = await WorkspacesHelper.delete(workspaceId, Cookie);

      expect(response.status).toBe(204);

      await WorkspacesHelper.ensureNotInDb({
        id: workspaceId,
      });
    });

    it("should fail with invalid workspace id", async ({ expect }) => {
      const response = await WorkspacesHelper.delete("invalid_id", Cookie);

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Workspace's id must be uuid v4 string");
    });

    it("should fail when workspace doesn't exist", async ({ expect }) => {
      const response = await WorkspacesHelper.delete(
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");
    });
  });
});
