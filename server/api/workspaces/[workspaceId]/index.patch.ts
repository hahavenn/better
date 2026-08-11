import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import CustomError from "~~/shared/helpers/error/customError.js";

import WorkspacesValidator from "~~/shared/validators/workspaces/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";

import WorkspacesService from "~~/server/services/workspaces/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Update workspace with provided id. See allowed data to update in WorkspaceDataToUpdate",
    parameters: [
      {
        description: "Id of workspace to update",
        example: "uuid4",
        in: "path",
        name: "workspaceId",
        required: true,
        schema: {
          type: "string",
        },
      },
    ],
    requestBody: {
      content: {
        "application/json": {
          example: {
            name: "My new name",
          },
        },
      },
      required: true,
    },
    responses: {
      204: {
        description: "Success updating workspace",
      },
      400: {
        description: "Invalid workspace id or data to process",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description: "Workspace not found to process",
      },
      500: {
        description: "Fatal",
      },
    },
    summary: "Update workspace with provided id",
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

    const body = await readBody(event);

    const updateWorkspaceDataValidation = WorkspacesValidator.toUpdate(
      workspaceId,
      body,
    );
    if (!updateWorkspaceDataValidation.data) {
      throw createError({
        status: 400,
        statusText: updateWorkspaceDataValidation.error,
      });
    }
    const toUpdate = updateWorkspaceDataValidation.data;

    const updateResult = await WorkspacesService.updateById(
      workspaceId,
      toUpdate,
    );
    if (updateResult.error) {
      throw createError({
        status: updateResult.error.code === CustomError.codes.RETRY ? 503 : 500,
        statusText: updateResult.error.message,
      });
    }

    setResponseStatus(event, 204);
  },
});
