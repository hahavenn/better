import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
} from "#imports";

import type { NoteItemsMoveResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/move.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

import NoteItemsValidator from "~~/shared/validators/spaces/values/notes/items/noteItems/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js";
import ensureCorrectNoteItemId from "~~/server/guards/ensureCorrectNoteItemId.js";
import ensureCorrectSpaceId from "~~/server/guards/ensureCorrectSpaceId.js";
import ensureNoteHasNoteItem from "~~/server/guards/ensureNoteHasNoteItem.js";
import ensureSpaceHasNote from "~~/server/guards/ensureSpaceHasNote.js";
import ensureSpaceType from "~~/server/guards/ensureSpaceType.js";
import ensureUserOwnSpace from "~~/server/guards/ensureUserOwnSpace.js";

import NoteItemsService from "~~/server/services/spaces/values/notes/items/noteItems/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Move a note item to another note in an owned notes space, or create an untitled non-completable target note when targetNoteId is null. Identity and createdAt are preserved; relation, updatedAt, completion normalization and parent timestamps are committed atomically.",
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
      {
        description: "Id of the source note item",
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
            targetSpaceId: "58b41626-d8c7-4fe7-b992-3092a00d9f36",
            targetNoteId: "a8f98395-d09d-4bbc-a6ea-1327d40e576d",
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
      200: {
        content: {
          "application/json": {
            example: {
              complete: false,
              createdAt: "2026-10-19T12:00:00.000Z",
              id: "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
              noteId: "a8f98395-d09d-4bbc-a6ea-1327d40e576d",
              type: "text",
              updatedAt: "2026-10-20T12:00:00.000Z",
              value: "My note item",
            },
          },
        },
        description: "Moved note item",
      },
      400: {
        description:
          "Invalid ids or body, or the target note equals the source note",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "A space, note or value is missing, unrelated, not owned, or the target space is not notes",
      },
      500: {
        description: "Fatal error occurred, see logs for details",
      },
      503: {
        description: "Service unavailable, try again later",
      },
    },
    summary: "Move a note item to another or a new note",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NoteItemsMoveResponse> {
    const userId = await ensureAuth(event);

    const sourceSpaceId = ensureCorrectSpaceId(event);
    await ensureUserOwnSpace(userId, sourceSpaceId);
    await ensureSpaceType(sourceSpaceId, SPACE_TYPES.NOTES);

    const sourceNoteId = ensureCorrectNoteId(event);
    await ensureSpaceHasNote(sourceNoteId, sourceSpaceId);

    const noteItemId = ensureCorrectNoteItemId(event);
    await ensureNoteHasNoteItem(noteItemId, sourceNoteId);

    const validation = NoteItemsValidator.toMove(await readBody(event));
    if (!validation.data) {
      throw createError({
        status: 400,
        statusText: validation.error,
      });
    }

    const { targetNoteId, targetSpaceId } = validation.data;
    if (targetNoteId === sourceNoteId) {
      throw createError({
        status: 400,
        statusText: "Target note must be different from source note",
      });
    }

    await ensureUserOwnSpace(userId, targetSpaceId);
    await ensureSpaceType(targetSpaceId, SPACE_TYPES.NOTES);
    if (targetNoteId) {
      await ensureSpaceHasNote(targetNoteId, targetSpaceId);
    }

    const result = await NoteItemsService.move(
      noteItemId,
      sourceSpaceId,
      targetSpaceId,
      targetNoteId,
    );
    if (result.error) {
      throw createError({
        status: serviceErrorStatus(result.error),
        statusText: result.error.message,
      });
    }

    return result.data;
  },
});
