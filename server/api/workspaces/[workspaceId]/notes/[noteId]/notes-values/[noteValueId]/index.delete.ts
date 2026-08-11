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

import NotesValuesService from "~~/server/services/notesValues/index.js";

defineRouteMeta({
  openAPI: {
    description: "Delete noteValue by provided id, noteId, workspaceId",
    parameters: [
      {
        description: "Id of related workspace",
        example: "uuid4",
        in: "path",
        name: "workspaceId",
        required: true,
        schema: {
          type: "string",
        },
      },
      {
        description: "Id of note to delete",
        example: "uuid4",
        in: "path",
        name: "noteId",
        required: true,
        schema: {
          type: "string",
        },
      },
      {
        description: "Id of noteValue to delete",
        example: "uuid4",
        in: "path",
        name: "noteValueId",
        required: true,
        schema: {
          type: "string",
        },
      },
    ],
    responses: {},
    summary: "Delete note by provided id",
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

    const noteValueDeleteResult =
      await NotesValuesService.deleteById(noteValueId);
    if (noteValueDeleteResult.error) {
      throw createError({
        status:
          noteValueDeleteResult.error.code === CustomError.codes.RETRY
            ? 503
            : 500,
        statusText: noteValueDeleteResult.error.message,
      });
    }

    setResponseStatus(event, 200);
  },
});
