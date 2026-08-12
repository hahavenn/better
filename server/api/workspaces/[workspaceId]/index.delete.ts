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
        example: "uuid4",
        in: "path",
        name: "workspaceId",
        required: true,
        schema: {
          type: "string",
        },
      },
    ],
    responses: {},
    summary: "Delete workspace by provided id",
    tags: [
      "Workspaces",
    ],
  },
});

// @todo swagger docs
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
