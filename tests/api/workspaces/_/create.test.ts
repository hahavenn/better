import { beforeAll, describe, it } from "vitest";

import type { WorkspacesCreateResponse } from "../../../../shared/apiResponses/workspaces/create.js";

import { WORKSPACES_ENDPOINTS } from "../../../../shared/constants/workspaces.js";

import logInUser from "../../../helpers/users/log-in.js";
import registerUser from "../../../helpers/users/register.js";

describe(WORKSPACES_ENDPOINTS._.CREATE, () => {
  const user_1 = {
    password: "workspaces_create1",
    username: "workspaces_create1",
  };
  let userId_1: string;

  beforeAll(async () => {
    userId_1 = (await registerUser(user_1)).userId;
  });

  it("should create workspace", async ({ expect }) => {
    const { fetchWithSession } = await logInUser(user_1);

    const response = await fetchWithSession<WorkspacesCreateResponse>(
      WORKSPACES_ENDPOINTS._.CREATE,
      {
        body: [
          {
            afterId: null,
            createdAt: "2026-04-26T15:49:30.472Z",
            description: "Description_1",
            id: null,
            name: "Name_1",
            progressBar: false,
            type: "notes",
            updatedAt: "2026-04-26T15:49:30.472Z",
            userId: userId_1,
            values: [],
          },
        ],
        method: "POST",
      },
    );

    console.log("response", response, response._data);

    expect(response.status).toBe(201);
  });
});
