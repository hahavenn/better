import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import type { NotesCopyResponse } from "~~/shared/apiResponses/workspaces/values/notes/copy.js";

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
      "Copy a note with all values to another notes workspace owned by the current user. The copy becomes the first note in the target workspace and receives fresh ids and timestamps; the source is unchanged.",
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
        description: "Id of the source note",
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
      201: {
        content: {
          "application/json": {
            example: {
              afterId: null,
              canBeComplete: true,
              createdAt: "2026-10-19T12:00:00.000Z",
              id: "8a1c2e3f-4b5d-4e7f-8a9b-0c1d2e3f4a5b",
              name: "Copied note",
              updatedAt: "2026-10-19T12:00:00.000Z",
              values: [
                {
                  complete: true,
                  createdAt: "2026-10-19T12:00:00.000Z",
                  id: "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
                  noteId: "8a1c2e3f-4b5d-4e7f-8a9b-0c1d2e3f4a5b",
                  type: "text",
                  updatedAt: "2026-10-19T12:00:00.000Z",
                  value: "Copied value",
                },
              ],
              workspaceId: "58b41626-d8c7-4fe7-b992-3092a00d9f36",
            },
          },
        },
        description: "Created note copy with its values",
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
    summary: "Copy a note to another workspace",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NotesCopyResponse> {
    const userId = await ensureAuth(event);

    const sourceWorkspaceId = ensureCorrectWorkspaceId(event);
    await ensureUserOwnWorkspace(userId, sourceWorkspaceId);

    const noteId = ensureCorrectNoteId(event);
    await ensureWorkspaceHasNote(noteId, sourceWorkspaceId);

    const validation = NotesValidator.toCopy(await readBody(event));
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

    const copyResult = await NotesService.copy(
      noteId,
      sourceWorkspaceId,
      targetWorkspaceId,
    );
    if (copyResult.error) {
      throw createError({
        status: copyResult.error.code === CustomError.codes.RETRY ? 503 : 500,
        statusText: copyResult.error.message,
      });
    }

    setResponseStatus(event, 201);

    return copyResult.data;
  },
});
