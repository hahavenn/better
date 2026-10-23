import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseStatus,
} from "#imports";

import CustomError from "~~/shared/helpers/error/customError.js";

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
    responses: {
      204: {
        description: "Success deleting space",
      },
      400: {
        description: "Invalid space id",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Space not found or space's userId is different from requester's userId",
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

    const spaceDeleteResult = await SpacesService.deleteById(spaceId);
    if (spaceDeleteResult.error) {
      throw createError({
        status:
          spaceDeleteResult.error.code === CustomError.codes.RETRY ? 503 : 500,
        statusText: spaceDeleteResult.error.message,
      });
    }

    setResponseStatus(event, 204);
  },
});
