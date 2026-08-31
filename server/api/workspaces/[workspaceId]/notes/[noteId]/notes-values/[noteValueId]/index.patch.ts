import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import CustomError from "~~/shared/helpers/error/customError.js";

import NotesValuesValidator from "~~/shared/validators/notesValues/index.js";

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
        description: "Id of related note",
        example: "uuid4",
        in: "path",
        name: "noteId",
        required: true,
        schema: {
          type: "string",
        },
      },
      {
        description: "Id of noteValue to update",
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

    const noteValueId = ensureCorrectNoteValueId(event);
    await ensureNoteHasNoteValue(noteValueId, noteId);

    const body = await readBody(event);

    const updateNoteValueDataValidation = NotesValuesValidator.toUpdate(body);
    if (!updateNoteValueDataValidation.data) {
      throw createError({
        status: 400,
        statusText: updateNoteValueDataValidation.error,
      });
    }
    const toUpdate = updateNoteValueDataValidation.data;

    if (toUpdate.complete === true) {
      const canBeComplete =
        toUpdate.canBeComplete ??
        (
          await NotesValuesService.getById(noteValueId, [
            "canBeComplete",
          ])
        ).data?.canBeComplete;

      if (canBeComplete === false) {
        throw createError({
          status: 400,
          statusText:
            "Note value 'complete' can't be true when 'canBeComplete' is false",
        });
      }
    }

    const updateResult = await NotesValuesService.updateById(
      noteValueId,
      toUpdate,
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
