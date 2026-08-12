import { beforeAll, describe, it } from "vitest";

import type {
  WorkspaceBase,
  WorkspaceDataToUpdate,
} from "~~/shared/types/workspaces.js";

import {
  MAX_WORKSPACE_DESCRIPTION,
  MAX_WORKSPACE_NAME,
  WORKSPACES_ENDPOINTS,
} from "~~/shared/constants/workspaces.js";

import ApiHelper from "../../../helpers/api/index.js";
import UsersHelper from "../../../helpers/users/index.js";
import WorkspacesHelper from "../../../helpers/workspaces/index.js";

describe(WORKSPACES_ENDPOINTS.PATCH.name, () => {
  let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];
  let userId: Awaited<ReturnType<typeof UsersHelper.register>>["user"]["id"];

  beforeAll(async () => {
    const { Cookie: c, user } = await UsersHelper.register({
      password: "patch_workspace_1",
      username: "patch_workspace_1",
    });

    Cookie = c;
    userId = user.id;
  });

  it("should update workspace name", async ({ expect }) => {
    const nameAfter: WorkspaceBase["name"] = "patch_workspace_name_after";

    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify({
          name: nameAfter,
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(204);

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.afterId).toBe(workspaceBefore.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(workspaceBefore.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(nameAfter);
    expect(workspaceAfter.progressBar).toBe(workspaceBefore.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).not.toBe(workspaceBefore.updatedAt);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });
  it("should return 400 with non-string name", async ({ expect }) => {
    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify({
          name: 1,
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe("Workspace name must be string");

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.afterId).toBe(workspaceBefore.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(workspaceBefore.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(workspaceBefore.name);
    expect(workspaceAfter.progressBar).toBe(workspaceBefore.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).toBe(workspaceBefore.updatedAt);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });
  it("should return 400 with too long name", async ({ expect }) => {
    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify({
          name: "a".repeat(MAX_WORKSPACE_NAME + 1),
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe(
      `Max workspace name length is ${MAX_WORKSPACE_NAME}`,
    );

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.afterId).toBe(workspaceBefore.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(workspaceBefore.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(workspaceBefore.name);
    expect(workspaceAfter.progressBar).toBe(workspaceBefore.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).toBe(workspaceBefore.updatedAt);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });

  it("should update workspace description", async ({ expect }) => {
    const descriptionAfter: WorkspaceBase["description"] =
      "patch_workspace_description_after";

    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify({
          description: descriptionAfter,
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(204);

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.afterId).toBe(workspaceBefore.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(descriptionAfter);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(workspaceBefore.name);
    expect(workspaceAfter.progressBar).toBe(workspaceBefore.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).not.toBe(workspaceBefore.updatedAt);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });
  it("should return 400 with non-string description", async ({ expect }) => {
    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify({
          description: 1,
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe("Workspace description must be string");

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.afterId).toBe(workspaceBefore.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(workspaceBefore.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(workspaceBefore.name);
    expect(workspaceAfter.progressBar).toBe(workspaceBefore.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).toBe(workspaceBefore.updatedAt);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });
  it("should return 400 with too long description", async ({ expect }) => {
    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify({
          description: "a".repeat(MAX_WORKSPACE_DESCRIPTION + 1),
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe(
      `Max workspace description length is ${MAX_WORKSPACE_DESCRIPTION}`,
    );

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.afterId).toBe(workspaceBefore.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(workspaceBefore.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(workspaceBefore.name);
    expect(workspaceAfter.progressBar).toBe(workspaceBefore.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).toBe(workspaceBefore.updatedAt);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });

  it("should update workspace progressBar", async ({ expect }) => {
    const progressBarAfter: WorkspaceBase["progressBar"] = true;

    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify({
          progressBar: progressBarAfter,
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(204);

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.afterId).toBe(workspaceBefore.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(workspaceBefore.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(workspaceBefore.name);
    expect(workspaceAfter.progressBar).toBe(progressBarAfter);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).not.toBe(workspaceBefore.updatedAt);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });
  it("should return 400 with non-boolean progressBar", async ({ expect }) => {
    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify({
          progressBar: "1",
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe("Workspace progressBar must be boolean");

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.afterId).toBe(workspaceBefore.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(workspaceBefore.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(workspaceBefore.name);
    expect(workspaceAfter.progressBar).toBe(workspaceBefore.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).toBe(workspaceBefore.updatedAt);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });

  it("should update workspace afterId", async ({ expect }) => {
    const toCreate_1 = WorkspacesHelper.createBaseData(userId);
    const workspaceId_1 = (
      await WorkspacesHelper.create(
        [
          toCreate_1,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const toCreate_2 = WorkspacesHelper.createBaseData(userId);
    const workspaceId_2 = (
      await WorkspacesHelper.create(
        [
          toCreate_2,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId_1);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify({
          afterId: workspaceId_2,
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(204);

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId_1);

    expect(workspaceAfter.afterId).toBe(workspaceId_2);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(workspaceBefore.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(workspaceBefore.name);
    expect(workspaceAfter.progressBar).toBe(workspaceBefore.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).not.toBe(workspaceBefore.updatedAt);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });
  it("should return 400 with invalid afterId", async ({ expect }) => {
    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify({
          afterId: "1",
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe(
      "Workspace's afterId must be uuid v4 string or null",
    );

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.afterId).toBe(workspaceBefore.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(workspaceBefore.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(workspaceBefore.name);
    expect(workspaceAfter.progressBar).toBe(workspaceBefore.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).toBe(workspaceBefore.updatedAt);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });
  it("should return 400 when afterId is same as workspaceId", async ({
    expect,
  }) => {
    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify({
          afterId: workspaceId,
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe(
      "Workspace's after id can't be same as workspaceId itself",
    );

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.afterId).toBe(workspaceBefore.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(workspaceBefore.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(workspaceBefore.name);
    expect(workspaceAfter.progressBar).toBe(workspaceBefore.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).toBe(workspaceBefore.updatedAt);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });

  it("should update workspace with provided updatedAt", async ({ expect }) => {
    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const updatedAtAfter: WorkspaceBase["updatedAt"] =
      "2026-05-02T10:00:00.000Z";

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify({
          updatedAt: updatedAtAfter,
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(204);

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(
      workspaceBefore.id,
    );

    expect(workspaceAfter.afterId).toBe(workspaceBefore.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(workspaceBefore.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(workspaceBefore.name);
    expect(workspaceAfter.progressBar).toBe(workspaceBefore.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).toBe(updatedAtAfter);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });
  it("should set updatedAt to now when not provided", async ({ expect }) => {
    const nameAfter: WorkspaceBase["name"] =
      "patch_workspace_updatedAt_now_after";

    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify({
          name: nameAfter,
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(204);

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.afterId).toBe(workspaceBefore.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(workspaceBefore.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(nameAfter);
    expect(workspaceAfter.progressBar).toBe(workspaceBefore.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt)._toBeISODate();
    expect(new Date(workspaceAfter.updatedAt ?? "").getTime()).toBeGreaterThan(
      new Date(workspaceBefore.updatedAt ?? "").getTime(),
    );
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });
  it("should return 400 with invalid updatedAt", async ({ expect }) => {
    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify({
          updatedAt: "123",
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe(
      "Workspace's updatedAt property must be ISO date string",
    );

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.afterId).toBe(workspaceBefore.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(workspaceBefore.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(workspaceBefore.name);
    expect(workspaceAfter.progressBar).toBe(workspaceBefore.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).toBe(workspaceBefore.updatedAt);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });

  it("should update workspace with all allowed properties", async ({
    expect,
  }) => {
    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const toUpdate: WorkspaceDataToUpdate = {
      afterId: null,
      description: "patch_workspace_all_after",
      name: "patch_workspace_all_after_name",
      progressBar: true,
      updatedAt: "2026-05-01T10:00:00.000Z",
    };

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify(toUpdate),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(204);

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.afterId).toBe(toUpdate.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(toUpdate.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(toUpdate.name);
    expect(workspaceAfter.progressBar).toBe(toUpdate.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).toBe(toUpdate.updatedAt);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });

  it("should return 401 without auth", async ({ expect }) => {
    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH("ec300de8-1cd5-4607-8a7b-6bf598f0fb61"),
      {
        body: JSON.stringify({
          name: "patch_workspace_no_auth",
        }),
        method: "PATCH",
      },
    );

    expect(response.status).toBe(401);
    expect(response.statusText).toBe("Unauthorized");
  });

  it("should return 404 when workspace doesn't exist", async ({ expect }) => {
    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH("ec300de8-1cd5-4607-8a7b-6bf598f0fb61"),
      {
        body: JSON.stringify({
          name: "patch_workspace_not_found",
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(404);
    expect(response.statusText).toBe("Workspace not found");
  });
  it("should return 404 when workspace belongs to another user", async ({
    expect,
  }) => {
    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const { Cookie: foreignCookie } = await UsersHelper.register({
      password: "patch_workspace_foreign_user",
      username: "patch_workspace_foreign_user",
    });

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify({
          name: "patch_workspace_foreign_user_after",
        }),
        headers: {
          Cookie: foreignCookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(404);
    expect(response.statusText).toBe("Workspace not found");

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.afterId).toBe(workspaceBefore.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(workspaceBefore.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(workspaceBefore.name);
    expect(workspaceAfter.progressBar).toBe(workspaceBefore.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).toBe(workspaceBefore.updatedAt);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });

  it("should return 400 without body", async ({ expect }) => {
    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe(
      "Invalid input: expected object, received undefined",
    );

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.afterId).toBe(workspaceBefore.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(workspaceBefore.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(workspaceBefore.name);
    expect(workspaceAfter.progressBar).toBe(workspaceBefore.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).toBe(workspaceBefore.updatedAt);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });
  it("should return 400 with empty object", async ({ expect }) => {
    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify({}),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe("No data to update");

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.afterId).toBe(workspaceBefore.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(workspaceBefore.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(workspaceBefore.name);
    expect(workspaceAfter.progressBar).toBe(workspaceBefore.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).toBe(workspaceBefore.updatedAt);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });
  it("should return 400 with unknown property", async ({ expect }) => {
    const toCreate = WorkspacesHelper.createBaseData(userId);
    const workspaceId = (
      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      )
    ).data.success[0]?.id;

    const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
      {
        body: JSON.stringify({
          unknownProperty: "unknown",
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe('Unrecognized key: "unknownProperty"');

    const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspaceAfter.afterId).toBe(workspaceBefore.afterId);
    expect(workspaceAfter.createdAt).toBe(workspaceBefore.createdAt);
    expect(workspaceAfter.description).toBe(workspaceBefore.description);
    expect(workspaceAfter.id).toBe(workspaceBefore.id);
    expect(workspaceAfter.name).toBe(workspaceBefore.name);
    expect(workspaceAfter.progressBar).toBe(workspaceBefore.progressBar);
    expect(workspaceAfter.type).toBe(workspaceBefore.type);
    expect(workspaceAfter.updatedAt).toBe(workspaceBefore.updatedAt);
    expect(workspaceAfter.userId).toBe(workspaceBefore.userId);
  });
  it("should return 400 with invalid workspace id", async ({ expect }) => {
    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.PATCH("invalid_id"),
      {
        body: JSON.stringify({
          name: "patch_workspace_invalid_id",
        }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      },
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe("Workspace's id must be uuid v4 string");
  });
});
