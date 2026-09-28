import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseStatus,
} from "#imports";

import type { NotesValuesDuplicateResponse } from "~~/shared/apiResponses/workspaces/values/notes/values/notesValues/duplicate.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js";
import ensureCorrectNoteValueId from "~~/server/guards/ensureCorrectNoteValueId.js";
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";
import ensureNoteHasNoteValue from "~~/server/guards/ensureNoteHasNoteValue.js";
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";
import ensureWorkspaceHasNote from "~~/server/guards/ensureWorkspaceHasNote.js";

import NotesValuesService from "~~/server/services/workspaces/values/notes/values/notesValues/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Duplicate note value by provided id in the same note of the same workspace",
    parameters: [
      {
        description: "Id of related workspace",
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
        description: "Id of related note",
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
        description: "Id of note value to duplicate",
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
    responses: {
      201: {
        content: {
          "application/json": {
            example: {
              complete: false,
              createdAt: "2026-09-28T12:00:00.000Z",
              id: "8a1c2e3f-4b5d-6e7f-8a9b-0c1d2e3f4a5b",
              noteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
              type: "text",
              updatedAt: "2026-09-28T12:00:00.000Z",
              value: "My note value",
            },
          },
        },
        description: "Created duplicate of note value",
      },
      400: {
        description: "Invalid workspace id, note id or note value id",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Workspace not found, workspace's userId is different from requester's userId, note doesn't belong to provided workspace or note value doesn't belong to provided note",
      },
      500: {
        description: "Fatal error occurred, see logs for details",
      },
      503: {
        description: "Service unavailable, try again later",
      },
    },
    summary: "Duplicate note value by provided id",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NotesValuesDuplicateResponse> {
    const userId = await ensureAuth(event);

    const workspaceId = ensureCorrectWorkspaceId(event);
    await ensureUserOwnWorkspace(userId, workspaceId);

    const noteId = ensureCorrectNoteId(event);
    await ensureWorkspaceHasNote(noteId, workspaceId);

    const noteValueId = ensureCorrectNoteValueId(event);
    await ensureNoteHasNoteValue(noteValueId, noteId);

    const noteValueDuplicateResult = await NotesValuesService.duplicate(
      noteValueId,
      workspaceId,
    );
    if (noteValueDuplicateResult.error) {
      throw createError({
        status:
          noteValueDuplicateResult.error.code === CustomError.codes.RETRY
            ? 503
            : 500,
        statusText: noteValueDuplicateResult.error.message,
      });
    }

    setResponseStatus(event, 201);

    return noteValueDuplicateResult.data;
  },
});
