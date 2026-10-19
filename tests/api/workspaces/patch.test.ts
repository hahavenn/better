import { beforeAll, describe, it } from "vitest";

import type {
  WorkspaceBase,
  WorkspaceDataToUpdate,
} from "~~/shared/types/workspaces/core.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";
import {
  MAX_WORKSPACE_DESCRIPTION,
  MAX_WORKSPACE_NAME,
} from "~~/shared/constants/workspaces/index.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";

describe(WORKSPACES_ENDPOINTS.PATCH.name, () => {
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

  describe("id", () => {
    it("should fail with forbidden id property", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
        {
          body: JSON.stringify({
            id: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe('Unrecognized key: "id"');

      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
    });
  });

  describe("name", () => {
    it("should update workspace name", async ({ expect }) => {
      const nameAfter: WorkspaceBase["name"] = ApiHelper.generate();

      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await WorkspacesHelper.patch(
        workspaceId,
        {
          name: nameAfter,
        },
        Cookie,
      );

      expect(response.status).toBe(204);

      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

      WorkspacesHelper.expectToMatch(
        {
          ...workspaceBefore,
          id: null,
          name: nameAfter,
          updatedAt: null,
        },
        workspaceAfter,
      );
      expect(workspaceAfter.updatedAt).not.toBe(workspaceBefore.updatedAt);
    });

    it("should fail with non-string name", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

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

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
    });

    it("should fail with name longer than max", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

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

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
    });
  });

  describe("description", () => {
    it("should update workspace description", async ({ expect }) => {
      const descriptionAfter: WorkspaceBase["description"] =
        ApiHelper.generate();

      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await WorkspacesHelper.patch(
        workspaceId,
        {
          description: descriptionAfter,
        },
        Cookie,
      );

      expect(response.status).toBe(204);

      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

      WorkspacesHelper.expectToMatch(
        {
          ...workspaceBefore,
          id: null,
          description: descriptionAfter,
          updatedAt: null,
        },
        workspaceAfter,
      );
      expect(workspaceAfter.updatedAt).not.toBe(workspaceBefore.updatedAt);
    });

    it("should fail with non-string description", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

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

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
    });

    it("should fail with description longer than max", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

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

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
    });
  });

  describe("type", () => {
    it("should fail with forbidden type property", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
        {
          body: JSON.stringify({
            type: "notes",
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe('Unrecognized key: "type"');

      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
    });
  });

  describe("baseSettings", () => {
    it("should update workspace pinned", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await WorkspacesHelper.patch(
        workspaceId,
        {
          baseSettings: {
            pinned: true,
          },
        },
        Cookie,
      );

      expect(response.status).toBe(204);

      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

      WorkspacesHelper.expectToMatch(
        {
          ...workspaceBefore,
          id: null,
          baseSettings: {
            pinned: true,
          },
          updatedAt: null,
        },
        workspaceAfter,
      );
      expect(workspaceAfter.updatedAt).not.toBe(workspaceBefore.updatedAt);
    });

    it("should fail with invalid baseSettings", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
        {
          body: JSON.stringify({
            baseSettings: 1,
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe(
        "Workspace baseSettings must be an object with pinned boolean",
      );

      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
    });

    it("should fail with invalid pinned", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
        {
          body: JSON.stringify({
            baseSettings: {
              pinned: 1,
            },
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Workspace pinned must be boolean");

      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
    });
  });

  describe("userId", () => {
    it("should fail with forbidden userId property", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
        {
          body: JSON.stringify({
            userId,
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe('Unrecognized key: "userId"');

      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("should update workspace with provided updatedAt", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const updatedAtAfter: WorkspaceBase["updatedAt"] =
        "2026-05-02T10:00:00.000Z";

      const response = await WorkspacesHelper.patch(
        workspaceId,
        {
          updatedAt: updatedAtAfter,
        },
        Cookie,
      );

      expect(response.status).toBe(204);

      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

      WorkspacesHelper.expectToMatch(
        {
          ...workspaceBefore,
          id: null,
          updatedAt: updatedAtAfter,
        },
        workspaceAfter,
      );
    });

    it("should set updatedAt to current time when not provided", async ({
      expect,
    }) => {
      const nameAfter: WorkspaceBase["name"] = ApiHelper.generate();

      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await WorkspacesHelper.patch(
        workspaceId,
        {
          name: nameAfter,
        },
        Cookie,
      );

      expect(response.status).toBe(204);

      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

      WorkspacesHelper.expectToMatch(
        {
          ...workspaceBefore,
          id: null,
          name: nameAfter,
          updatedAt: null,
        },
        workspaceAfter,
      );
      expect(
        new Date(workspaceAfter.updatedAt ?? "").getTime(),
      ).toBeGreaterThan(new Date(workspaceBefore.updatedAt ?? "").getTime());
    });

    it("should fail with invalid updatedAt", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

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

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
    });

    it("should fail with updatedAt without milliseconds", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
        {
          body: JSON.stringify({
            updatedAt: "2026-05-02T10:00:00Z",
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

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
    });

    it("should fail with forbidden createdAt property", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
        {
          body: JSON.stringify({
            createdAt: "2026-04-26T15:49:30.472Z",
          }),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe('Unrecognized key: "createdAt"');

      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
    });
  });

  describe("auth", () => {
    it("should fail without auth", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
        {
          body: JSON.stringify({
            name: ApiHelper.generate(),
          }),
          method: "PATCH",
        },
      );

      expect(response.status).toBe(401);
      expect(response.statusText).toBe("Unauthorized");

      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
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

      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const response = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.PATCH(workspaceBefore.id),
        {
          body: JSON.stringify({
            name: ApiHelper.generate(),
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

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
    });
  });

  describe("combined", () => {
    it("should update workspace with all allowed properties", async ({
      expect,
    }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

      const workspaceBefore = await WorkspacesHelper.getByIdFromDb(workspaceId);

      const baseSettings: WorkspaceBase["baseSettings"] = {
        pinned: true,
      };
      const description: WorkspaceBase["description"] = ApiHelper.generate();
      const name: WorkspaceBase["name"] = ApiHelper.generate();
      const updatedAt: WorkspaceBase["updatedAt"] = "2026-05-01T10:00:00.000Z";

      const toUpdate: WorkspaceDataToUpdate = {
        baseSettings,
        description,
        name,
        updatedAt,
      };

      const response = await WorkspacesHelper.patch(
        workspaceId,
        toUpdate,
        Cookie,
      );

      expect(response.status).toBe(204);

      const workspaceAfter = await WorkspacesHelper.getByIdFromDb(workspaceId);

      WorkspacesHelper.expectToMatch(
        {
          ...workspaceBefore,
          id: null,
          baseSettings,
          description,
          name,
          updatedAt,
        },
        workspaceAfter,
      );
    });
  });

  describe("other", () => {
    it("should fail when workspace doesn't exist", async ({ expect }) => {
      const response = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.PATCH("ec300de8-1cd5-4607-8a7b-6bf598f0fb61"),
        {
          body: JSON.stringify({
            name: ApiHelper.generate(),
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

    it("should fail with invalid workspace id", async ({ expect }) => {
      const response = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.PATCH("invalid_id"),
        {
          body: JSON.stringify({
            name: ApiHelper.generate(),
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

    it("should fail without body", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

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

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
    });

    it("should fail with empty body", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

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

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
    });

    it("should fail with unexpected property", async ({ expect }) => {
      const workspaceId = await WorkspacesHelper.notes.createOne(
        Cookie,
        userId,
      );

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

      expect(workspaceAfter).toStrictEqual(workspaceBefore);
    });
  });
});
