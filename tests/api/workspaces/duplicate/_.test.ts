import { beforeAll, describe, it } from "vitest";

import type { WorkspaceDataToCreate } from "~~/shared/types/workspaces/core.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";

describe(WORKSPACES_ENDPOINTS.DUPLICATE(":workspaceId"), () => {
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

  async function createWorkspaceWithData(
    workspaceData?: Partial<WorkspaceDataToCreate>,
  ) {
    const { data } = await WorkspacesHelper.create(
      [
        WorkspacesHelper.notes.createBaseData(userId, workspaceData),
      ],
      Cookie,
    );

    const workspaceId = data.success[0]?.id;
    if (!workspaceId) {
      throw new Error("Workspace not created");
    }

    return {
      workspaceId,
    };
  }

  describe("name", () => {
    it("should copy the name to the duplicate", async ({ expect }) => {
      const { workspaceId } = await createWorkspaceWithData({
        name: "Workspace to duplicate",
      });

      const response = await WorkspacesHelper.duplicate(workspaceId, Cookie);

      expect(response.status).toBe(201);
      expect(response.body?.name).toBe("Workspace to duplicate");
    });

    it("should copy null name to the duplicate", async ({ expect }) => {
      const { workspaceId } = await createWorkspaceWithData({
        name: null,
      });

      const response = await WorkspacesHelper.duplicate(workspaceId, Cookie);

      expect(response.status).toBe(201);
      expect(response.body?.name).toBeNull();
    });
  });

  describe("description", () => {
    it("should copy the description to the duplicate", async ({ expect }) => {
      const { workspaceId } = await createWorkspaceWithData({
        description: "Description to copy",
      });

      const response = await WorkspacesHelper.duplicate(workspaceId, Cookie);

      expect(response.status).toBe(201);
      expect(response.body?.description).toBe("Description to copy");
    });

    it("should copy null description to the duplicate", async ({ expect }) => {
      const { workspaceId } = await createWorkspaceWithData({
        description: null,
      });

      const response = await WorkspacesHelper.duplicate(workspaceId, Cookie);

      expect(response.status).toBe(201);
      expect(response.body?.description).toBeNull();
    });
  });

  describe("baseSettings", () => {
    it("should not copy the pinned base setting to the duplicate", async ({
      expect,
    }) => {
      const { workspaceId } = await createWorkspaceWithData({
        baseSettings: {
          pinned: true,
        },
      });

      const response = await WorkspacesHelper.duplicate(workspaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      const duplicate = await WorkspacesHelper.getByIdFromDb(response.body.id);
      expect(duplicate.baseSettings.pinned).toBe(false);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("should create the duplicate with fresh server-generated timestamps", async ({
      expect,
    }) => {
      const { workspaceId } = await createWorkspaceWithData();
      const original = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await WorkspacesHelper.duplicate(workspaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }
      expect(response.body.createdAt)._toBeISODate();
      expect(response.body.updatedAt).toBe(response.body.createdAt);
      expect(response.body.createdAt).not.toBe(original.createdAt);
    });

    it("should not change the original's updatedAt", async ({ expect }) => {
      const { workspaceId } = await createWorkspaceWithData();
      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await WorkspacesHelper.duplicate(workspaceId, Cookie);

      expect(response.status).toBe(201);

      // The original's updatedAt must not change (duplicating a workspace
      // does not modify the original)
      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);
      expect(workspaceAfter.updatedAt).toBe(workspaceBefore.updatedAt);
    });
  });

  describe("auth", () => {
    it("should fail without auth", async ({ expect }) => {
      const { workspaceId } = await createWorkspaceWithData();
      const workspacesBefore = (await WorkspacesHelper.get(Cookie)).workspaces;

      const response = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.DUPLICATE(workspaceId),
        {
          method: "POST",
        },
      );

      expect(response.status).toBe(401);
      expect(response.statusText).toBe("Unauthorized");

      const workspacesAfter = (await WorkspacesHelper.get(Cookie)).workspaces;
      expect(workspacesAfter.length).toBe(workspacesBefore.length);
    });

    it("should fail when workspace belongs to another user", async ({
      expect,
    }) => {
      const { workspaceId } = await createWorkspaceWithData();
      const workspacesBefore = (await WorkspacesHelper.get(Cookie)).workspaces;

      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await WorkspacesHelper.duplicate(
        workspaceId,
        foreignCookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");

      const workspacesAfter = (await WorkspacesHelper.get(Cookie)).workspaces;
      expect(workspacesAfter.length).toBe(workspacesBefore.length);
    });
  });

  describe("combined", () => {
    it("should duplicate with all base properties copied at once", async ({
      expect,
    }) => {
      const { workspaceId } = await createWorkspaceWithData({
        name: "Full copy workspace",
        description: "Full copy description",
        baseSettings: {
          pinned: true,
        },
      });

      const response = await WorkspacesHelper.duplicate(workspaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      expect(response.body.name).toBe("Full copy workspace");
      expect(response.body.description).toBe("Full copy description");

      // Pinned is the only base property that is not copied
      const duplicate = await WorkspacesHelper.getByIdFromDb(response.body.id);
      expect(duplicate.baseSettings.pinned).toBe(false);
    });
  });

  describe("other", () => {
    it("should return the full duplicate matching the stored data", async ({
      expect,
    }) => {
      const { workspaceId } = await createWorkspaceWithData();

      const response = await WorkspacesHelper.duplicate(workspaceId, Cookie);

      expect(response.status).toBe(201);
      if (!response.body) {
        throw new Error("Duplicate not created");
      }

      // The response body matches the stored duplicate
      const duplicateFromDb = await WorkspacesHelper.getByIdFromDb(
        response.body.id,
      );
      expect(duplicateFromDb.name).toBe(response.body.name);
      expect(duplicateFromDb.description).toBe(response.body.description);
      expect(duplicateFromDb.type).toBe(response.body.type);
      expect(duplicateFromDb.userId).toBe(userId);

      // The copy belongs to the same user
      expect(response.body.userId).toBe(userId);
    });

    it("should fail with invalid workspace id", async ({ expect }) => {
      const response = await WorkspacesHelper.duplicate("invalid_id", Cookie);

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Workspace's id must be uuid v4 string");
    });

    it("should fail when workspace doesn't exist", async ({ expect }) => {
      const response = await WorkspacesHelper.duplicate(
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        Cookie,
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");
    });
  });
});
