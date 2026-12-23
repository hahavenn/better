import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import type { NoteItemsDuplicateManyResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/duplicateMany.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import NoteItemsValidator from "~~/shared/validators/spaces/values/notes/items/noteItems/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js";
import ensureCorrectSpaceId from "~~/server/guards/ensureCorrectSpaceId.js";
import ensureSpaceHasNote from "~~/server/guards/ensureSpaceHasNote.js";
import ensureSpaceType from "~~/server/guards/ensureSpaceType.js";
import ensureUserOwnSpace from "~~/server/guards/ensureUserOwnSpace.js";

import NoteItemsService from "~~/server/services/spaces/values/notes/items/noteItems/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Atomically duplicate a non-empty unique selection of note items in the same note. Duplicates preserve source display order and receive fresh identity and timestamps.",
    parameters: [
      {
        description: "Id of the related space",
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
        description: "Id of the related note",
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
          example: [
            "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
          ],
        },
      },
      required: true,
    },
    responses: {
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
      201: {
        content: {
          "application/json": {
            example: [
              {
                complete: false,
                createdAt: "2026-11-01T12:00:00.000Z",
                id: "8a1c2e3f-4b5d-4e7f-8a9b-0c1d2e3f4a5b",
                noteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                type: "text",
                updatedAt: "2026-11-01T12:00:00.000Z",
                value: "My note item",
              },
            ],
          },
        },
        description: "Created duplicates in source order",
      },
      400: {
        description: "Invalid ids or body",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description: "A source resource is missing, unrelated, or not owned",
      },
      500: {
        description: "Fatal server error",
      },
      503: {
        description: "Temporary database conflict, try again later",
      },
    },
    summary: "Duplicate selected note items",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NoteItemsDuplicateManyResponse> {
    const userId = await ensureAuth(event);
    const spaceId = ensureCorrectSpaceId(event);
    await ensureUserOwnSpace(userId, spaceId);
    await ensureSpaceType(spaceId, SPACE_TYPES.NOTES);
    const noteId = ensureCorrectNoteId(event);
    await ensureSpaceHasNote(noteId, spaceId);

    const validation = NoteItemsValidator.toDuplicateMany(
      await readBody(event),
    );
    if (!validation.data) {
      throw createError({
        status: 400,
        statusText: validation.error,
      });
    }

    const result = await NoteItemsService.duplicateMany(
      spaceId,
      noteId,
      validation.data,
    );
    if (result.error) {
      throw createError({
        status:
          result.error.code === CustomError.codes.NOT_FOUND
            ? 404
            : serviceErrorStatus(result.error),
        statusText: result.error.message,
      });
    }

    setResponseStatus(event, 201);
    return result.data;
  },
});
