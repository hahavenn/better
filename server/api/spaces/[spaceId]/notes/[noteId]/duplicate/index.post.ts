import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseStatus,
} from "#imports";

import type { NotesDuplicateResponse } from "~~/shared/apiResponses/spaces/values/notes/duplicate.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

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
      "Duplicate note by provided id in the same space.<br>The copy fully repeats the original (name, canBeComplete, values with their complete states) and is placed immediately before the original in the notes display order.",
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
        description: "Id of note to duplicate",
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
      201: {
        content: {
          "application/json": {
            example: {
              afterId: null,
              canBeComplete: true,
              palette: null,
              createdAt: "2026-09-28T12:00:00.000Z",
              id: "8a1c2e3f-4b5d-6e7f-8a9b-0c1d2e3f4a5b",
              name: "My note",
              updatedAt: "2026-09-28T12:00:00.000Z",
              values: [
                {
                  complete: true,
                  createdAt: "2026-09-28T12:00:00.000Z",
                  id: "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
                  noteId: "8a1c2e3f-4b5d-6e7f-8a9b-0c1d2e3f4a5b",
                  type: "text",
                  updatedAt: "2026-09-28T12:00:00.000Z",
                  value: "My note item",
                },
              ],
              spaceId: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
            },
          },
        },
        description: "Created duplicate of note (with its values)",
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
        description: "Fatal error occurred, see logs for details",
      },
      503: {
        description: "Service unavailable, try again later",
      },
    },
    summary: "Duplicate note by provided id",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NotesDuplicateResponse> {
    const userId = await ensureAuth(event);

    const spaceId = ensureCorrectSpaceId(event);
    await ensureUserOwnSpace(userId, spaceId);
    await ensureSpaceType(spaceId, SPACE_TYPES.NOTES);

    const noteId = ensureCorrectNoteId(event);
    await ensureSpaceHasNote(noteId, spaceId);

    const noteDuplicateResult = await NotesService.duplicate(noteId, spaceId);
    if (noteDuplicateResult.error) {
      throw createError({
        status: serviceErrorStatus(noteDuplicateResult.error),
        statusText: noteDuplicateResult.error.message,
      });
    }

    setResponseStatus(event, 201);

    return noteDuplicateResult.data;
  },
});
