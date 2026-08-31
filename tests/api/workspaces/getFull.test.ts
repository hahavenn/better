import { beforeAll, describe, it } from "vitest";

import type { WorkspacesGetFullResponse } from "~~/shared/apiResponses/workspaces/getFull.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces.js";

import ApiHelper from "../../helpers/api/index.js";
import UsersHelper from "../../helpers/users/index.js";
import WorkspacesHelper from "../../helpers/workspaces/index.js";

describe(WORKSPACES_ENDPOINTS.GET_FULL.name, () => {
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

  it("should return full workspace with empty values", async ({ expect }) => {
    const workspaceId = await WorkspacesHelper.createOne(Cookie, userId);

    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.GET_FULL(workspaceId),
      {
        headers: {
          Cookie,
        },
        method: "GET",
      },
    );

    const body: WorkspacesGetFullResponse = await response.json();
    expect(response.status).toBe(200);
    expect(body.afterId).toBeNull();
    expect(body.createdAt)._toBeISODate();
    expect(body.description).toBe("Description_1");
    expect(body.id)._toBeUUIDv4();
    expect(body.name).toBe("Name_1");
    expect(body.progressBar).toBe(false);
    expect(body.type).toBe("notes");
    expect(body.updatedAt)._toBeISODate();
    expect(body.userId).toBe(userId);

    expect(body.values).toHaveLength(0);
  });

  it("should fail without auth", async ({ expect }) => {
    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.GET_FULL("ec300de8-1cd5-4607-8a7b-6bf598f0fb61"),
      {
        method: "GET",
      },
    );

    expect(response.status).toBe(401);
    expect(response.statusText).toBe("Unauthorized");
  });

  it("should fail with invalid workspace id", async ({ expect }) => {
    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.GET_FULL("invalid_id"),
      {
        headers: {
          Cookie,
        },
        method: "GET",
      },
    );

    expect(response.status).toBe(400);
    expect(response.statusText).toBe("Workspace's id must be uuid v4 string");
  });

  it("should fail when workspace doesn't exist", async ({ expect }) => {
    const response = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.GET_FULL("ec300de8-1cd5-4607-8a7b-6bf598f0fb61"),
      {
        headers: {
          Cookie,
        },
        method: "GET",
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
      WORKSPACES_ENDPOINTS.GET_FULL(workspaceId),
      {
        headers: {
          Cookie: foreignCookie,
        },
        method: "GET",
      },
    );

    expect(response.status).toBe(404);
    expect(response.statusText).toBe("Workspace not found");
  });
});
