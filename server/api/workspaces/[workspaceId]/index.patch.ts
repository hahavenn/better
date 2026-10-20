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
      "Update workspace with provided id.<br>All fields are optional - provide only fields to update.<br>Allowed fields: baseSettings (object with base settings, e.g. pinned (boolean)), description (string, max 200 | null), name (string, max 100 | null), settings (object with type-specific settings, e.g. defaultExpanded (boolean), deleteNoteValuesWithoutConfirm (boolean), deleteNotesWithoutConfirm (boolean), progressBar (boolean) for 'notes'), updatedAt (ISO date string).<br>Fields createdAt, id, type and userId cannot be updated.",
    parameters: [
      {
        description: "Id of workspace to update",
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
    requestBody: {
      content: {
        "application/json": {
          example: {
            baseSettings: {
              pinned: true,
            },
            description: "My new description",
            name: "My new name",
            settings: {
              defaultExpanded: false,
              deleteNoteValuesWithoutConfirm: true,
              deleteNotesWithoutConfirm: true,
              progressBar: true,
            },
            updatedAt: "2026-04-26T15:49:30.472Z",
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
      503: {
        description:
          "Temporary database conflict, try again later (SQLSTATE 40001 or 40P01)",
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

    const workspaceType = (
      await WorkspacesService.getById(workspaceId, [
        "type",
      ])
    ).data?.type;
    if (!workspaceType) {
      throw createError({
        status: 404,
        statusText: "Workspace not found",
      });
    }

    const updateWorkspaceDataValidation = WorkspacesValidator.toUpdate(
      body,
      workspaceType,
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
      workspaceType,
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
