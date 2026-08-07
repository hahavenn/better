import { describe, it } from "vitest";

import type { WorkspacesCreateResponse } from "~~/shared/apiResponses/workspaces/create.js";
import type { WorkspaceDataToCreate } from "~~/shared/types/workspaces.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces.js";

import customFetch from "../../../helpers/api/customFetch.js";
import UsersHelper from "../../../helpers/users/index.js";
import WorkspacesHelper from "../../../helpers/workspaces/index.js";

describe(WORKSPACES_ENDPOINTS.CREATE, () => {
  it("should create workspace with tempId", async ({ expect }) => {
    const { Cookie, user } = await UsersHelper.register({
      password: "create_workspace_1",
      username: "create_workspace_1",
    });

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

    const createResponse = await customFetch(WORKSPACES_ENDPOINTS.CREATE, {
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
    expect(typeof body.success[0]?.id).toBe("string");
    expect(body.success[0]?.tempId).toBe(toCreate.tempId);

    if (!body.success[0]?.id) {
      throw new Error("Id of created workspace is undefined");
    }

    const { workspace, ...getResponse } = await WorkspacesHelper.getById(
      Cookie,
      body.success[0].id,
    );
    expect(getResponse.status).toBe(200);
    expect(workspace.id).toBe(body.success[0].id);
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
    const { Cookie, user } = await UsersHelper.register({
      password: "create_workspace_2",
      username: "create_workspace_2",
    });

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

    const createResponse = await customFetch(WORKSPACES_ENDPOINTS.CREATE, {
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
    expect(typeof body.success[0]?.id).toBe("string");

    if (!body.success[0]?.id) {
      throw new Error("Id of created workspace is undefined");
    }

    const { workspace, ...getResponse } = await WorkspacesHelper.getById(
      Cookie,
      body.success[0].id,
    );
    expect(getResponse.status).toBe(200);
    expect(workspace.id).toBe(body.success[0].id);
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
    const { Cookie, user } = await UsersHelper.register({
      password: "create_workspace_3",
      username: "create_workspace_3",
    });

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

    const createResponse = await customFetch(WORKSPACES_ENDPOINTS.CREATE, {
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
    expect(typeof body.success[0]?.id).toBe("string");
    expect(body.success[0]?.tempId).toBe(toCreate.tempId);

    if (!body.success[0]?.id) {
      throw new Error("Id of created workspace is undefined");
    }

    const { workspace, ...getResponse } = await WorkspacesHelper.getById(
      Cookie,
      body.success[0].id,
    );
    expect(getResponse.status).toBe(200);
    expect(workspace.id).toBe(body.success[0].id);
    for (const [k, value] of Object.entries(workspace)) {
      const key = k as keyof typeof toCreate;

      if (key === "id") {
        expect(value).toBe(body.success[0].id);
        continue;
      }

      if (key === "createdAt" || key === "updatedAt") {
        expect(value).toBeValidISODate();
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
});
