import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseStatus,
} from "#imports";

import CustomError from "~~/shared/helpers/error/customError.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";

import WorkspacesService from "~~/server/services/workspaces/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Delete workspace by provided id with all related workspace's data",
    parameters: [
      {
        description: "Id of workspace to delete",
        example: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
        in: "path",
        name: "workspaceId",
        required: true,
        schema: {
          format: "uuid",
          type: "string",
        },
      },
    ],
    responses: {
      204: {
        description: "Success deleting workspace",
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
        description: "Server error when deleting workspace",
      },
      503: {
        description:
          "Database is busy, try again later. Occurs when database is locked (SQLITE_BUSY)",
      },
    },
    summary: "Delete workspace by provided id",
    tags: [
      "Workspaces",
    ],
  },
});

export default defineEventHandler({
  async handler(event) {
    const userId = await ensureAuth(event);

    const workspaceId = ensureCorrectWorkspaceId(event);
    await ensureUserOwnWorkspace(userId, workspaceId);

    const workspaceDeleteResult =
      await WorkspacesService.deleteById(workspaceId);
    if (workspaceDeleteResult.error) {
      throw createError({
        status:
          workspaceDeleteResult.error.code === CustomError.codes.RETRY
            ? 503
            : 500,
        statusText: workspaceDeleteResult.error.message,
      });
    }

    setResponseStatus(event, 204);
  },
});
