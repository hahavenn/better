import { describe, it } from "vitest";

import type { WorkspacesCreateResponse } from "~~/shared/apiResponses/workspaces/create.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces.js";

import customFetch from "../../../helpers/api/customFetch.js";
import registerUser from "../../../helpers/users/register.js";

describe(WORKSPACES_ENDPOINTS._.CREATE, () => {
  it("should create workspace", async ({ expect }) => {
    const { Cookie, user } = await registerUser({
      password: "create_workspace_1",
      username: "create_workspace_1",
    });

    const response = await customFetch(WORKSPACES_ENDPOINTS._.CREATE, {
      body: JSON.stringify([
        {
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
        },
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    });

    expect(response.status).toBe(201);
    const body: WorkspacesCreateResponse = await response.json();
    console.log("body", body)
  });
});
