import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import CustomError from "~~/shared/helpers/error/customError.js";

import NotesValuesValidator from "~~/shared/validators/workspaces/values/notes/values/notesValues/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js";
import ensureCorrectNoteValueId from "~~/server/guards/ensureCorrectNoteValueId.js";
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";
import ensureNoteHasNoteValue from "~~/server/guards/ensureNoteHasNoteValue.js";
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";
import ensureWorkspaceHasNote from "~~/server/guards/ensureWorkspaceHasNote.js";

import NotesService from "~~/server/services/workspaces/values/notes/index.js";
import NotesValuesService from "~~/server/services/workspaces/values/notes/values/notesValues/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Update note value by provided id, noteId and workspaceId.<br>All fields are optional - provide only fields to update.<br>Allowed fields: complete (boolean), type (string), value (string), updatedAt (ISO date string).<br>'complete' can't be true when the related note's 'canBeComplete' is false.<br>Fields createdAt, id and noteId cannot be updated.",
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
        description: "Id of note value to update",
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
            complete: true,
            type: "text",
            updatedAt: "2026-04-26T15:49:30.472Z",
            value: "My updated note value",
          },
        },
      },
      required: true,
    },
    responses: {
      204: {
        description: "Success updating note value",
      },
      400: {
        description:
          "Invalid workspace id, note id, note value id or data to process. Also occurs when 'complete' is true while the related note's 'canBeComplete' is false",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Workspace not found, workspace's userId is different from requester's userId, note doesn't belong to provided workspace or note value doesn't belong to provided note",
      },
      500: {
        description: "Server error when updating note value",
      },
      503: {
        description:
          "Database is busy, try again later. Occurs when database is locked (SQLITE_BUSY)",
      },
    },
    summary: "Update note value by provided id",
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
      const noteCanBeComplete = (
        await NotesService.getById(noteId, [
          "canBeComplete",
        ])
      ).data?.canBeComplete;

      if (noteCanBeComplete === false) {
        throw createError({
          status: 400,
          statusText:
            "Note value 'complete' can't be true when note's 'canBeComplete' is false",
        });
      }
    }

    const updateResult = await NotesValuesService.updateById(
      noteValueId,
      toUpdate,
      noteId,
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
