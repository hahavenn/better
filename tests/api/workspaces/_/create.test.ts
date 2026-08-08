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

  it("shouldn't create workspace without type", async ({ expect }) => {
    const name = "create workspace without type";

    const toCreate: Omit<WorkspaceDataToCreate, "type"> = {
      afterId: null,
      createdAt: "2026-04-26T15:49:30.472Z",
      description: "Description_1",
      id: null,
      name,
      progressBar: false,
      tempId: "temp_1",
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

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("Incorrect workspace type");

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.name, name));
    const isWorkspaceCreated = workspacesDb.some((w) => w.name === name);

    expect(isWorkspaceCreated).toBe(false);
  });
  it("shouldn't create workspace with incorrect type", async ({ expect }) => {
    const name = "create workspace with incorrect type";

    const toCreate: Omit<WorkspaceDataToCreate, "type"> & {
      type: string;
    } = {
      afterId: null,
      createdAt: "2026-04-26T15:49:30.472Z",
      description: "Description_1",
      id: null,
      name,
      progressBar: false,
      tempId: "temp_1",
      type: "_incorrect_type",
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

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("Incorrect workspace type");

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.name, name));
    const isWorkspaceCreated = workspacesDb.some((w) => w.name === name);

    expect(isWorkspaceCreated).toBe(false);
  });

  it("shouldn't create workspace without progressBar", async ({ expect }) => {
    const name = "create workspace without progressBar";

    const toCreate: Omit<WorkspaceDataToCreate, "progressBar"> = {
      afterId: null,
      createdAt: "2026-04-26T15:49:30.472Z",
      description: "Description_1",
      id: null,
      name,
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

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Workspace progressBar must be boolean",
    );

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.name, name));
    const isWorkspaceCreated = workspacesDb.some((w) => w.name === name);

    expect(isWorkspaceCreated).toBe(false);
  });
  it("shouldn't create workspace with incorrect progressBar", async ({
    expect,
  }) => {
    const name = "create workspace with incorrect progressBar";

    const toCreate: Omit<WorkspaceDataToCreate, "progressBar"> & {
      progressBar: string;
    } = {
      afterId: null,
      createdAt: "2026-04-26T15:49:30.472Z",
      description: "Description_1",
      id: null,
      name,
      progressBar: "false",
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

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Workspace progressBar must be boolean",
    );

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.name, name));
    const isWorkspaceCreated = workspacesDb.some((w) => w.name === name);

    expect(isWorkspaceCreated).toBe(false);
  });

  it("shouldn't create workspace without userId", async ({ expect }) => {
    const name = "create workspace without userId";

    const toCreate: Omit<WorkspaceDataToCreate, "userId"> = {
      afterId: null,
      createdAt: "2026-04-26T15:49:30.472Z",
      description: "Description_1",
      id: null,
      name,
      progressBar: false,
      tempId: "temp_1",
      type: "notes",
      updatedAt: "2026-04-26T15:49:30.472Z",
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

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("User's id must be uuid v4 string");

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.name, name));
    const isWorkspaceCreated = workspacesDb.some((w) => w.name === name);

    expect(isWorkspaceCreated).toBe(false);
  });
  it("shouldn't create workspace with incorrect userId", async ({ expect }) => {
    const name = "create workspace with incorrect userId";

    const toCreate: WorkspaceDataToCreate = {
      afterId: null,
      createdAt: "2026-04-26T15:49:30.472Z",
      description: "Description_1",
      id: null,
      name,
      progressBar: false,
      tempId: "temp_1",
      type: "notes",
      updatedAt: "2026-04-26T15:49:30.472Z",
      userId: "1",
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

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("User's id must be uuid v4 string");

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.name, name));
    const isWorkspaceCreated = workspacesDb.some((w) => w.name === name);

    expect(isWorkspaceCreated).toBe(false);
  });

  it("shouldn't create workspace without createdAt", async ({ expect }) => {
    const name = "create workspace without createdAt";

    const toCreate: Omit<WorkspaceDataToCreate, "createdAt"> = {
      afterId: null,
      description: "Description_1",
      id: null,
      name,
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

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Workspace's createdAt property must be ISO date string",
    );

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.name, name));
    const isWorkspaceCreated = workspacesDb.some((w) => w.name === name);

    expect(isWorkspaceCreated).toBe(false);
  });
  it("shouldn't create workspace with incorrect createdAt", async ({
    expect,
  }) => {
    const name = "create workspace with incorrect createdAt";

    const toCreate: WorkspaceDataToCreate = {
      afterId: null,
      createdAt: "123",
      description: "Description_1",
      id: null,
      name,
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

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Workspace's createdAt property must be ISO date string",
    );

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.name, name));
    const isWorkspaceCreated = workspacesDb.some((w) => w.name === name);

    expect(isWorkspaceCreated).toBe(false);
  });

  it("shouldn't create workspace without updatedAt", async ({ expect }) => {
    const name = "create workspace without updatedAt";

    const toCreate: Omit<WorkspaceDataToCreate, "updatedAt"> = {
      afterId: null,
      createdAt: "2026-04-26T15:49:30.472Z",
      description: "Description_1",
      id: null,
      name,
      progressBar: false,
      tempId: "temp_1",
      type: "notes",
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

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Workspace's updatedAt property must be ISO date string",
    );

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.name, name));
    const isWorkspaceCreated = workspacesDb.some((w) => w.name === name);

    expect(isWorkspaceCreated).toBe(false);
  });
  it("shouldn't create workspace with incorrect updatedAt", async ({
    expect,
  }) => {
    const name = "create workspace with incorrect updatedAt";

    const toCreate: WorkspaceDataToCreate = {
      afterId: null,
      createdAt: "2026-04-26T15:49:30.472Z",
      description: "Description_1",
      id: null,
      name,
      progressBar: false,
      tempId: "temp_1",
      type: "notes",
      updatedAt: "123",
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

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Workspace's updatedAt property must be ISO date string",
    );

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.name, name));
    const isWorkspaceCreated = workspacesDb.some((w) => w.name === name);

    expect(isWorkspaceCreated).toBe(false);
  });

  it("shouldn't create workspace without name", async ({ expect }) => {
    const description = "create workspace without name";

    const toCreate: Omit<WorkspaceDataToCreate, "name"> = {
      afterId: null,
      createdAt: "2026-04-26T15:49:30.472Z",
      description,
      id: null,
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

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("Workspace name must be string");

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.description, description));
    const isWorkspaceCreated = workspacesDb.some(
      (w) => w.description === description,
    );

    expect(isWorkspaceCreated).toBe(false);
  });
  it("shouldn't create workspace with incorrect name", async ({ expect }) => {
    const description = "create workspace with incorrect name";

    const toCreate: Omit<WorkspaceDataToCreate, "name"> & {
      name: number;
    } = {
      afterId: null,
      createdAt: "2026-04-26T15:49:30.472Z",
      description,
      id: null,
      name: 1,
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

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe("Workspace name must be string");

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.description, description));
    const isWorkspaceCreated = workspacesDb.some(
      (w) => w.description === description,
    );

    expect(isWorkspaceCreated).toBe(false);
  });

  it("shouldn't create workspace without description", async ({ expect }) => {
    const name = "create workspace without description";

    const toCreate: Omit<WorkspaceDataToCreate, "description"> = {
      afterId: null,
      createdAt: "2026-04-26T15:49:30.472Z",
      id: null,
      name,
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

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Workspace description must be string",
    );

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.name, name));
    const isWorkspaceCreated = workspacesDb.some((w) => w.name === name);

    expect(isWorkspaceCreated).toBe(false);
  });
  it("shouldn't create workspace with incorrect description", async ({
    expect,
  }) => {
    const name = "create workspace with incorrect description";

    const toCreate: Omit<WorkspaceDataToCreate, "description"> & {
      description: number;
    } = {
      afterId: null,
      createdAt: "2026-04-26T15:49:30.472Z",
      description: 1,
      id: null,
      name,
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

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Workspace description must be string",
    );

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.name, name));
    const isWorkspaceCreated = workspacesDb.some((w) => w.name === name);

    expect(isWorkspaceCreated).toBe(false);
  });

  it("shouldn't create workspace without afterId", async ({ expect }) => {
    const name = "create workspace without afterId";

    const toCreate: Omit<WorkspaceDataToCreate, "afterId"> = {
      createdAt: "2026-04-26T15:49:30.472Z",
      description: "1231",
      id: null,
      name,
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

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Workspace's afterId must be uuid v4 string or null",
    );

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.name, name));
    const isWorkspaceCreated = workspacesDb.some((w) => w.name === name);

    expect(isWorkspaceCreated).toBe(false);
  });
  it("shouldn't create workspace with incorrect afterId", async ({
    expect,
  }) => {
    const name = "create workspace with incorrect afterId";

    const toCreate: WorkspaceDataToCreate = {
      afterId: "1",
      createdAt: "2026-04-26T15:49:30.472Z",
      description: "1",
      id: null,
      name,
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

    expect(createResponse.status).toBe(400);
    expect(createResponse.statusText).toBe(
      "Workspace's afterId must be uuid v4 string or null",
    );

    const workspacesDb = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.name, name));
    const isWorkspaceCreated = workspacesDb.some((w) => w.name === name);

    expect(isWorkspaceCreated).toBe(false);
  });
  it("should create workspace with non-existing afterId and set it to null", async ({
    expect,
  }) => {
    const name =
      "create workspace with non-existing afterId and set it to null";

    const toCreate: WorkspaceDataToCreate = {
      afterId: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
      createdAt: "2026-04-26T15:49:30.472Z",
      description: "1",
      id: null,
      name,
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
  it("should create multiple workspaces in one request with set afterId", async ({
    expect,
  }) => {
    const toCreate: WorkspaceDataToCreate[] = [
      {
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
      },
      {
        afterId: null,
        createdAt: "2026-04-26T15:49:30.472Z",
        description: "Description_1",
        id: null,
        name: "Name_1",
        progressBar: false,
        tempId: "temp_2",
        type: "notes",
        updatedAt: "2026-04-26T15:49:30.472Z",
        userId: user.id,
        values: [],
      },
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
    expect(body.success[0]?.tempId).toBe(toCreate[0]?.tempId);
    expect(body.success[1]?.id)._toBeUUIDv4();
    expect(body.success[1]?.tempId).toBe(toCreate[1]?.tempId);

    const workspaceId_1 = body.success[0]?.id;
    const workspaceId_2 = body.success[1]?.id;
    if (!(workspaceId_1 && workspaceId_2)) {
      throw new Error("WorkspaceId not defined");
    }

    const workspacesDb_1 = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.id, workspaceId_1));
    const workspace_1 = workspacesDb_1[0];
    const workspacesDb_2 = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.id, workspaceId_2));
    const workspace_2 = workspacesDb_2[0];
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

    expect(workspace_1.id).not.toBe(workspace_2.id)
  });
  it("should create multiple workspaces in two requests with set afterId", async ({
    expect,
  }) => {
    const toCreate: WorkspaceDataToCreate[] = [
      {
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
      },
      {
        afterId: null,
        createdAt: "2026-04-26T15:49:30.472Z",
        description: "Description_1",
        id: null,
        name: "Name_1",
        progressBar: false,
        tempId: "temp_2",
        type: "notes",
        updatedAt: "2026-04-26T15:49:30.472Z",
        userId: user.id,
        values: [],
      },
    ];

    const createResponse_1 = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([toCreate[0]]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    const body_1: WorkspacesCreateResponse = await createResponse_1.json();
    const workspaceId_1 = body_1.success[0]?.id;
    if (!(workspaceId_1)) {
      throw new Error("WorkspaceId not defined");
    }

    const createResponse_2 = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
      body: JSON.stringify([{...toCreate[1], afterId: workspaceId_1 }]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    const body_2: WorkspacesCreateResponse = await createResponse_2.json();
    const workspaceId_2 = body_2.success[0]?.id;
    if (!(workspaceId_2)) {
      throw new Error("WorkspaceId not defined");
    }

    const workspacesDb_2 = await db
      .select()
      .from(workspacesTable)
      .where(eq(workspacesTable.id, workspaceId_2));
    const workspace_2 = workspacesDb_2[0];

    expect(workspace_2?.afterId).toBe(workspaceId_1)
    expect(workspaceId_1).not.toBe(workspaceId_2)
  });
});
