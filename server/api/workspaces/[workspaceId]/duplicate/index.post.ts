import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseStatus,
} from "#imports";

import type { WorkspacesDuplicateResponse } from "~~/shared/apiResponses/workspaces/duplicate.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";

import WorkspacesService from "~~/server/services/workspaces/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Duplicate workspace by provided id.<br>The copy fully repeats the original (name, description, type, type-specific settings and all its notes with their values and complete states in the same display order), but gets a fresh id and fresh server-generated timestamps. The copy is never pinned to the top of the workspaces list.",
    parameters: [
      {
        description: "Id of workspace to duplicate",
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
      201: {
        content: {
          "application/json": {
            example: {
              baseSettings: {
                pinned: false,
              },
              createdAt: "2026-09-28T12:00:00.000Z",
              description: "My awesome description",
              id: "8a1c2e3f-4b5d-6e7f-8a9b-0c1d2e3f4a5b",
              name: "My awesome name",
              settings: {
                defaultExpanded: true,
                deleteNoteValuesWithoutConfirm: false,
                deleteNotesWithoutConfirm: false,
                progressBar: false,
              },
              type: "notes",
              updatedAt: "2026-09-28T12:00:00.000Z",
              userId: "ff1135d7-dad2-4e79-a960-c2271b094b0e",
              values: [
                {
                  afterId: null,
                  canBeComplete: true,
                  createdAt: "2026-09-28T12:00:00.000Z",
                  id: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                  name: "My awesome note",
                  updatedAt: "2026-09-28T12:00:00.000Z",
                  values: [
                    {
                      complete: true,
                      createdAt: "2026-09-28T12:00:00.000Z",
                      id: "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
                      noteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                      type: "text",
                      updatedAt: "2026-09-28T12:00:00.000Z",
                      value: "My note value",
                    },
                  ],
                  workspaceId: "8a1c2e3f-4b5d-6e7f-8a9b-0c1d2e3f4a5b",
                },
              ],
            },
          },
        },
        description:
          "Created duplicate of workspace (with its notes and their values)",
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
        description: "Fatal error occurred, see logs for details",
      },
      503: {
        description: "Service unavailable, try again later",
      },
    },
    summary: "Duplicate workspace by provided id",
    tags: [
      "Workspaces",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<WorkspacesDuplicateResponse> {
    const userId = await ensureAuth(event);

    const workspaceId = ensureCorrectWorkspaceId(event);
    await ensureUserOwnWorkspace(userId, workspaceId);

    const workspaceDuplicateResult =
      await WorkspacesService.duplicate(workspaceId);
    if (workspaceDuplicateResult.error) {
      throw createError({
        status:
          workspaceDuplicateResult.error.code === CustomError.codes.RETRY
            ? 503
            : 500,
        statusText: workspaceDuplicateResult.error.message,
      });
    }

    setResponseStatus(event, 201);

    return workspaceDuplicateResult.data;
  },
});
