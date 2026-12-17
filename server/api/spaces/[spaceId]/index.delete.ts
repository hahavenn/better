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
    description: "Delete space by provided id with all related space's data",
    parameters: [
      {
        description: "Id of space to delete",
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
          example: {
            password: "current-password",
          },
        },
      },
      description:
        "Optional for an unprotected space; the current password is required when deletion protection is enabled",
      required: false,
    },
    responses: {
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
      204: {
        description: "Success deleting space",
      },
      400: {
        description: "Invalid space id",
      },
      401: {
        description: "Unauthorized",
      },
      403: {
        description: "Current password is incorrect",
      },
      404: {
        description:
          "Space not found or space's userId is different from requester's userId",
      },
      409: {
        description: "Credentials changed while deletion was in progress",
      },
      422: {
        description:
          "Invalid request body or current password is required for this space",
      },
      500: {
        description: "Server error when deleting space",
      },
      503: {
        description:
          "Temporary database conflict, try again later (SQLSTATE 40001 or 40P01)",
      },
    },
    summary: "Delete space by provided id",
    tags: [
      "Spaces",
    ],
  },
});

export default defineEventHandler({
  async handler(event) {
    const userId = await ensureAuth(event);

    const spaceId = ensureCorrectSpaceId(event);
    await ensureUserOwnSpace(userId, spaceId);

    const validation = SpacesValidator.toDelete(await readBody(event));
    if (!validation.success) {
      throw createError({
        status: 422,
        statusText:
          validation.error.issues[0]?.message ?? "Invalid space deletion data",
      });
    }

    const spaceDeleteResult = await SpacesService.deleteById(
      userId,
      spaceId,
      validation.data.password,
    );
    if (spaceDeleteResult.error) {
      let status = 500;
      switch (spaceDeleteResult.error.code) {
        case CustomError.codes.INVALID: {
          status = validation.data.password === undefined ? 422 : 403;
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
        statusText: spaceDeleteResult.error.message,
      });
    }

    setResponseStatus(event, 204);
  },
});
