import { describe, it } from "vitest";

import type { WorkspacesGetResponse } from "~~/shared/apiResponses/workspaces/get.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces.js";

import ApiHelper from "../../../helpers/api/index.js";
import UsersHelper from "../../../helpers/users/index.js";
import WorkspacesHelper from "../../../helpers/workspaces/index.js";

describe(WORKSPACES_ENDPOINTS.GET, () => {
  it("should return all workspaces without filters", async ({ expect }) => {
    const { Cookie, user } = await UsersHelper.register({
      password: "get_workspace_1",
      username: "get_workspace_1",
    });

    const toCreate_1 = WorkspacesHelper.createBaseData(user.id, {
      name: "workspace_all_1",
    });
    const toCreate_2 = WorkspacesHelper.createBaseData(user.id, {
      name: "workspace_all_2",
    });

    await WorkspacesHelper.create(
      [
        toCreate_1,
      ],
      Cookie,
    );
    await WorkspacesHelper.create(
      [
        toCreate_2,
      ],
      Cookie,
    );

    const response = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.GET, {
      headers: {
        Cookie,
      },
      method: "GET",
    });

    const body: WorkspacesGetResponse = await response.json();
    expect(response.status).toBe(200);
    expect(body).toHaveLength(2);

    expect(body[0]?.afterId).toBe(toCreate_1.afterId);
    expect(body[0]?.createdAt).toBe(toCreate_1.createdAt);
    expect(body[0]?.description).toBe(toCreate_1.description);
    expect(body[0]?.id)._toBeUUIDv4();
    expect(body[0]?.name).toBe(toCreate_1.name);
    expect(body[0]?.progressBar).toBe(toCreate_1.progressBar);
    expect(body[0]?.type).toBe(toCreate_1.type);
    expect(body[0]?.updatedAt).toBe(toCreate_1.updatedAt);
    expect(body[0]?.userId).toBe(toCreate_1.userId);

    expect(body[1]?.afterId).toBe(toCreate_2.afterId);
    expect(body[1]?.createdAt).toBe(toCreate_2.createdAt);
    expect(body[1]?.description).toBe(toCreate_2.description);
    expect(body[1]?.id)._toBeUUIDv4();
    expect(body[1]?.name).toBe(toCreate_2.name);
    expect(body[1]?.progressBar).toBe(toCreate_2.progressBar);
    expect(body[1]?.type).toBe(toCreate_2.type);
    expect(body[1]?.updatedAt).toBe(toCreate_2.updatedAt);
    expect(body[1]?.userId).toBe(toCreate_2.userId);
  });

  it("should return filtered workspaces by type", async ({ expect }) => {
    const { Cookie, user } = await UsersHelper.register({
      password: "get_workspace_2",
      username: "get_workspace_2",
    });

    const toCreate_1 = WorkspacesHelper.createBaseData(user.id, {
      name: "workspace_filtered_1",
    });
    const toCreate_2 = WorkspacesHelper.createBaseData(user.id, {
      name: "workspace_filtered_2",
    });

    await WorkspacesHelper.create(
      [
        toCreate_1,
      ],
      Cookie,
    );
    await WorkspacesHelper.create(
      [
        toCreate_2,
      ],
      Cookie,
    );

    const response = await ApiHelper.fetch(
      `${WORKSPACES_ENDPOINTS.GET}?type=notes`,
      {
        headers: {
          Cookie,
        },
        method: "GET",
      },
    );

    const body: WorkspacesGetResponse = await response.json();
    expect(response.status).toBe(200);
    expect(body).toHaveLength(2);

    expect(body[0]?.afterId).toBe(toCreate_1.afterId);
    expect(body[0]?.createdAt).toBe(toCreate_1.createdAt);
    expect(body[0]?.description).toBe(toCreate_1.description);
    expect(body[0]?.id)._toBeUUIDv4();
    expect(body[0]?.name).toBe(toCreate_1.name);
    expect(body[0]?.progressBar).toBe(toCreate_1.progressBar);
    expect(body[0]?.type).toBe(toCreate_1.type);
    expect(body[0]?.updatedAt).toBe(toCreate_1.updatedAt);
    expect(body[0]?.userId).toBe(toCreate_1.userId);

    expect(body[1]?.afterId).toBe(toCreate_2.afterId);
    expect(body[1]?.createdAt).toBe(toCreate_2.createdAt);
    expect(body[1]?.description).toBe(toCreate_2.description);
    expect(body[1]?.id)._toBeUUIDv4();
    expect(body[1]?.name).toBe(toCreate_2.name);
    expect(body[1]?.progressBar).toBe(toCreate_2.progressBar);
    expect(body[1]?.type).toBe(toCreate_2.type);
    expect(body[1]?.updatedAt).toBe(toCreate_2.updatedAt);
    expect(body[1]?.userId).toBe(toCreate_2.userId);
  });

  it("should return empty array when user has no workspaces", async ({
    expect,
  }) => {
    const { Cookie } = await UsersHelper.register({
      password: "get_workspace_empty",
      username: "get_workspace_empty",
    });

    const response = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.GET, {
      headers: {
        Cookie,
      },
      method: "GET",
    });

    const body: WorkspacesGetResponse = await response.json();
    expect(response.status).toBe(200);
    expect(body).toHaveLength(0);
  });

  it("should return 401 without auth", async ({ expect }) => {
    const response = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.GET, {
      method: "GET",
    });

    expect(response.status).toBe(401);
    expect(response.statusText).toBe("Unauthorized");
  });

  it("should return 400 with invalid type", async ({ expect }) => {
    const { Cookie } = await UsersHelper.register({
      password: "get_workspace_invalid",
      username: "get_workspace_invalid",
    });

    const response = await ApiHelper.fetch(
      `${WORKSPACES_ENDPOINTS.GET}?type=invalid`,
      {
        headers: {
          Cookie,
        },
        method: "GET",
      },
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe("Invalid workspace type");
  });

  it("should return 400 with unexpected query parameter", async ({
    expect,
  }) => {
    const { Cookie } = await UsersHelper.register({
      password: "get_workspace_unexpected",
      username: "get_workspace_unexpected",
    });

    const response = await ApiHelper.fetch(
      `${WORKSPACES_ENDPOINTS.GET}?type=notes&foo=bar`,
      {
        headers: {
          Cookie,
        },
        method: "GET",
      },
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe('Unrecognized key: "foo"');
  });
});
