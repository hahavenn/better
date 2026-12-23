import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  getQuery,
  readBody,
  setResponseStatus,
} from "#imports";

import type { NoteChecklistUpdateMode } from "~~/server/types/spaces/values/notes/index.js";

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
      "Atomically set checklist mode for selected notes using a non-empty JSON array of unique { id, enabled } objects without query parameters, or for every note only when the request has no body and query is exactly checklistAll=true&enabled=true|false. Disabling checklist mode resets every affected note item to incomplete.",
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
          "Explicit opt-in for updating every note. Must equal true and may only be used without a request body.",
        example: "true",
        in: "query",
        name: "checklistAll",
        required: false,
        schema: {
          enum: [
            "true",
          ],
          type: "string",
        },
      },
      {
        description:
          "Checklist target for all-mode. Must be true or false and may only be used with checklistAll=true without a request body.",
        example: "false",
        in: "query",
        name: "enabled",
        required: false,
        schema: {
          enum: [
            "false",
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
            {
              enabled: true,
              id: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
            },
            {
              enabled: false,
              id: "85e878d6-d3f9-4654-8e22-77de0d57475e",
            },
          ],
          schema: {
            items: {
              additionalProperties: false,
              properties: {
                enabled: {
                  type: "boolean",
                },
                id: {
                  format: "uuid",
                  type: "string",
                },
              },
              required: [
                "id",
                "enabled",
              ],
              type: "object",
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
      204: {
        description: "Checklist mode updated successfully",
      },
      400: {
        description:
          "Invalid space id, selected body or all query; missing mode; or selected and all modes were combined",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Space not found, space belongs to another user or at least one selected note does not belong to the space",
      },
      500: {
        description: "Server error when updating checklist mode",
      },
      503: {
        description:
          "Temporary database conflict, try again later (SQLSTATE 40001 or 40P01)",
      },
    },
    summary: "Set checklist mode for selected or all notes",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event) {
    const userId = await ensureAuth(event);

    const spaceId = ensureCorrectSpaceId(event);
    await ensureUserOwnSpace(userId, spaceId);
    await ensureSpaceType(spaceId, SPACE_TYPES.NOTES);

    const body = await readBody(event);
    const query = getQuery(event);
    const hasBody = body !== undefined;
    const hasQuery = Object.keys(query).length > 0;

    if (hasBody && hasQuery) {
      throw createError({
        status: 400,
        statusText:
          "Query parameters cannot be combined with selected checklist updates",
      });
    }

    let mode: NoteChecklistUpdateMode;
    if (hasBody) {
      const validation = NotesValidator.toSetChecklistMany(body);
      if (!validation.data) {
        throw createError({
          status: 400,
          statusText: validation.error,
        });
      }

      mode = {
        type: "selected",
        updates: validation.data,
      };
    } else {
      const validation = NotesValidator.setChecklistAllQuery(query);
      if (!validation.data) {
        throw createError({
          status: 400,
          statusText: validation.error,
        });
      }

      mode = {
        enabled: validation.data.enabled === "true",
        type: "all",
      };
    }

    const result = await NotesService.setChecklist(spaceId, mode);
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

    setResponseStatus(event, 204);
  },
});
