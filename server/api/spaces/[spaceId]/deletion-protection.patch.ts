import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import CustomError from "~~/shared/helpers/error/customError.js";

import SpacesValidator from "~~/shared/validators/spaces/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectSpaceId from "~~/server/guards/ensureCorrectSpaceId.js";
import ensureUserOwnSpace from "~~/server/guards/ensureUserOwnSpace.js";

import SpacesService from "~~/server/services/spaces/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Enable deletion protection without credentials or disable it after verifying the authenticated user's current password",
    parameters: [
      {
        description: "Id of space whose deletion protection is updated",
        example: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
        in: "path",
        name: "spaceId",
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
          examples: {
            disable: {
              value: {
                enabled: false,
                password: "current-password",
              },
            },
            enable: {
              value: {
                enabled: true,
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
      204: {
        description: "Deletion protection updated",
      },
      400: {
        description: "Invalid space id",
      },
      401: {
        description: "Session is missing, expired or invalidated",
      },
      403: {
        description: "Current password is incorrect",
      },
      404: {
        description: "Space not found or belongs to another user",
      },
      409: {
        description: "Credentials changed while protection was updated",
      },
      422: {
        description: "Invalid request body",
      },
      500: {
        description: "Fatal error occurred, see logs for details",
      },
      503: {
        description: "Database is busy, try again later",
      },
    },
    summary: "Update space deletion protection",
    tags: [
      "Spaces",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<void> {
    const userId = await ensureAuth(event);
    const spaceId = ensureCorrectSpaceId(event);
    await ensureUserOwnSpace(userId, spaceId);

    const validation = SpacesValidator.deletionProtection(
      await readBody(event),
    );
    if (!validation.success) {
      throw createError({
        status: 422,
        statusText:
          validation.error.issues[0]?.message ??
          "Invalid deletion protection data",
      });
    }

    const updateResult = await SpacesService.updateDeletionProtection(
      userId,
      spaceId,
      validation.data,
    );
    if (updateResult.error) {
      let status = 500;
      switch (updateResult.error.code) {
        case CustomError.codes.INVALID: {
          status = 403;
          break;
        }
        case CustomError.codes.NOT_FOUND: {
          status = 404;
          break;
        }
        case CustomError.codes.CONFLICT: {
          status = 409;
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
        statusText: updateResult.error.message,
      });
    }

    setResponseStatus(event, 204);
  },
});
