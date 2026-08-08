import { eq } from "drizzle-orm";
import { beforeAll, describe, it } from "vitest";

import type { WorkspacesCreateResponse } from "~~/shared/apiResponses/workspaces/create.js";
import type { WorkspaceDataToCreate } from "~~/shared/types/workspaces.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces.js";

import ApiHelper from "../../../helpers/api/index.js";
import UsersHelper from "../../../helpers/users/index.js";

import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import db from "~~/server/db/index.js";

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
    const toCreate: WorkspaceDataToCreate = {
      afterId: null,
      createdAt: "2026-04-26T15:49:30.472Z",
      description: "Description_1",
      id: null,
      name: "Name_1",
      progressBar: false,
      tempId: "temp_1",
      type: "notes",
      updatedAt: "2026-04-26T15:49:30.472Z",
      userId: user.id,
      values: [],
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

    const body: WorkspacesCreateResponse = await createResponse.json();
    expect(createResponse.status).toBe(201);

    expect(body.failed.length).toBe(0);
    expect(body.success.length).toBe(1);
    expect(body.success[0]?.id)._toBeUUIDv4();
    expect(body.success[0]?.tempId).toBe(toCreate.tempId);

    const workspaceId = body.success[0]?.id;
    if (!workspaceId) {
      throw new Error("Id of created workspace is undefined");
    }

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.id, workspaceId));
    const workspace = workspacesDb[0];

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
    const toCreate: WorkspaceDataToCreate = {
      afterId: null,
      createdAt: "2026-04-26T15:49:30.472Z",
      description: "Description_1",
      id: null,
      name: "Name_1",
      progressBar: false,
      type: "notes",
      updatedAt: "2026-04-26T15:49:30.472Z",
      userId: user.id,
      values: [],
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

    const body: WorkspacesCreateResponse = await createResponse.json();
    expect(createResponse.status).toBe(201);

    expect(body.failed.length).toBe(0);
    expect(body.success.length).toBe(1);
    expect(body.success[0]?.id)._toBeUUIDv4();

    const workspaceId = body.success[0]?.id;
    if (!workspaceId) {
      throw new Error("Id of created workspace is undefined");
    }

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.id, workspaceId));
    const workspace = workspacesDb[0];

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
    const toCreate: WorkspaceDataToCreate = {
      afterId: null,
      createdAt: null,
      description: null,
      id: null,
      name: null,
      progressBar: false,
      tempId: "temp_1",
      type: "notes",
      updatedAt: null,
      userId: user.id,
      values: [],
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

    const body: WorkspacesCreateResponse = await createResponse.json();
    expect(createResponse.status).toBe(201);

    expect(body.failed.length).toBe(0);
    expect(body.success.length).toBe(1);
    expect(body.success[0]?.id)._toBeUUIDv4();
    expect(body.success[0]?.tempId).toBe(toCreate.tempId);

    const workspaceId = body.success[0]?.id;
    if (!workspaceId) {
      throw new Error("Id of created workspace is undefined");
    }

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.id, workspaceId));
    const workspace = workspacesDb[0];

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

    const toCreate: WorkspaceDataToCreate = {
      afterId: null,
      createdAt: null,
      description: null,
      id: null,
      name,
      progressBar: false,
      tempId: "temp_1",
      type: "notes",
      updatedAt: null,
      userId: user.id,
      values: [],
    };

    const createResponse = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([
        toCreate,
      ]),
      method: "POST",
    });

    expect(createResponse.status).toBe(401);
    expect(createResponse.statusText).toBe("Unauthorized");

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.name, name));
    const isWorkspaceCreated = workspacesDb.some((w) => w.name === name);

    expect(isWorkspaceCreated).toBe(false);
  });
});
