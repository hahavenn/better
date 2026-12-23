import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import NoteItemsValidator from "~~/shared/validators/spaces/values/notes/items/noteItems/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js";
import ensureCorrectNoteItemId from "~~/server/guards/ensureCorrectNoteItemId.js";
import ensureCorrectSpaceId from "~~/server/guards/ensureCorrectSpaceId.js";
import ensureNoteHasNoteItem from "~~/server/guards/ensureNoteHasNoteItem.js";
import ensureSpaceHasNote from "~~/server/guards/ensureSpaceHasNote.js";
import ensureSpaceType from "~~/server/guards/ensureSpaceType.js";
import ensureUserOwnSpace from "~~/server/guards/ensureUserOwnSpace.js";

import NotesService from "~~/server/services/spaces/values/notes/index.js";
import NoteItemsService from "~~/server/services/spaces/values/notes/items/noteItems/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Update note item by provided id, noteId and spaceId.<br>All fields are optional - provide only fields to update.<br>Allowed fields: complete (boolean), type (string), value (string), updatedAt (ISO date string).<br>'complete' can't be true when the related note's 'canBeComplete' is false.<br>Fields createdAt, id and noteId cannot be updated.",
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
        description: "Id of note item to update",
        example: "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
        in: "path",
        name: "noteItemId",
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
            value: "My updated note item",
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
        description: "Success updating note item",
      },
      400: {
        description:
          "Invalid space id, note id, note item id or data to process. Also occurs when 'complete' is true while the related note's 'canBeComplete' is false",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Space not found, space's userId is different from requester's userId, note doesn't belong to provided space or note item doesn't belong to provided note",
      },
      500: {
        description: "Server error when updating note item",
      },
      503: {
        description:
          "Temporary database conflict, try again later (SQLSTATE 40001 or 40P01)",
      },
    },
    summary: "Update note item by provided id",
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

    const noteItemId = ensureCorrectNoteItemId(event);
    await ensureNoteHasNoteItem(noteItemId, noteId);

    const body = await readBody(event);

    const updateNoteItemDataValidation = NoteItemsValidator.toUpdate(body);
    if (!updateNoteItemDataValidation.data) {
      throw createError({
        status: 400,
        statusText: updateNoteItemDataValidation.error,
      });
    }
    const toUpdate = updateNoteItemDataValidation.data;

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
            "Note item 'complete' can't be true when note's 'canBeComplete' is false",
        });
      }
    }

    const updateResult = await NoteItemsService.updateById(
      noteItemId,
      toUpdate,
      noteId,
      spaceId,
    );
    if (updateResult.error) {
      let status = 500;
      switch (updateResult.error.code) {
        case CustomError.codes.NOT_FOUND:
          status = 404;
          break;
        case CustomError.codes.STORAGE: {
          status = 507;
          break;
        }
        case CustomError.codes.RETRY:
          status = 503;
          break;
        default:
          break;
      }
      throw createError({
        status,
        statusText: updateResult.error.message,
      });
    }

    setResponseStatus(event, 204);
  },
});
