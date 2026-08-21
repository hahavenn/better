import { beforeAll, describe, it } from "vitest";

import type { WorkspacesCreateResponse } from "~~/shared/apiResponses/workspaces/create.js";

import {
  MAX_WORKSPACE_DESCRIPTION,
  MAX_WORKSPACE_NAME,
  WORKSPACES_ENDPOINTS,
} from "~~/shared/constants/workspaces.js";

import ApiHelper from "../../../helpers/api/index.js";
import UsersHelper from "../../../helpers/users/index.js";
import WorkspacesHelper from "../../../helpers/workspaces/index.js";

describe(WORKSPACES_ENDPOINTS.CREATE, () => {
  let user: Awaited<ReturnType<typeof UsersHelper.register>>["user"];
  let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];

  beforeAll(async () => {
    const { Cookie: c, user: u } = await UsersHelper.register({
      password: "create_workspace_1",
      username: "create_workspace_1",
    });

    user = u;
    Cookie = c;
  });

  it("should create workspace with tempId", async ({ expect }) => {
    const toCreate = WorkspacesHelper.createBaseData(user.id, {
      tempId: "temp_1",
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    const body: WorkspacesCreateResponse = await createResponse.json();
    expect(createResponse.status).toBe(201);

    expect(body.failed.length).toBe(0);
    expect(body.success.length).toBe(1);
    expect(body.success[0]?.id)._toBeUUIDv4();
    expect(body.success[0]?.tempId).toBe(toCreate.tempId);

    const workspaceId = body.success[0]?.id;

    const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspace?.afterId).toBeNull();
    expect(workspace?.createdAt).toBe(toCreate.createdAt);
    expect(workspace?.description).toBe(toCreate.description);
    expect(workspace?.id).toBe(workspaceId);
    expect(workspace?.name).toBe(toCreate.name);
    expect(workspace?.progressBar).toBe(toCreate.progressBar);
    expect(workspace?.type).toBe(toCreate.type);
    expect(workspace?.updatedAt).toBe(toCreate.updatedAt);
    expect(workspace?.userId).toBe(toCreate.userId);
  });

  it("should create workspace without tempId", async ({ expect }) => {
    const toCreate = WorkspacesHelper.createBaseData(user.id);

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    const body: WorkspacesCreateResponse = await createResponse.json();
    expect(createResponse.status).toBe(201);

    expect(body.failed.length).toBe(0);
    expect(body.success.length).toBe(1);
    expect(body.success[0]?.id)._toBeUUIDv4();

    const workspaceId = body.success[0]?.id;

    const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspace?.afterId).toBeNull();
    expect(workspace?.createdAt).toBe(toCreate.createdAt);
    expect(workspace?.description).toBe(toCreate.description);
    expect(workspace?.id).toBe(workspaceId);
    expect(workspace?.name).toBe(toCreate.name);
    expect(workspace?.progressBar).toBe(toCreate.progressBar);
    expect(workspace?.type).toBe(toCreate.type);
    expect(workspace?.updatedAt).toBe(toCreate.updatedAt);
    expect(workspace?.userId).toBe(toCreate.userId);
  });

  it("should create workspace with null optional properties", async ({
    expect,
  }) => {
    const toCreate = WorkspacesHelper.createBaseData(user.id, {
      createdAt: null,
      description: null,
      name: null,
      updatedAt: null,
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    const body: WorkspacesCreateResponse = await createResponse.json();
    expect(createResponse.status).toBe(201);

    expect(body.failed.length).toBe(0);
    expect(body.success.length).toBe(1);
    expect(body.success[0]?.id)._toBeUUIDv4();

    const workspaceId = body.success[0]?.id;

    const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspace?.afterId).toBeNull();
    expect(workspace?.createdAt)._toBeISODate();
    expect(workspace?.description).toBe(toCreate.description);
    expect(workspace?.id).toBe(workspaceId);
    expect(workspace?.name).toBe(toCreate.name);
    expect(workspace?.progressBar).toBe(toCreate.progressBar);
    expect(workspace?.type).toBe(toCreate.type);
    expect(workspace?.updatedAt)._toBeISODate();
    expect(workspace?.userId).toBe(toCreate.userId);
  });

  it("shouldn't create workspace with unauthorized user", async ({
    expect,
  }) => {
    const name = "create_workspace_with_unauthorized_user";

    const toCreate = WorkspacesHelper.createBaseData(user.id, {
      createdAt: null,
      description: null,
      name,
      updatedAt: null,
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      method: "POST",
    });

    expect(createResponse.status).toBe(401);
    expect(createResponse.statusText).toBe("Unauthorized");

    await WorkspacesHelper.ensureNotInDb({
      name,
    });
  });

  it("shouldn't create workspace without type", async ({ expect }) => {
    const name = "create workspace without type";

    const { type, ...toCreate } = WorkspacesHelper.createBaseData(user.id, {
      name,
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("Incorrect workspace type");

    await WorkspacesHelper.ensureNotInDb({
      name,
    });
  });
  it("shouldn't create workspace with incorrect type", async ({ expect }) => {
    const name = "create workspace with incorrect type";

    const toCreate = {
      ...WorkspacesHelper.createBaseData(user.id, {
        name,
      }),
      type: "_incorrect_type",
    };

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("Incorrect workspace type");

    await WorkspacesHelper.ensureNotInDb({
      name,
    });
  });

  it("shouldn't create workspace without progressBar", async ({ expect }) => {
    const name = "create workspace without progressBar";

    const { progressBar, ...toCreate } = WorkspacesHelper.createBaseData(
      user.id,
      {
        name,
      },
    );

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Workspace progressBar must be boolean",
    );

    await WorkspacesHelper.ensureNotInDb({
      name,
    });
  });
  it("shouldn't create workspace with incorrect progressBar", async ({
    expect,
  }) => {
    const name = "create workspace with incorrect progressBar";

    const toCreate = {
      ...WorkspacesHelper.createBaseData(user.id, {
        name,
      }),
      progressBar: "_incorrect_type",
    };

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Workspace progressBar must be boolean",
    );

    await WorkspacesHelper.ensureNotInDb({
      name,
    });
  });

  it("shouldn't create workspace without userId", async ({ expect }) => {
    const name = "create workspace without userId";

    const { userId, ...toCreate } = WorkspacesHelper.createBaseData(user.id, {
      name,
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("User's id must be uuid v4 string");

    await WorkspacesHelper.ensureNotInDb({
      name,
    });
  });
  it("shouldn't create workspace with incorrect userId", async ({ expect }) => {
    const name = "create workspace with incorrect userId";

    const toCreate = WorkspacesHelper.createBaseData(user.id, {
      name,
      userId: "1",
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("User's id must be uuid v4 string");

    await WorkspacesHelper.ensureNotInDb({
      name,
    });
  });

  it("shouldn't create workspace without createdAt", async ({ expect }) => {
    const name = "create workspace without createdAt";

    const { createdAt, ...toCreate } = WorkspacesHelper.createBaseData(
      user.id,
      {
        name,
      },
    );

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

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
    const name = "create workspace with incorrect createdAt";

    const toCreate = WorkspacesHelper.createBaseData(user.id, {
      createdAt: "123",
      name,
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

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
    const name = "create workspace with updatedAt but without createdAt";

    const toCreate = WorkspacesHelper.createBaseData(user.id, {
      createdAt: null,
      name,
      updatedAt: "2026-04-26T15:49:30.472Z",
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Cannot specify updatedAt without createdAt",
    );

    await WorkspacesHelper.ensureNotInDb({
      name,
    });
  });
  it("shouldn't create workspace without updatedAt", async ({ expect }) => {
    const name = "create workspace without updatedAt";

    const { updatedAt, ...toCreate } = WorkspacesHelper.createBaseData(
      user.id,
      {
        name,
      },
    );

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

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
    const name = "create workspace with incorrect updatedAt";

    const toCreate = WorkspacesHelper.createBaseData(user.id, {
      name,
      updatedAt: "123",
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Workspace's updatedAt property must be ISO date string",
    );

    await WorkspacesHelper.ensureNotInDb({
      name,
    });
  });

  it("shouldn't create workspace without name", async ({ expect }) => {
    const description = "create workspace without name";

    const { name, ...toCreate } = WorkspacesHelper.createBaseData(user.id, {
      description,
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("Workspace name must be string");

    await WorkspacesHelper.ensureNotInDb({
      description,
    });
  });
  it("shouldn't create workspace with incorrect name", async ({ expect }) => {
    const description = "create workspace with incorrect name";

    const toCreate = {
      ...WorkspacesHelper.createBaseData(user.id, {
        description,
      }),
      name: 1,
    };

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("Workspace name must be string");

    await WorkspacesHelper.ensureNotInDb({
      description,
    });
  });
  it("should create workspace with max name length", async ({ expect }) => {
    const name = "n".repeat(MAX_WORKSPACE_NAME);

    const toCreate = WorkspacesHelper.createBaseData(user.id, {
      name,
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    const body: WorkspacesCreateResponse = await createResponse.json();
    expect(createResponse.status).toBe(201);

    expect(body.failed.length).toBe(0);
    expect(body.success.length).toBe(1);
    expect(body.success[0]?.id)._toBeUUIDv4();

    const workspaceId = body.success[0]?.id;

    const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspace.name).toBe(toCreate.name);
  });

  it("shouldn't create workspace without description", async ({ expect }) => {
    const name = "create workspace without description";

    const { description, ...toCreate } = WorkspacesHelper.createBaseData(
      user.id,
      {
        name,
      },
    );

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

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
    const name = "create workspace with incorrect description";

    const toCreate = {
      ...WorkspacesHelper.createBaseData(user.id, {
        name,
      }),
      description: 1,
    };

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Workspace description must be string",
    );

    await WorkspacesHelper.ensureNotInDb({
      name,
    });
  });
  it("should create workspace with max description length", async ({
    expect,
  }) => {
    const description = "d".repeat(MAX_WORKSPACE_DESCRIPTION);

    const toCreate = WorkspacesHelper.createBaseData(user.id, {
      description,
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    const body: WorkspacesCreateResponse = await createResponse.json();
    expect(createResponse.status).toBe(201);

    expect(body.failed.length).toBe(0);
    expect(body.success.length).toBe(1);
    expect(body.success[0]?.id)._toBeUUIDv4();

    const workspaceId = body.success[0]?.id;

    const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspace.description).toBe(toCreate.description);
  });

  it("shouldn't create workspace without afterId", async ({ expect }) => {
    const name = "create workspace without afterId";

    const { afterId, ...toCreate } = WorkspacesHelper.createBaseData(user.id, {
      name,
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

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
    const name = "create workspace with incorrect afterId";

    const toCreate = WorkspacesHelper.createBaseData(user.id, {
      afterId: "1",
      name,
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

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
    const name =
      "create workspace with non-existing afterId and set it to null";

    const toCreate = WorkspacesHelper.createBaseData(user.id, {
      afterId: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
      name,
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    const body: WorkspacesCreateResponse = await createResponse.json();
    expect(createResponse.status).toBe(201);

    expect(body.failed.length).toBe(0);
    expect(body.success.length).toBe(1);
    expect(body.success[0]?.id)._toBeUUIDv4();

    const workspaceId = body.success[0]?.id;

    const workspace = await WorkspacesHelper.getByIdFromDb(workspaceId);

    expect(workspace?.afterId).toBeNull();
    expect(workspace?.createdAt).toBe(toCreate.createdAt);
    expect(workspace?.description).toBe(toCreate.description);
    expect(workspace?.id).toBe(workspaceId);
    expect(workspace?.name).toBe(toCreate.name);
    expect(workspace?.progressBar).toBe(toCreate.progressBar);
    expect(workspace?.type).toBe(toCreate.type);
    expect(workspace?.updatedAt).toBe(toCreate.updatedAt);
    expect(workspace?.userId).toBe(toCreate.userId);
  });
  it("should create multiple workspaces in one request with set afterId", async ({
    expect,
  }) => {
    const toCreate = [
      WorkspacesHelper.createBaseData(user.id),
      WorkspacesHelper.createBaseData(user.id),
    ];

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify(toCreate),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    const body: WorkspacesCreateResponse = await createResponse.json();
    expect(createResponse.status).toBe(201);

    expect(body.failed.length).toBe(0);
    expect(body.success.length).toBe(2);
    expect(body.success[0]?.id)._toBeUUIDv4();
    expect(body.success[1]?.id)._toBeUUIDv4();

    const workspaceId_1 = body.success[0]?.id;
    const workspaceId_2 = body.success[1]?.id;
    if (!(workspaceId_1 && workspaceId_2)) {
      throw new Error("WorkspaceId not defined");
    }

    const workspace_1 = await WorkspacesHelper.getByIdFromDb(workspaceId_1);
    const workspace_2 = await WorkspacesHelper.getByIdFromDb(workspaceId_2);
    if (!(workspace_1 && workspace_2)) {
      throw new Error("Workspace is undefined");
    }

    expect(workspace_1.afterId).toBeNull();
    expect(workspace_1.createdAt).toBe(toCreate[0]?.createdAt);
    expect(workspace_1.description).toBe(toCreate[0]?.description);
    expect(workspace_1.id).toBe(workspaceId_1);
    expect(workspace_1.name).toBe(toCreate[0]?.name);
    expect(workspace_1.progressBar).toBe(toCreate[0]?.progressBar);
    expect(workspace_1.type).toBe(toCreate[0]?.type);
    expect(workspace_1.updatedAt).toBe(toCreate[0]?.updatedAt);
    expect(workspace_1.userId).toBe(toCreate[0]?.userId);

    expect(workspace_2.afterId).toBe(workspace_1?.id);
    expect(workspace_2.createdAt).toBe(toCreate[1]?.createdAt);
    expect(workspace_2.description).toBe(toCreate[1]?.description);
    expect(workspace_2.id).toBe(workspaceId_2);
    expect(workspace_2.name).toBe(toCreate[1]?.name);
    expect(workspace_2.progressBar).toBe(toCreate[1]?.progressBar);
    expect(workspace_2.type).toBe(toCreate[1]?.type);
    expect(workspace_2.updatedAt).toBe(toCreate[1]?.updatedAt);
    expect(workspace_2.userId).toBe(toCreate[1]?.userId);

    expect(workspace_1.id).not.toBe(workspace_2.id);
  });
  it("should create multiple workspaces in two requests with set afterId", async ({
    expect,
  }) => {
    const toCreate = [
      WorkspacesHelper.createBaseData(user.id),
      WorkspacesHelper.createBaseData(user.id),
    ];

    const createResponse_1 = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.CREATE,
      {
        body: JSON.stringify([
          toCreate[0],
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      },
    );

    const body_1: WorkspacesCreateResponse = await createResponse_1.json();
    const workspaceId_1 = body_1.success[0]?.id;

    const createResponse_2 = await ApiHelper.fetch(
      WORKSPACES_ENDPOINTS.CREATE,
      {
        body: JSON.stringify([
          {
            ...toCreate[1],
            afterId: workspaceId_1,
          },
        ]),
        headers: {
          Cookie,
        },
        method: "POST",
      },
    );

    const body_2: WorkspacesCreateResponse = await createResponse_2.json();
    const workspaceId_2 = body_2.success[0]?.id;

    const workspace_2 = await WorkspacesHelper.getByIdFromDb(workspaceId_2);

    expect(workspace_2?.afterId).toBe(workspaceId_1);
    expect(workspaceId_1).not.toBe(workspaceId_2);
  });

  it("shouldn't create workspace with unexpected property", async ({
    expect,
  }) => {
    const name = "create workspace with unexpected property";

    const toCreate = {
      ...WorkspacesHelper.createBaseData(user.id, {
        name,
      }),
      unexpectedProperty: "unexpected",
    };

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      'Unrecognized key: "unexpectedProperty"',
    );

    await WorkspacesHelper.ensureNotInDb({
      name,
    });
  });

  it("shouldn't create workspace with another user's userId", async ({
    expect,
  }) => {
    const { user: foreignUser } = await UsersHelper.register({
      password: "create_workspace_foreign_user",
      username: "create_workspace_foreign_user",
    });

    const name = "create workspace with another user's userId";

    const toCreate = WorkspacesHelper.createBaseData(foreignUser.id, {
      name,
    });

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(createResponse.status).toBe(403);
    expect(createResponse.statusText).toBe("Forbidden to create");

    await WorkspacesHelper.ensureNotInDb({
      name,
    });
  });
});
