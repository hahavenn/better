import { describe, it } from "vitest";

import type { WorkspacesGetResponse } from "~~/shared/apiResponses/workspaces/get.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";

describe(WORKSPACES_ENDPOINTS.GET, () => {
  describe("type", () => {
    it("should return filtered workspaces by type", async ({ expect }) => {
      const { Cookie, user } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const toCreate_1 = WorkspacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
      });
      const toCreate_2 = WorkspacesHelper.notes.createBaseData(user.id, {
        createdAt: "2026-04-26T15:49:30.473Z",
        name: ApiHelper.generate(),
        updatedAt: "2026-04-26T15:49:30.473Z",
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

      const workspace_1 = body[0];
      const workspace_2 = body[1];
      if (!(workspace_1 && workspace_2)) {
        throw new Error("Workspaces not found");
      }

      WorkspacesHelper.expectToMatch(toCreate_1, workspace_1);
      WorkspacesHelper.expectToMatch(toCreate_2, workspace_2);
    });

    it("should fail with invalid type", async ({ expect }) => {
      const { Cookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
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
  });

  describe("baseSettings", () => {
    it("should return workspaces with baseSettings", async ({ expect }) => {
      const { Cookie, user } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const toCreate = WorkspacesHelper.notes.createBaseData(user.id, {
        baseSettings: {
          pinned: true,
        },
        name: ApiHelper.generate(),
      });

      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      const { status, workspaces } = await WorkspacesHelper.get(Cookie);
      expect(status).toBe(200);
      expect(workspaces).toHaveLength(1);

      const workspace = workspaces[0];
      if (!workspace) {
        throw new Error("Workspace not found");
      }

      expect(workspace.baseSettings).toStrictEqual({
        pinned: true,
      });
    });
  });

  describe("auth", () => {
    it("should fail without auth", async ({ expect }) => {
      const response = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.GET, {
        method: "GET",
      });

      expect(response.status).toBe(401);
      expect(response.statusText).toBe("Unauthorized");
    });
  });

  describe("other", () => {
    it("should return all workspaces without filters", async ({ expect }) => {
      const { Cookie, user } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const toCreate_1 = WorkspacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
      });
      const toCreate_2 = WorkspacesHelper.notes.createBaseData(user.id, {
        createdAt: "2026-04-26T15:49:30.473Z",
        name: ApiHelper.generate(),
        updatedAt: "2026-04-26T15:49:30.473Z",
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

      const { status, workspaces } = await WorkspacesHelper.get(Cookie);
      expect(status).toBe(200);
      expect(workspaces).toHaveLength(2);

      const workspace_1 = workspaces[0];
      const workspace_2 = workspaces[1];
      if (!(workspace_1 && workspace_2)) {
        throw new Error("Workspaces not found");
      }

      WorkspacesHelper.expectToMatch(toCreate_1, workspace_1);
      WorkspacesHelper.expectToMatch(toCreate_2, workspace_2);
    });

    it("should not return workspaces with settings key", async ({ expect }) => {
      const { Cookie, user } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const toCreate = WorkspacesHelper.notes.createBaseData(user.id, {
        name: ApiHelper.generate(),
      });

      await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );

      const { status, workspaces } = await WorkspacesHelper.get(Cookie);
      expect(status).toBe(200);
      expect(workspaces).toHaveLength(1);

      const workspace = workspaces[0];
      if (!workspace) {
        throw new Error("Workspace not found");
      }

      // Type-specific settings come only with the full workspace - the list
      // response carries no `settings` key at all
      expect("settings" in workspace).toBe(false);
    });

    it("should return empty array when user has no workspaces", async ({
      expect,
    }) => {
      const { Cookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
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

    it("should fail with unexpected query parameter", async ({ expect }) => {
      const { Cookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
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
});
