import { beforeAll, describe, it } from "vitest";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";
import {
  MAX_WORKSPACE_DESCRIPTION,
  MAX_WORKSPACE_NAME,
} from "~~/shared/constants/workspaces/index.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";

describe(WORKSPACES_ENDPOINTS.CREATE, () => {
  let user: Awaited<ReturnType<typeof UsersHelper.register>>["user"];
  let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];

  beforeAll(async () => {
    const { Cookie: c, user: u } = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });

    user = u;
    Cookie = c;
  });

  describe("name", () => {
    it("shouldn't create workspace without name", async ({ expect }) => {
      const description = ApiHelper.generate();

      const { name, ...toCreate } = WorkspacesHelper.createBaseData(user.id, {
        description,
      });

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe("Workspace name must be string");

      await WorkspacesHelper.ensureNotInDb({
        description,
      });
    });
    it("shouldn't create workspace with incorrect name", async ({ expect }) => {
      const description = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.createBaseData(user.id, {
          description,
        }),
        name: 1,
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe("Workspace name must be string");

      await WorkspacesHelper.ensureNotInDb({
        description,
      });
    });
    it("shouldn't create workspace with name longer than max", async ({
      expect,
    }) => {
      const name = "n".repeat(MAX_WORKSPACE_NAME + 1);

      const toCreate = WorkspacesHelper.createBaseData(user.id, {
        name,
      });

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        `Max workspace name length is ${MAX_WORKSPACE_NAME}`,
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("description", () => {
    it("shouldn't create workspace without description", async ({ expect }) => {
      const name = ApiHelper.generate();

      const { description, ...toCreate } = WorkspacesHelper.createBaseData(
        user.id,
        {
          name,
        },
      );

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Workspace description must be string",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
    it("shouldn't create workspace with incorrect description", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.createBaseData(user.id, {
          name,
        }),
        description: 1,
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Workspace description must be string",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
    it("shouldn't create workspace with description longer than max", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = WorkspacesHelper.createBaseData(user.id, {
        description: "d".repeat(MAX_WORKSPACE_DESCRIPTION + 1),
        name,
      });

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        `Max workspace description length is ${MAX_WORKSPACE_DESCRIPTION}`,
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("type", () => {
    it("shouldn't create workspace without type", async ({ expect }) => {
      const name = ApiHelper.generate();

      const { type, ...toCreate } = WorkspacesHelper.createBaseData(user.id, {
        name,
      });

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe("Incorrect workspace type");

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
    it("shouldn't create workspace with incorrect type", async ({ expect }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.createBaseData(user.id, {
          name,
        }),
        type: "_incorrect_type",
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe("Incorrect workspace type");

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("values", () => {
    it("shouldn't create workspace with values not array", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.createBaseData(user.id, {
          name,
        }),
        values: "not_array",
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Note workspace's values must be notes to create",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("userId", () => {
    it("shouldn't create workspace without userId", async ({ expect }) => {
      const name = ApiHelper.generate();

      const { userId, ...toCreate } = WorkspacesHelper.createBaseData(user.id, {
        name,
      });

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "User's id must be uuid v4 string",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
    it("shouldn't create workspace with incorrect userId", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = WorkspacesHelper.createBaseData(user.id, {
        name,
        userId: "1",
      });

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "User's id must be uuid v4 string",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("afterId", () => {
    it("shouldn't create workspace without afterId", async ({ expect }) => {
      const name = ApiHelper.generate();

      const { afterId, ...toCreate } = WorkspacesHelper.createBaseData(
        user.id,
        {
          name,
        },
      );

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Workspace's afterId must be uuid v4 string or null",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create workspace with incorrect afterId", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = WorkspacesHelper.createBaseData(user.id, {
        afterId: "1",
        name,
      });

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Workspace's afterId must be uuid v4 string or null",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });

    it("should create workspace with non-existing afterId and set it to null", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = WorkspacesHelper.createBaseData(user.id, {
        afterId: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        name,
      });

      const { data: body, status } = await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );
      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);
      expect(body.success[0]?.id)._toBeUUIDv4();

      const workspaceId = body.success[0]?.id;

      const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);

      expect(workspace.afterId).toBeNull();
      WorkspacesHelper.expectToMatch(
        {
          ...toCreate,
          afterId: null,
        },
        workspace,
      );
    });

    it("should create multiple workspaces in one request with set afterId", async ({
      expect,
    }) => {
      const toCreate = [
        WorkspacesHelper.createBaseData(user.id),
        WorkspacesHelper.createBaseData(user.id),
      ];

      const { data: body, status } = await WorkspacesHelper.create(
        toCreate,
        Cookie,
      );
      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(2);

      const workspaceId_1 = body.success[0]?.id;
      const workspaceId_2 = body.success[1]?.id;
      expect(body.success[0]?.id)._toBeUUIDv4();
      expect(body.success[1]?.id)._toBeUUIDv4();
      if (!(workspaceId_1 && workspaceId_2)) {
        throw new Error("WorkspaceId not defined");
      }

      const workspace_1 = await WorkspacesHelper.getByIdFromDb(workspaceId_1);
      const workspace_2 = await WorkspacesHelper.getByIdFromDb(workspaceId_2);
      if (!(workspace_1 && workspace_2)) {
        throw new Error("Workspace is undefined");
      }

      const toCreate_1 = toCreate[0];
      const toCreate_2 = toCreate[1];
      if (!(toCreate_1 && toCreate_2)) {
        throw new Error("Workspace to create not defined");
      }

      WorkspacesHelper.expectToMatch(toCreate_1, workspace_1);

      expect(workspace_2.afterId).toBe(workspace_1.id);
      WorkspacesHelper.expectToMatch(toCreate_2, workspace_2);

      expect(workspace_1.id).not.toBe(workspace_2.id);
    });

    it("should create multiple workspaces in two requests with set afterId", async ({
      expect,
    }) => {
      const toCreate = [
        WorkspacesHelper.createBaseData(user.id),
        WorkspacesHelper.createBaseData(user.id),
      ] as const;

      const { data: body_1, status: status_1 } = await WorkspacesHelper.create(
        [
          toCreate[0],
        ],
        Cookie,
      );
      expect(status_1).toBe(201);

      const workspaceId_1 = body_1.success[0]?.id;
      if (!workspaceId_1) {
        throw new Error("WorkspaceId not defined");
      }

      const { data: body_2 } = await WorkspacesHelper.create(
        [
          {
            ...toCreate[1],
            afterId: workspaceId_1,
          },
        ],
        Cookie,
      );

      const workspaceId_2 = body_2.success[0]?.id;

      const workspace_2 = await WorkspacesHelper.getByIdFromDb(workspaceId_2);

      expect(workspace_2.afterId).toBe(workspaceId_1);
      WorkspacesHelper.expectToMatch(
        {
          ...toCreate[1],
          afterId: workspaceId_1,
        },
        workspace_2,
      );
      expect(workspaceId_1).not.toBe(workspaceId_2);
    });
  });

  describe("tempId", () => {
    it("should create workspace with tempId", async ({ expect }) => {
      const toCreate = WorkspacesHelper.createBaseData(user.id, {
        tempId: "temp_1",
      });

      const { data: body, status } = await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );
      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);
      expect(body.success[0]?.id)._toBeUUIDv4();
      expect(body.success[0]?.tempId).toBe(toCreate.tempId);

      const workspaceId = body.success[0]?.id;

      const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);

      WorkspacesHelper.expectToMatch(toCreate, workspace);
    });

    it("should create workspace without tempId", async ({ expect }) => {
      const toCreate = WorkspacesHelper.createBaseData(user.id);

      const { data: body, status } = await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );
      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);
      expect(body.success[0]?.id)._toBeUUIDv4();

      const workspaceId = body.success[0]?.id;

      const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);

      WorkspacesHelper.expectToMatch(toCreate, workspace);
    });
  });

  describe("createdAt & updatedAt", () => {
    it("shouldn't create workspace without createdAt", async ({ expect }) => {
      const name = ApiHelper.generate();

      const { createdAt, ...toCreate } = WorkspacesHelper.createBaseData(
        user.id,
        {
          name,
        },
      );

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Workspace's createdAt property must be ISO date string",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create workspace with incorrect createdAt", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = WorkspacesHelper.createBaseData(user.id, {
        createdAt: "123",
        name,
      });

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Workspace's createdAt property must be ISO date string",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create workspace with createdAt without milliseconds", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = WorkspacesHelper.createBaseData(user.id, {
        createdAt: "2026-04-26T15:49:30Z",
        name,
      });

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Workspace's createdAt property must be ISO date string",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create workspace with updatedAt but without createdAt", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = WorkspacesHelper.createBaseData(user.id, {
        createdAt: null,
        name,
        updatedAt: "2026-04-26T15:49:30.472Z",
      });

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Cannot specify updatedAt without createdAt",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create workspace without updatedAt", async ({ expect }) => {
      const name = ApiHelper.generate();

      const { updatedAt, ...toCreate } = WorkspacesHelper.createBaseData(
        user.id,
        {
          name,
        },
      );

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Workspace's updatedAt property must be ISO date string",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create workspace with incorrect updatedAt", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = WorkspacesHelper.createBaseData(user.id, {
        name,
        updatedAt: "123",
      });

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Workspace's updatedAt property must be ISO date string",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create workspace with updatedAt without milliseconds", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = WorkspacesHelper.createBaseData(user.id, {
        name,
        updatedAt: "2026-04-26T15:49:30Z",
      });

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Workspace's updatedAt property must be ISO date string",
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("auth", () => {
    it("shouldn't create workspace with unauthorized user", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = WorkspacesHelper.createBaseData(user.id, {
        createdAt: null,
        description: null,
        name,
        updatedAt: null,
      });

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(401);
      expect(createResponse.statusText).toBe("Unauthorized");

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create workspace with another user's userId", async ({
      expect,
    }) => {
      const { user: foreignUser } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const name = ApiHelper.generate();

      const toCreate = WorkspacesHelper.createBaseData(foreignUser.id, {
        name,
      });

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(403);
      expect(createResponse.statusText).toBe("Forbidden to create");

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });
  });

  describe("combined", () => {
    it("should create workspace with null optional properties", async ({
      expect,
    }) => {
      const toCreate = WorkspacesHelper.createBaseData(user.id, {
        createdAt: null,
        description: null,
        name: null,
        updatedAt: null,
      });

      const { data: body, status } = await WorkspacesHelper.create(
        [
          toCreate,
        ],
        Cookie,
      );
      expect(status).toBe(201);

      expect(body.failed.length).toBe(0);
      expect(body.success.length).toBe(1);
      expect(body.success[0]?.id)._toBeUUIDv4();

      const workspaceId = body.success[0]?.id;

      const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);

      WorkspacesHelper.expectToMatch(toCreate, workspace);
    });
  });

  describe("other", () => {
    it("shouldn't create workspace with unexpected property", async ({
      expect,
    }) => {
      const name = ApiHelper.generate();

      const toCreate = {
        ...WorkspacesHelper.createBaseData(user.id, {
          name,
        }),
        unexpectedProperty: "unexpected",
      };

      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify([
            toCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        'Unrecognized key: "unexpectedProperty"',
      );

      await WorkspacesHelper.ensureNotInDb({
        name,
      });
    });

    it("shouldn't create workspaces with body not array", async ({
      expect,
    }) => {
      const createResponse = await ApiHelper.fetch(
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: JSON.stringify({}),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );

      expect(createResponse.status).toBe(400);
      expect(createResponse.statusText).toBe(
        "Expected data - array of workspaces to create",
      );
    });
  });
});
