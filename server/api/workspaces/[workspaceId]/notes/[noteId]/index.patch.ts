import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import CustomError from "~~/shared/helpers/error/customError.js";

import NotesValidator from "~~/shared/validators/workspaces/values/notes/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js";
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";
import ensureWorkspaceHasNote from "~~/server/guards/ensureWorkspaceHasNote.js";

import NotesService from "~~/server/services/workspaces/values/notes/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Update note by provided id and workspaceId.<br>All fields are optional - provide only fields to update.<br>Allowed fields: afterId (uuid v4 | null), canBeComplete (boolean), name (string, max 100 | null), updatedAt (ISO date string).<br>When 'canBeComplete' is updated to false - all note's values lose their complete state.<br>Fields createdAt, id and workspaceId cannot be updated.",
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
        description: "Id of note to update",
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
            afterId: null,
            canBeComplete: false,
            name: "My new note name",
            updatedAt: "2026-04-26T15:49:30.472Z",
          },
        },
      },
      required: true,
    },
    responses: {
      204: {
        description: "Success updating note",
      },
      400: {
        description: "Invalid workspace id, note id or data to process",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Workspace not found, workspace's userId is different from requester's userId or note doesn't belong to provided workspace",
      },
      500: {
        description: "Server error when updating note",
      },
      503: {
        description:
          "Database is busy, try again later. Occurs when database is locked (SQLITE_BUSY)",
      },
    },
    summary: "Update note by provided id",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event) {
    const userId = await ensureAuth(event);

    const workspaceId = ensureCorrectWorkspaceId(event);
    await ensureUserOwnWorkspace(userId, workspaceId);

    const noteId = ensureCorrectNoteId(event);
    await ensureWorkspaceHasNote(noteId, workspaceId);

    const body = await readBody(event);

    const updateNoteDataValidation = NotesValidator.toUpdate(noteId, body);
    if (!updateNoteDataValidation.data) {
      throw createError({
        status: 400,
        statusText: updateNoteDataValidation.error,
      });
    }
    const toUpdate = updateNoteDataValidation.data;

    const updateResult = await NotesService.updateById(
      noteId,
      toUpdate,
      workspaceId,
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
