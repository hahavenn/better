import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseStatus,
} from "#imports";

import type { WorkspacesGetFullResponse } from "~~/shared/apiResponses/workspaces/getFull.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";

import WorkspacesService from "~~/server/services/workspaces/index.js";

defineRouteMeta({
  openAPI: {
    description: "Get full info about workspace by provided id",
    parameters: [
      {
        description: "Id of workspace to get",
        example: "uuid4",
        in: "path",
        name: "workspaceId",
        required: true,
        schema: {
          type: "string",
        },
      },
    ],
    responses: {
      200: {
        content: {
          "application/json": {
            example: {
              example: "Return full workspace data object with values",
            },
          },
        },
        description: "Success fetching workspaces",
      },
      400: {
        description: "Invalid workspace id",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Workspace not found or workspace's userId is different from requester's userId",
      },
      500: {
        description: "Server error when finding workspace",
      },
    },
    summary: "Get full info about workspace",
    tags: [
      "Workspaces",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<WorkspacesGetFullResponse> {
    const userId = await ensureAuth(event);

    const workspaceId = ensureCorrectWorkspaceId(event);
    await ensureUserOwnWorkspace(userId, workspaceId);

    const getWorkspaceResult = await WorkspacesService.getFullById(workspaceId);
    if (getWorkspaceResult.error) {
      throw createError({
        status:
          getWorkspaceResult.error.code === CustomError.codes.RETRY ? 503 : 500,
        statusText: getWorkspaceResult.error.message,
      });
    }

    setResponseStatus(event, 200);
    return getWorkspaceResult.data;
  },
});
