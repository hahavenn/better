import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  getQuery,
  readBody,
  setResponseStatus,
} from "#imports";

import type { NotesDuplicateManyResponse } from "~~/shared/apiResponses/spaces/values/notes/duplicateMany.js";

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
    description:
      "Atomically duplicate selected notes by a non-empty JSON array of unique note ids, or duplicate every note only when the request has no body and query parameter duplicateAll=true. Each full copy is placed immediately before its original.",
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
        description:
          "Explicit opt-in for duplicating every note. Must equal true and may only be used without a request body.",
        example: "true",
        in: "query",
        name: "duplicateAll",
        required: false,
        schema: {
          enum: [
            "true",
          ],
          type: "string",
        },
      },
    ],
    requestBody: {
      content: {
        "application/json": {
          example: [
            "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
            "85e878d6-d3f9-4654-8e22-77de0d57475e",
          ],
          schema: {
            items: {
              format: "uuid",
              type: "string",
            },
            minItems: 1,
            type: "array",
          },
        },
      },
      required: false,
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
                afterId: null,
                canBeComplete: true,
                palette: null,
                createdAt: "2026-10-22T12:00:00.000Z",
                id: "8a1c2e3f-4b5d-4e7f-8a9b-0c1d2e3f4a5b",
                name: "My note",
                updatedAt: "2026-10-22T12:00:00.000Z",
                values: [],
                spaceId: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
              },
            ],
          },
        },
        description: "Created full duplicates in source display order",
      },
      400: {
        description:
          "Invalid space id, body or query; missing duplication mode; or selected and duplicate-all modes were combined",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Space not found, space belongs to another user or at least one selected note does not belong to the space",
      },
      500: {
        description: "Server error when duplicating notes",
      },
      503: {
        description:
          "Temporary database conflict, try again later (SQLSTATE 40001 or 40P01)",
      },
    },
    summary: "Duplicate selected or all notes",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NotesDuplicateManyResponse> {
    const userId = await ensureAuth(event);

    const spaceId = ensureCorrectSpaceId(event);
    await ensureUserOwnSpace(userId, spaceId);
    await ensureSpaceType(spaceId, SPACE_TYPES.NOTES);

    const body = await readBody(event);
    const query = getQuery(event);

    let noteIds: string[] | null;
    if (body === undefined) {
      const queryValidation = NotesValidator.duplicateAllQuery(query);
      if (queryValidation.error) {
        throw createError({
          status: 400,
          statusText: queryValidation.error,
        });
      }

      noteIds = null;
    } else {
      if (Object.keys(query).length > 0) {
        throw createError({
          status: 400,
          statusText:
            "Query parameters cannot be combined with selected note ids",
        });
      }

      const bodyValidation = NotesValidator.toDuplicate(body);
      if (!bodyValidation.data) {
        throw createError({
          status: 400,
          statusText: bodyValidation.error,
        });
      }

      noteIds = bodyValidation.data;
    }

    const result = await NotesService.duplicateMany(spaceId, noteIds);
    if (result.error) {
      let status = 500;
      switch (result.error.code) {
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
        statusText: result.error.message,
      });
    }

    setResponseStatus(event, 201);

    return result.data;
  },
});
