import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
} from "#imports";

import type { NotesMoveResponse } from "~~/shared/apiResponses/spaces/values/notes/move.js";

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
      "Move a note with all values to another notes space owned by the current user. The note keeps its identity and becomes the first note in the target space. Both order chains and space timestamps are updated atomically.",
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
        description: "Id of the note to move",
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
      200: {
        content: {
          "application/json": {
            example: {
              id: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
              name: "Moved note",
              canBeComplete: true,
              palette: null,
              spaceId: "58b41626-d8c7-4fe7-b992-3092a00d9f36",
              afterId: null,
              createdAt: "2026-10-19T11:00:00.000Z",
              updatedAt: "2026-10-19T12:00:00.000Z",
              values: [
                {
                  id: "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
                  type: "text",
                  value: "Preserved value",
                  complete: true,
                  noteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                  createdAt: "2026-10-19T11:00:00.000Z",
                  updatedAt: "2026-10-19T11:00:00.000Z",
                },
              ],
            },
          },
        },
        description: "Moved note with its unchanged values",
      },
      400: {
        description:
          "Invalid source ids, request body, or target equals source space",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Source or target space not found, not owned by the requester, target is not a notes space, or the note does not belong to the source space",
      },
      500: {
        description: "Fatal error occurred, see logs for details",
      },
      503: {
        description: "Service unavailable, try again later",
      },
    },
    summary: "Move a note to another space",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NotesMoveResponse> {
    const userId = await ensureAuth(event);

    const sourceSpaceId = ensureCorrectSpaceId(event);
    await ensureUserOwnSpace(userId, sourceSpaceId);
    await ensureSpaceType(sourceSpaceId, SPACE_TYPES.NOTES);

    const noteId = ensureCorrectNoteId(event);
    await ensureSpaceHasNote(noteId, sourceSpaceId);

    const validation = NotesValidator.toMove(await readBody(event));
    if (!validation.data) {
      throw createError({
        status: 400,
        statusText: validation.error,
      });
    }

    const { targetSpaceId } = validation.data;
    if (targetSpaceId === sourceSpaceId) {
      throw createError({
        status: 400,
        statusText: "Target space must be different from source space",
      });
    }

    await ensureUserOwnSpace(userId, targetSpaceId);
    await ensureSpaceType(targetSpaceId, SPACE_TYPES.NOTES);

    const moveResult = await NotesService.move(
      noteId,
      sourceSpaceId,
      targetSpaceId,
    );
    if (moveResult.error) {
      throw createError({
        status: serviceErrorStatus(moveResult.error),
        statusText: moveResult.error.message,
      });
    }

    return moveResult.data;
  },
});
