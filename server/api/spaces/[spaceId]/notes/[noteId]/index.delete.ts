import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseStatus,
} from "#imports";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import CustomError from "~~/shared/helpers/error/customError.js";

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
      "Delete note by provided id and spaceId with all related note's data",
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
        description: "Id of note to delete",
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
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
      204: {
        description: "Success deleting note",
      },
      400: {
        description: "Invalid space id or note id",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Space not found, space's userId is different from requester's userId or note doesn't belong to provided space",
      },
      500: {
        description: "Server error when deleting note",
      },
      503: {
        description:
          "Temporary database conflict, try again later (SQLSTATE 40001 or 40P01)",
      },
    },
    summary: "Delete note by provided id",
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

    const noteDeleteResult = await NotesService.deleteById(noteId, spaceId);
    if (noteDeleteResult.error) {
      let status = 500;
      switch (noteDeleteResult.error.code) {
        case CustomError.codes.NOT_FOUND: {
          status = 404;
          break;
        }
        case CustomError.codes.STORAGE: {
          status = 507;
          break;
        }
        case CustomError.codes.RETRY: {
          status = 503;
          break;
        }
        default: {
          break;
        }
      }

      throw createError({
        status,
        statusText: noteDeleteResult.error.message,
      });
    }

    setResponseStatus(event, 204);
  },
});
