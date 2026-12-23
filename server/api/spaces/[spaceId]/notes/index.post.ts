import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import type { NotesCreateResponse } from "~~/shared/apiResponses/spaces/values/notes/create.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import NotesValidator from "~~/shared/validators/spaces/values/notes/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectSpaceId from "~~/server/guards/ensureCorrectSpaceId.js";
import ensureSpaceType from "~~/server/guards/ensureSpaceType.js";
import ensureUserOwnSpace from "~~/server/guards/ensureUserOwnSpace.js";

import NotesService from "~~/server/services/spaces/values/notes/index.js";

defineRouteMeta({
  openAPI: {
    description: "Create notes with given data",
    requestBody: {
      content: {
        "application/json": {
          example: [
            {
              afterId: null,
              canBeComplete: false,
              palette: null,
              createdAt: null,
              id: null,
              name: "My awesome note",
              tempId: "temp_1",
              updatedAt: null,
              values: [
                {
                  complete: false,
                  createdAt: null,
                  id: null,
                  noteId: null,
                  type: "text",
                  updatedAt: null,
                  value: "My note 1",
                },
              ],
              spaceId: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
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
        description: "All provided notes were created",
      },
      400: {
        content: {
          "application/json": {
            examples: {
              invalidNote: {
                description:
                  "Occurs when note's structure doesn't passed validation",
              },
              invalidRequestBody: {
                description:
                  "Occurs when provided data structure is different from expected",
              },
            },
          },
        },
        description: "Invalid data for creating notes",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Space not found or space's userId is different from requester's userId",
      },
      500: {
        description: "Fatal error occurred, see logs for details",
      },
      503: {
        description: "Service unavailable, try again later",
      },
    },
    summary: "Create notes with given data",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NotesCreateResponse> {
    const userId = await ensureAuth(event);

    const spaceId = ensureCorrectSpaceId(event);

    await ensureUserOwnSpace(userId, spaceId);
    await ensureSpaceType(spaceId, SPACE_TYPES.NOTES);

    const notes = await readBody(event);
    // Only array of notes is acceptable
    if (!Array.isArray(notes)) {
      throw createError({
        status: 400,
        statusText: "Expected data - array of notes to create",
      });
    }

    const validatedNotesResult = notes?.map((n: unknown) => {
      const noteValidation = NotesValidator.toCreate(n);
      if (!noteValidation.data) {
        throw createError({
          data: n,
          status: 400,
          statusText: noteValidation.error,
        });
      }

      // Space id should be same as provided (from route parameter or etc.)
      if (noteValidation.data.spaceId !== spaceId) {
        throw createError({
          status: 400,
          statusText: `Note's spaceId '${noteValidation.data.spaceId}' is different from given '${spaceId}'`,
        });
      }
      return noteValidation.data;
    });

    const result = await NotesService.create(validatedNotesResult, spaceId);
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
