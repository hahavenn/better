import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import CustomError from "~~/shared/helpers/error/customError.js";

import NotesValidator from "~~/shared/validators/notes/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js";
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";
import ensureWorkspaceHasNote from "~~/server/guards/ensureWorkspaceHasNote.js";

import NotesService from "~~/server/services/notes/index.js";

defineRouteMeta({
  openAPI: {
    description: "Update note by provided id and workspaceId",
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
        description: "Id of note to update",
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

    const updateResult = await NotesService.updateById(noteId, toUpdate);
    if (updateResult.error) {
      throw createError({
        status: updateResult.error.code === CustomError.codes.RETRY ? 503 : 500,
        statusText: updateResult.error.message,
      });
    }

    setResponseStatus(event, 204);
  },
});
