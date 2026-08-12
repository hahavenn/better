import { beforeAll, describe, it } from "vitest";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces.js";

import ApiHelper from "../../../helpers/api/index.js";
import UsersHelper from "../../../helpers/users/index.js";
import WorkspacesHelper from "../../../helpers/workspaces/index.js";

describe(WORKSPACES_ENDPOINTS.DELETE.name, () => {
  let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];
  let userId: Awaited<ReturnType<typeof UsersHelper.register>>["user"]["id"];

  beforeAll(async () => {
    const { Cookie: c, user } = await UsersHelper.register({
      password: "delete_workspace_1",
      username: "delete_workspace_1",
    });

    Cookie = c;
    userId = user.id;
  });

  it("should delete workspace", async ({ expect }) => {
    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;
    if (!workspaceId) {
      throw new Error("WorkspaceId not defined");
    }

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
      name: "delete_workspace_linked_1",
    });
    const toCreate_2 = WorkspacesHelper.createBaseData(userId, {
      name: "delete_workspace_linked_2",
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

  it("should return 401 without auth", async ({ expect }) => {
    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.DELETE("ec300de8-1cd5-4607-8a7b-6bf598f0fb61"),
      {
        method: "DELETE",
      },
    );

    expect(response.status).toBe(401);
    expect(response.statusText).toBe("Unauthorized");
  });

  it("should return 400 with invalid workspace id", async ({ expect }) => {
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

  it("should return 404 when workspace doesn't exist", async ({ expect }) => {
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

  it("should return 404 when workspace belongs to another user", async ({
    expect,
  }) => {
    const toCreate = WorkspacesHelper.createBaseData(userId, {
      name: "delete_workspace_foreign",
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

    const { Cookie: foreignCookie } = await UsersHelper.register({
      password: "delete_workspace_foreign_user",
      username: "delete_workspace_foreign_user",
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
