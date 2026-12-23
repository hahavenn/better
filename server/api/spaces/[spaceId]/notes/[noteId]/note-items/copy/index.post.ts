import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import type { NoteItemsCopyManyResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/copyMany.js";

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
      "Atomically copy a non-empty unique selection of note items to another note in an owned Notes space. Copies preserve source display order and receive fresh identity and timestamps.",
    parameters: [
      {
        description: "Id of the source space",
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
        description: "Id of the source note",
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
            noteItemIds: [
              "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
            ],
            targetNoteId: "a8f98395-d09d-4bbc-a6ea-1327d40e576d",
            targetSpaceId: "58b41626-d8c7-4fe7-b992-3092a00d9f36",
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
      201: {
        content: {
          "application/json": {
            example: [
              {
                complete: false,
                createdAt: "2026-11-01T12:00:00.000Z",
                id: "8a1c2e3f-4b5d-4e7f-8a9b-0c1d2e3f4a5b",
                noteId: "a8f98395-d09d-4bbc-a6ea-1327d40e576d",
                type: "text",
                updatedAt: "2026-11-01T12:00:00.000Z",
                value: "My note item",
              },
            ],
          },
        },
        description: "Created note item copies in source order",
      },
      400: {
        description: "Invalid ids, body, or identical source and target note",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "A source or target resource is missing, unrelated, or not owned",
      },
      500: {
        description: "Fatal server error",
      },
      503: {
        description: "Temporary database conflict, try again later",
      },
    },
    summary: "Copy selected note items",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NoteItemsCopyManyResponse> {
    const userId = await ensureAuth(event);
    const sourceSpaceId = ensureCorrectSpaceId(event);
    await ensureUserOwnSpace(userId, sourceSpaceId);
    await ensureSpaceType(sourceSpaceId, SPACE_TYPES.NOTES);
    const sourceNoteId = ensureCorrectNoteId(event);
    await ensureSpaceHasNote(sourceNoteId, sourceSpaceId);

    const validation = NoteItemsValidator.toCopyMany(await readBody(event));
    if (!validation.data) {
      throw createError({
        status: 400,
        statusText: validation.error,
      });
    }
    const { noteItemIds, targetNoteId, targetSpaceId } = validation.data;
    if (targetNoteId === sourceNoteId) {
      throw createError({
        status: 400,
        statusText: "Target note must be different from source note",
      });
    }

    await ensureUserOwnSpace(userId, targetSpaceId);
    await ensureSpaceType(targetSpaceId, SPACE_TYPES.NOTES);
    await ensureSpaceHasNote(targetNoteId, targetSpaceId);

    const result = await NoteItemsService.copyMany(
      sourceNoteId,
      noteItemIds,
      targetNoteId,
      targetSpaceId,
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
