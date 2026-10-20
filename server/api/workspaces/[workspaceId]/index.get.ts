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
      200: {
        content: {
          "application/json": {
            example: {
              baseSettings: {
                pinned: false,
              },
              createdAt: "2026-04-26T15:49:30.472Z",
              description: "My awesome description",
              id: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
              name: "My awesome name",
              settings: {
                defaultExpanded: true,
                deleteNoteValuesWithoutConfirm: false,
                deleteNotesWithoutConfirm: false,
                progressBar: false,
              },
              type: "notes",
              updatedAt: "2026-04-26T15:49:30.472Z",
              userId: "ff1135d7-dad2-4e79-a960-c2271b094b0e",
              values: [
                {
                  afterId: null,
                  canBeComplete: false,
                  id: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                  name: "My awesome note",
                  values: [
                    {
                      complete: false,
                      id: "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
                      noteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                      type: "text",
                      value: "My note 1",
                    },
                  ],
                  workspaceId: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
                },
              ],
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
      503: {
        description:
          "Temporary database conflict, try again later (SQLSTATE 40001 or 40P01)",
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
