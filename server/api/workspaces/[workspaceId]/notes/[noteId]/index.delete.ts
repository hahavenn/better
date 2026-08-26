import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseStatus,
} from "#imports";

import CustomError from "~~/shared/helpers/error/customError.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js";
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";
import ensureWorkspaceHasNote from "~~/server/guards/ensureWorkspaceHasNote.js";

import NotesService from "~~/server/services/notes/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Delete note by provided id and workspaceId with all related note's data",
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

    const noteDeleteResult = await NotesService.deleteById(noteId);
    if (noteDeleteResult.error) {
      throw createError({
        status:
          noteDeleteResult.error.code === CustomError.codes.RETRY ? 503 : 500,
        statusText: noteDeleteResult.error.message,
      });
    }

    setResponseStatus(event, 204);
  },
});
