import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

import NotesValidator from "~~/shared/validators/spaces/values/notes/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js";
import ensureCorrectSpaceId from "~~/server/guards/ensureCorrectSpaceId.js";
import ensureSpaceHasNote from "~~/server/guards/ensureSpaceHasNote.js";
import ensureSpaceType from "~~/server/guards/ensureSpaceType.js";
import ensureUserOwnSpace from "~~/server/guards/ensureUserOwnSpace.js";

import NotesService from "~~/server/services/spaces/values/notes/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Update note by provided id and spaceId.<br>All fields are optional - provide only fields to update.<br>Allowed fields: afterId (uuid v4 | null), canBeComplete (boolean), name (string, max 100 | null), palette (fixed palette name | null), updatedAt (ISO date string).<br>Palette null follows the current application theme; omitting palette preserves its current value.<br>When 'canBeComplete' is updated to false - all note's items lose their complete state.<br>Fields createdAt, id and spaceId cannot be updated.",
    parameters: [
      {
        description: "Id of related space",
        example: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
        in: "path",
        name: "spaceId",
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
            palette: null,
            name: "My new note name",
            updatedAt: "2026-04-26T15:49:30.472Z",
          },
        },
      },
      required: true,
    },
    responses: {
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
      204: {
        description: "Success updating note",
      },
      400: {
        description: "Invalid space id, note id or data to process",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Space not found, space's userId is different from requester's userId or note doesn't belong to provided space",
      },
      500: {
        description: "Server error when updating note",
      },
      503: {
        description:
          "Temporary database conflict, try again later (SQLSTATE 40001 or 40P01)",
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

    const spaceId = ensureCorrectSpaceId(event);
    await ensureUserOwnSpace(userId, spaceId);
    await ensureSpaceType(spaceId, SPACE_TYPES.NOTES);

    const noteId = ensureCorrectNoteId(event);
    await ensureSpaceHasNote(noteId, spaceId);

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
      spaceId,
    );
    if (updateResult.error) {
      throw createError({
        status: serviceErrorStatus(updateResult.error),
        statusText: updateResult.error.message,
      });
    }

    setResponseStatus(event, 204);
  },
});
