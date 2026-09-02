import { beforeAll, describe, it } from "vitest";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces.js";

import ApiHelper from "../../helpers/api/index.js";
import UsersHelper from "../../helpers/users/index.js";
import WorkspacesHelper from "../../helpers/workspaces/index.js";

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

  it("should delete workspace", async ({ expect }) => {
    const workspaceId = await WorkspacesHelper.createOne(Cookie, userId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.DELETE(workspaceId),
      {
        headers: {
          Cookie,
        },
        method: "DELETE",
      },
    );

    expect(response.status).toBe(204);

    await WorkspacesHelper.ensureNotInDb({
      id: workspaceId,
    });
  });

  it("should set afterId to null for remaining workspace when deleting linked one", async ({
    expect,
  }) => {
    const toCreate_1 = WorkspacesHelper.createBaseData(userId, {
      name: ApiHelper.generate(),
    });
    const toCreate_2 = WorkspacesHelper.createBaseData(userId, {
      name: ApiHelper.generate(),
    });

    const createResult = await WorkspacesHelper.create(
      [
        toCreate_1,
        toCreate_2,
      ],
      Cookie,
    );

    const workspaceId_1 = createResult.data.success[0]?.id;
    const workspaceId_2 = createResult.data.success[1]?.id;
    if (!(workspaceId_1 && workspaceId_2)) {
      throw new Error("WorkspaceId not defined");
    }

    const workspace_2Before =
      await WorkspacesHelper.getByIdFromDb(workspaceId_2);
    expect(workspace_2Before.afterId).toBe(workspaceId_1);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.DELETE(workspaceId_1),
      {
        headers: {
          Cookie,
        },
        method: "DELETE",
      },
    );

    expect(response.status).toBe(204);

    await WorkspacesHelper.ensureNotInDb({
      id: workspaceId_1,
    });

    const workspace_2After =
      await WorkspacesHelper.getByIdFromDb(workspaceId_2);
    expect(workspace_2After.afterId).toBeNull();
  });

  it("should re-link afterId of remaining workspace to deleted one's afterId", async ({
    expect,
  }) => {
    const toCreate_1 = WorkspacesHelper.createBaseData(userId, {
      name: ApiHelper.generate(),
    });
    const toCreate_2 = WorkspacesHelper.createBaseData(userId, {
      name: ApiHelper.generate(),
    });
    const toCreate_3 = WorkspacesHelper.createBaseData(userId, {
      name: ApiHelper.generate(),
    });

    const createResult = await WorkspacesHelper.create(
      [
        toCreate_1,
        toCreate_2,
        toCreate_3,
      ],
      Cookie,
    );

    const workspaceId_1 = createResult.data.success[0]?.id;
    const workspaceId_2 = createResult.data.success[1]?.id;
    const workspaceId_3 = createResult.data.success[2]?.id;
    if (!(workspaceId_1 && workspaceId_2 && workspaceId_3)) {
      throw new Error("WorkspaceId not defined");
    }

    const workspace_3Before =
      await WorkspacesHelper.getByIdFromDb(workspaceId_3);
    expect(workspace_3Before.afterId).toBe(workspaceId_2);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.DELETE(workspaceId_2),
      {
        headers: {
          Cookie,
        },
        method: "DELETE",
      },
    );

    expect(response.status).toBe(204);

    await WorkspacesHelper.ensureNotInDb({
      id: workspaceId_2,
    });

    const workspace_3After =
      await WorkspacesHelper.getByIdFromDb(workspaceId_3);
    expect(workspace_3After.afterId).toBe(workspaceId_1);
  });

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

  it("should fail with invalid workspace id", async ({ expect }) => {
    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.DELETE("invalid_id"),
      {
        headers: {
          Cookie,
        },
        method: "DELETE",
      },
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe("Workspace's id must be uuid v4 string");
  });

  it("should fail when workspace doesn't exist", async ({ expect }) => {
    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.DELETE("ec300de8-1cd5-4607-8a7b-6bf598f0fb61"),
      {
        headers: {
          Cookie,
        },
        method: "DELETE",
      },
    );

    expect(response.status).toBe(404);
    expect(response.statusText).toBe("Workspace not found");
  });

  it("should fail when workspace belongs to another user", async ({
    expect,
  }) => {
    const workspaceId = await WorkspacesHelper.createOne(Cookie, userId);

    const { Cookie: foreignCookie } = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.DELETE(workspaceId),
      {
        headers: {
          Cookie: foreignCookie,
        },
        method: "DELETE",
      },
    );

    expect(response.status).toBe(404);
    expect(response.statusText).toBe("Workspace not found");

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.id).toBe(workspaceId);
  });
});
