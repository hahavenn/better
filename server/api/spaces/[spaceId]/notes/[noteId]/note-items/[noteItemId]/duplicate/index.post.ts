import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseStatus,
} from "#imports";

import type { NoteItemsDuplicateResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/duplicate.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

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
      "Duplicate note item by provided id in the same note of the same space",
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
        description: "Id of note item to duplicate",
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
    responses: {
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
      201: {
        content: {
          "application/json": {
            example: {
              complete: false,
              createdAt: "2026-09-28T12:00:00.000Z",
              id: "8a1c2e3f-4b5d-6e7f-8a9b-0c1d2e3f4a5b",
              noteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
              type: "text",
              updatedAt: "2026-09-28T12:00:00.000Z",
              value: "My note item",
            },
          },
        },
        description: "Created duplicate of note item",
      },
      400: {
        description: "Invalid space id, note id or note item id",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Space not found, space's userId is different from requester's userId, note doesn't belong to provided space or note item doesn't belong to provided note",
      },
      500: {
        description: "Fatal error occurred, see logs for details",
      },
      503: {
        description: "Service unavailable, try again later",
      },
    },
    summary: "Duplicate note item by provided id",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NoteItemsDuplicateResponse> {
    const userId = await ensureAuth(event);

    const spaceId = ensureCorrectSpaceId(event);
    await ensureUserOwnSpace(userId, spaceId);
    await ensureSpaceType(spaceId, SPACE_TYPES.NOTES);

    const noteId = ensureCorrectNoteId(event);
    await ensureSpaceHasNote(noteId, spaceId);

    const noteItemId = ensureCorrectNoteItemId(event);
    await ensureNoteHasNoteItem(noteItemId, noteId);

    const noteItemDuplicateResult = await NoteItemsService.duplicate(
      noteItemId,
      spaceId,
    );
    if (noteItemDuplicateResult.error) {
      throw createError({
        status: serviceErrorStatus(noteItemDuplicateResult.error),
        statusText: noteItemDuplicateResult.error.message,
      });
    }

    setResponseStatus(event, 201);

    return noteItemDuplicateResult.data;
  },
});
