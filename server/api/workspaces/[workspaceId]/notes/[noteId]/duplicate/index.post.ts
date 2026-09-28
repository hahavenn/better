import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseStatus,
} from "#imports";

import type { NotesDuplicateResponse } from "~~/shared/apiResponses/workspaces/values/notes/duplicate.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js";
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";
import ensureWorkspaceHasNote from "~~/server/guards/ensureWorkspaceHasNote.js";

import NotesService from "~~/server/services/workspaces/values/notes/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Duplicate note by provided id in the same workspace.<br>The copy fully repeats the original (name, canBeComplete, values with their complete states) and is placed immediately before the original in the notes display order.",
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
        description: "Id of note to duplicate",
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
    responses: {
      201: {
        content: {
          "application/json": {
            example: {
              afterId: null,
              canBeComplete: true,
              createdAt: "2026-09-28T12:00:00.000Z",
              id: "8a1c2e3f-4b5d-6e7f-8a9b-0c1d2e3f4a5b",
              name: "My note",
              updatedAt: "2026-09-28T12:00:00.000Z",
              values: [
                {
                  complete: true,
                  createdAt: "2026-09-28T12:00:00.000Z",
                  id: "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
                  noteId: "8a1c2e3f-4b5d-6e7f-8a9b-0c1d2e3f4a5b",
                  type: "text",
                  updatedAt: "2026-09-28T12:00:00.000Z",
                  value: "My note value",
                },
              ],
              workspaceId: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
            },
          },
        },
        description: "Created duplicate of note (with its values)",
      },
      400: {
        description: "Invalid workspace id or note id",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Workspace not found, workspace's userId is different from requester's userId or note doesn't belong to provided workspace",
      },
      500: {
        description: "Fatal error occurred, see logs for details",
      },
      503: {
        description: "Service unavailable, try again later",
      },
    },
    summary: "Duplicate note by provided id",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NotesDuplicateResponse> {
    const userId = await ensureAuth(event);

    const workspaceId = ensureCorrectWorkspaceId(event);
    await ensureUserOwnWorkspace(userId, workspaceId);

    const noteId = ensureCorrectNoteId(event);
    await ensureWorkspaceHasNote(noteId, workspaceId);

    const noteDuplicateResult = await NotesService.duplicate(
      noteId,
      workspaceId,
    );
    if (noteDuplicateResult.error) {
      throw createError({
        status:
          noteDuplicateResult.error.code === CustomError.codes.RETRY
            ? 503
            : 500,
        statusText: noteDuplicateResult.error.message,
      });
    }

    setResponseStatus(event, 201);

    return noteDuplicateResult.data;
  },
});
