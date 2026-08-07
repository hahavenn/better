import { beforeAll, describe, it } from "vitest";

import type { WorkspacesCreateResponse } from "~~/shared/apiResponses/workspaces/create.js";
import type { WorkspaceDataToCreate } from "~~/shared/types/workspaces.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces.js";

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

    if (!body.success[0]?.id) {
      throw new Error("Id of created workspace is undefined");
    }

    const { workspace } = await WorkspacesHelper.getById(
      Cookie,
      body.success[0].id,
    );
    for (const [k, value] of Object.entries(workspace)) {
      const key = k as keyof typeof toCreate;

      if (key === "id") {
        expect(value).toBe(body.success[0].id);
        continue;
      }

      if (key === "values") {
        expect(Array.isArray(value)).toBeTruthy();
        expect((value as unknown[]).length).toBe(0);
        continue;
      }

      expect(value).toBe(toCreate[key]);
    }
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

    if (!body.success[0]?.id) {
      throw new Error("Id of created workspace is undefined");
    }

    const { workspace } = await WorkspacesHelper.getById(
      Cookie,
      body.success[0].id,
    );
    for (const [k, value] of Object.entries(workspace)) {
      const key = k as keyof typeof toCreate;

      if (key === "id") {
        expect(value).toBe(body.success[0].id);
        continue;
      }

      if (key === "values") {
        expect(Array.isArray(value)).toBeTruthy();
        expect((value as unknown[]).length).toBe(0);
        continue;
      }

      expect(value).toBe(toCreate[key]);
    }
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

    if (!body.success[0]?.id) {
      throw new Error("Id of created workspace is undefined");
    }

    const { workspace } = await WorkspacesHelper.getById(
      Cookie,
      body.success[0].id,
    );
    for (const [k, value] of Object.entries(workspace)) {
      const key = k as keyof typeof toCreate;

      if (key === "id") {
        expect(value).toBe(body.success[0].id);
        continue;
      }

      if (key === "createdAt" || key === "updatedAt") {
        expect(value)._toBeISODate();
        continue;
      }

      if (key === "values") {
        expect(Array.isArray(value)).toBeTruthy();
        expect((value as unknown[]).length).toBe(0);
        continue;
      }

      expect(value).toBe(toCreate[key]);
    }
  });

  it("shouldn't create workspace with unauthorized user", async ({
    expect,
  }) => {
    const toCreate: WorkspaceDataToCreate = {
      afterId: null,
      createdAt: null,
      description: null,
      id: null,
      name: "Unauthorized_user",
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

    const { workspaces } = await WorkspacesHelper.get(Cookie);
    expect(workspaces.some((w) => w.name === toCreate.name)).toBe(false);
  });
});
