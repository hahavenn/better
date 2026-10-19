import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
} from "#imports";

import type { NotesMoveResponse } from "~~/shared/apiResponses/workspaces/values/notes/move.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import NotesValidator from "~~/shared/validators/workspaces/values/notes/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js";
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";
import ensureWorkspaceHasNote from "~~/server/guards/ensureWorkspaceHasNote.js";
import ensureWorkspaceType from "~~/server/guards/ensureWorkspaceType.js";

import NotesService from "~~/server/services/workspaces/values/notes/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Move a note with all values to another notes workspace owned by the current user. The note keeps its identity and becomes the first note in the target workspace. Both order chains and workspace timestamps are updated atomically.",
    parameters: [
      {
        description: "Id of the source workspace",
        example: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
        in: "path",
        name: "workspaceId",
        required: true,
        schema: {
          format: "uuid",
          type: "string",
        },
      },
      {
        description: "Id of the note to move",
        example: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
        in: "path",
        name: "noteId",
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
            targetWorkspaceId: "58b41626-d8c7-4fe7-b992-3092a00d9f36",
          },
        },
      },
      required: true,
    },
    responses: {
      200: {
        content: {
          "application/json": {
            example: {
              id: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
              name: "Moved note",
              canBeComplete: true,
              workspaceId: "58b41626-d8c7-4fe7-b992-3092a00d9f36",
              afterId: null,
              createdAt: "2026-10-19T11:00:00.000Z",
              updatedAt: "2026-10-19T12:00:00.000Z",
              values: [
                {
                  id: "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
                  type: "text",
                  value: "Preserved value",
                  complete: true,
                  noteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                  createdAt: "2026-10-19T11:00:00.000Z",
                  updatedAt: "2026-10-19T11:00:00.000Z",
                },
              ],
            },
          },
        },
        description: "Moved note with its unchanged values",
      },
      400: {
        description:
          "Invalid source ids, request body, or target equals source workspace",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Source or target workspace not found, not owned by the requester, target is not a notes workspace, or the note does not belong to the source workspace",
      },
      500: {
        description: "Fatal error occurred, see logs for details",
      },
      503: {
        description: "Service unavailable, try again later",
      },
    },
    summary: "Move a note to another workspace",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NotesMoveResponse> {
    const userId = await ensureAuth(event);

    const sourceWorkspaceId = ensureCorrectWorkspaceId(event);
    await ensureUserOwnWorkspace(userId, sourceWorkspaceId);

    const noteId = ensureCorrectNoteId(event);
    await ensureWorkspaceHasNote(noteId, sourceWorkspaceId);

    const validation = NotesValidator.toMove(await readBody(event));
    if (!validation.data) {
      throw createError({
        status: 400,
        statusText: validation.error,
      });
    }

    const { targetWorkspaceId } = validation.data;
    if (targetWorkspaceId === sourceWorkspaceId) {
      throw createError({
        status: 400,
        statusText: "Target workspace must be different from source workspace",
      });
    }

    await ensureUserOwnWorkspace(userId, targetWorkspaceId);
    await ensureWorkspaceType(targetWorkspaceId, WORKSPACE_TYPES.NOTES);

    const moveResult = await NotesService.move(
      noteId,
      sourceWorkspaceId,
      targetWorkspaceId,
    );
    if (moveResult.error) {
      throw createError({
        status: moveResult.error.code === CustomError.codes.RETRY ? 503 : 500,
        statusText: moveResult.error.message,
      });
    }

    return moveResult.data;
  },
});
