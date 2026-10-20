import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
} from "#imports";

import type { NotesValuesMoveResponse } from "~~/shared/apiResponses/workspaces/values/notes/values/notesValues/move.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import NotesValuesValidator from "~~/shared/validators/workspaces/values/notes/values/notesValues/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js";
import ensureCorrectNoteValueId from "~~/server/guards/ensureCorrectNoteValueId.js";
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";
import ensureNoteHasNoteValue from "~~/server/guards/ensureNoteHasNoteValue.js";
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";
import ensureWorkspaceHasNote from "~~/server/guards/ensureWorkspaceHasNote.js";
import ensureWorkspaceType from "~~/server/guards/ensureWorkspaceType.js";

import NotesValuesService from "~~/server/services/workspaces/values/notes/values/notesValues/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Move a note value to another note in an owned notes workspace, or create an untitled non-completable target note when targetNoteId is null. Identity and createdAt are preserved; relation, updatedAt, completion normalization and parent timestamps are committed atomically.",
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
      {
        description: "Id of the source note value",
        example: "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
        in: "path",
        name: "noteValueId",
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
            targetNoteId: "a8f98395-d09d-4bbc-a6ea-1327d40e576d",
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
              complete: false,
              createdAt: "2026-10-19T12:00:00.000Z",
              id: "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
              noteId: "a8f98395-d09d-4bbc-a6ea-1327d40e576d",
              type: "text",
              updatedAt: "2026-10-20T12:00:00.000Z",
              value: "My note value",
            },
          },
        },
        description: "Moved note value",
      },
      400: {
        description:
          "Invalid ids or body, or the target note equals the source note",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "A workspace, note or value is missing, unrelated, not owned, or the target workspace is not notes",
      },
      500: {
        description: "Fatal error occurred, see logs for details",
      },
      503: {
        description: "Service unavailable, try again later",
      },
    },
    summary: "Move a note value to another or a new note",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NotesValuesMoveResponse> {
    const userId = await ensureAuth(event);

    const sourceWorkspaceId = ensureCorrectWorkspaceId(event);
    await ensureUserOwnWorkspace(userId, sourceWorkspaceId);

    const sourceNoteId = ensureCorrectNoteId(event);
    await ensureWorkspaceHasNote(sourceNoteId, sourceWorkspaceId);

    const noteValueId = ensureCorrectNoteValueId(event);
    await ensureNoteHasNoteValue(noteValueId, sourceNoteId);

    const validation = NotesValuesValidator.toMove(await readBody(event));
    if (!validation.data) {
      throw createError({
        status: 400,
        statusText: validation.error,
      });
    }

    const { targetNoteId, targetWorkspaceId } = validation.data;
    if (targetNoteId === sourceNoteId) {
      throw createError({
        status: 400,
        statusText: "Target note must be different from source note",
      });
    }

    await ensureUserOwnWorkspace(userId, targetWorkspaceId);
    await ensureWorkspaceType(targetWorkspaceId, WORKSPACE_TYPES.NOTES);
    if (targetNoteId) {
      await ensureWorkspaceHasNote(targetNoteId, targetWorkspaceId);
    }

    const result = await NotesValuesService.move(
      noteValueId,
      sourceWorkspaceId,
      targetWorkspaceId,
      targetNoteId,
    );
    if (result.error) {
      throw createError({
        status: result.error.code === CustomError.codes.RETRY ? 503 : 500,
        statusText: result.error.message,
      });
    }

    return result.data;
  },
});
