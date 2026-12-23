import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import type { NoteItemsCreateResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/create.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import NoteItemsValidator from "~~/shared/validators/spaces/values/notes/items/noteItems/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js";
import ensureCorrectSpaceId from "~~/server/guards/ensureCorrectSpaceId.js";
import ensureSpaceHasNote from "~~/server/guards/ensureSpaceHasNote.js";
import ensureSpaceType from "~~/server/guards/ensureSpaceType.js";
import ensureUserOwnSpace from "~~/server/guards/ensureUserOwnSpace.js";

import NotesService from "~~/server/services/spaces/values/notes/index.js";
import NoteItemsService from "~~/server/services/spaces/values/notes/items/noteItems/index.js";

defineRouteMeta({
  openAPI: {
    description: "Create note items with given data",
    requestBody: {
      content: {
        "application/json": {
          example: [
            {
              complete: false,
              createdAt: null,
              id: null,
              noteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
              tempId: "temp_1",
              type: "text",
              updatedAt: null,
              value: "My note 1",
            },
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
            example: {
              success: [
                {
                  id: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
                  tempId: "temp_1",
                },
              ],
            },
          },
        },
        description: "All provided note items were created",
      },
      400: {
        content: {
          "application/json": {
            examples: {
              invalidNoteItem: {
                description:
                  "Occurs when note item's structure doesn't pass validation",
              },
              invalidRequestBody: {
                description:
                  "Occurs when provided data structure is different from expected",
              },
              noteCannotBeComplete: {
                description:
                  "Occurs when note item's 'complete' is true while the related note's 'canBeComplete' is false",
              },
            },
          },
        },
        description: "Invalid data for creating note items",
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
    summary: "Create note items with given data",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NoteItemsCreateResponse> {
    const userId = await ensureAuth(event);

    const spaceId = ensureCorrectSpaceId(event);

    await ensureUserOwnSpace(userId, spaceId);
    await ensureSpaceType(spaceId, SPACE_TYPES.NOTES);

    const noteId = ensureCorrectNoteId(event);

    await ensureSpaceHasNote(noteId, spaceId);

    // Only an array of note items is acceptable
    const noteItems = await readBody(event);
    if (!Array.isArray(noteItems)) {
      throw createError({
        status: 400,
        statusText: "Expected data - array of note items to create",
      });
    }
    const validatedNoteItemsResult = noteItems.map((n: unknown) => {
      const noteValidation = NoteItemsValidator.toCreate(n);
      if (!noteValidation.data) {
        throw createError({
          data: n,
          status: 400,
          statusText: noteValidation.error,
        });
      }

      // Space id should be same as provided (from route parameter or etc.)
      if (noteValidation.data.noteId !== noteId) {
        throw createError({
          status: 400,
          statusText: `Note item's noteId '${noteValidation.data.noteId}' is different from given '${noteId}'`,
        });
      }

      return noteValidation.data;
    });

    // Note item's 'complete' can only be true when the related note's
    // 'canBeComplete' is true — check it against the parent note
    if (validatedNoteItemsResult.some((v) => v.complete === true)) {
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

    const result = await NoteItemsService.create(
      validatedNoteItemsResult,
      spaceId,
    );
    if ("error" in result) {
      const code = result.error.code;
      let status = 500;
      switch (code) {
        case CustomError.codes.STORAGE: {
          status = 507;
          break;
        }
        case CustomError.codes.RETRY: {
          status = 503;
          break;
        }
        case CustomError.codes.NOT_FOUND: {
          status = 404;
          break;
        }
        default: {
          break;
        }
      }

      throw createError({
        status,
        statusText: result.error.message,
      });
    }

    setResponseStatus(event, 201);

    return result;
  },
});
