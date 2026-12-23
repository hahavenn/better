import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  getQuery,
  readBody,
  setResponseStatus,
} from "#imports";

import type { NotesCopyManyResponse } from "~~/shared/apiResponses/spaces/values/notes/copyMany.js";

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
      "Atomically copy selected notes by a strict body containing targetSpaceId and a non-empty array of unique noteIds, or copy every note when the strict target-only body is combined with copyAll=true. Copies form a source-ordered block at the start of the target Notes space and receive fresh ids and timestamps; the source is unchanged.",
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
        description:
          "Explicit opt-in for copying every note. Must equal true and may only be combined with the target-only body.",
        example: "true",
        in: "query",
        name: "copyAll",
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
          examples: {
            all: {
              value: {
                targetSpaceId: "58b41626-d8c7-4fe7-b992-3092a00d9f36",
              },
            },
            selected: {
              value: {
                noteIds: [
                  "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                  "85e878d6-d3f9-4654-8e22-77de0d57475e",
                ],
                targetSpaceId: "58b41626-d8c7-4fe7-b992-3092a00d9f36",
              },
            },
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
                afterId: null,
                canBeComplete: true,
                palette: null,
                createdAt: "2026-10-22T12:00:00.000Z",
                id: "8a1c2e3f-4b5d-4e7f-8a9b-0c1d2e3f4a5b",
                name: "Copied note",
                updatedAt: "2026-10-22T12:00:00.000Z",
                values: [],
                spaceId: "58b41626-d8c7-4fe7-b992-3092a00d9f36",
              },
            ],
          },
        },
        description: "Created full copies in source display order",
      },
      400: {
        description:
          "Invalid source id, body or query; source equals target; or selected and copy-all modes were combined",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Source or target space not found, not owned by the requester, target is not a Notes space, or at least one selected note does not belong to the source",
      },
      500: {
        description: "Server error when copying notes",
      },
      503: {
        description:
          "Temporary database conflict, try again later (SQLSTATE 40001 or 40P01)",
      },
    },
    summary: "Copy selected or all notes to another space",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NotesCopyManyResponse> {
    const userId = await ensureAuth(event);

    const sourceSpaceId = ensureCorrectSpaceId(event);
    await ensureUserOwnSpace(userId, sourceSpaceId);
    await ensureSpaceType(sourceSpaceId, SPACE_TYPES.NOTES);

    const body = await readBody(event);
    const query = getQuery(event);

    let noteIds: string[] | null;
    let targetSpaceId: string;
    if (Object.keys(query).length > 0) {
      const queryValidation = NotesValidator.copyAllQuery(query);
      if (queryValidation.error) {
        throw createError({
          status: 400,
          statusText: queryValidation.error,
        });
      }

      const bodyValidation = NotesValidator.toCopy(body);
      if (!bodyValidation.data) {
        throw createError({
          status: 400,
          statusText: bodyValidation.error,
        });
      }

      noteIds = null;
      targetSpaceId = bodyValidation.data.targetSpaceId;
    } else {
      const bodyValidation = NotesValidator.toCopyMany(body);
      if (!bodyValidation.data) {
        throw createError({
          status: 400,
          statusText: bodyValidation.error,
        });
      }

      noteIds = bodyValidation.data.noteIds;
      targetSpaceId = bodyValidation.data.targetSpaceId;
    }

    if (targetSpaceId === sourceSpaceId) {
      throw createError({
        status: 400,
        statusText: "Target space must be different from source space",
      });
    }

    await ensureUserOwnSpace(userId, targetSpaceId);
    await ensureSpaceType(targetSpaceId, SPACE_TYPES.NOTES);

    const result = await NotesService.copyMany(
      sourceSpaceId,
      noteIds,
      targetSpaceId,
    );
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
