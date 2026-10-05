import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseStatus,
} from "#imports";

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
    description: "Delete note value by provided id, noteId, workspaceId",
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
        description: "Id of note value to delete",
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
      204: {
        description: "Success deleting note value",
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
        description: "Server error when deleting note value",
      },
      503: {
        description:
          "Database is busy, try again later. Occurs when database is locked (SQLITE_BUSY)",
      },
    },
    summary: "Delete note value by provided id",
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

    const noteValueId = ensureCorrectNoteValueId(event);
    await ensureNoteHasNoteValue(noteValueId, noteId);

    const noteValueDeleteResult = await NotesValuesService.deleteById(
      noteValueId,
      noteId,
      workspaceId,
    );
    if (noteValueDeleteResult.error) {
      throw createError({
        status:
          noteValueDeleteResult.error.code === CustomError.codes.RETRY
            ? 503
            : 500,
        statusText: noteValueDeleteResult.error.message,
      });
    }

    setResponseStatus(event, 204);
  },
});
