import { beforeAll, describe, it } from "vitest";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";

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

  describe("auth", () => {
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

    it("should fail when workspace belongs to another user", async ({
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

  describe("other", () => {
    it("should return full workspace with empty values", async ({ expect }) => {
      const toCreate = WorkspacesHelper.notes.createBaseData(userId);

      const { data: createBody, status: createStatus } =
        await WorkspacesHelper.create(
          [
            toCreate,
          ],
          Cookie,
        );
      expect(createStatus).toBe(201);

      const workspaceId = createBody.success[0]?.id;
      if (!workspaceId) {
        throw new Error("Workspace not created");
      }

      const { status, workspace } = await WorkspacesHelper.getById(
        Cookie,
        workspaceId,
      );
      expect(status).toBe(200);
      expect(workspace.baseSettings).toStrictEqual({
        pinned: false,
      });
      WorkspacesHelper.expectToMatch(toCreate, workspace);

      expect(workspace.values).toHaveLength(0);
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
  });
});
