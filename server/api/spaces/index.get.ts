import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  getQuery,
  setResponseStatus,
} from "#imports";

import type { SpacesGetResponse } from "~~/shared/apiResponses/spaces/get.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

import SpacesGetQuerySchema from "~~/shared/schemas/spaces/getQuery.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";

import SpacesService from "~~/server/services/spaces/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Get list of user's spaces with filters.<br>Main filter - userId from session.",
    parameters: [
      {
        description: "Get spaces with specified type",
        example: "notes",
        in: "query",
        name: "type",
        required: false,
        schema: {
          enum: [
            "notes",
          ],
          type: "string",
        },
      },
    ],
    responses: {
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
      200: {
        content: {
          "application/json": {
            example: [
              {
                baseSettings: {
                  deleteRequiresPassword: false,
                  pinned: false,
                },
                archivedAt: null,
                createdAt: "2026-04-26T15:49:30.472Z",
                description: "My awesome description",
                id: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
                name: "My awesome name",
                type: "notes",
                updatedAt: "2026-04-26T15:49:30.472Z",
                userId: "ff1135d7-dad2-4e79-a960-c2271b094b0e",
              },
            ],
          },
        },
        description: "Success fetching spaces",
      },
      400: {
        description: "Query parameters doesn't passed validation",
      },
      401: {
        description: "Unauthorized",
      },
      500: {
        description: "Server error when finding spaces",
      },
      503: {
        description:
          "Temporary database conflict, try again later (SQLSTATE 40001 or 40P01)",
      },
    },
    summary: "Get list of user's spaces with filters",
    tags: [
      "Spaces",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<SpacesGetResponse> {
    const userId = await ensureAuth(event);

    const queryValidation = SpacesGetQuerySchema.safeParse(getQuery(event));
    if (!queryValidation.success) {
      throw createError({
        status: 400,
        statusText: queryValidation.error.issues[0]?.message ?? "Invalid query",
      });
    }
    const filters = queryValidation.data;

    const resultQuerying = await SpacesService.getWithFilters(userId, filters);
    if (resultQuerying.error) {
      throw createError({
        status: serviceErrorStatus(resultQuerying.error),
        statusText: resultQuerying.error.message,
      });
    }

    setResponseStatus(event, 200);
    return resultQuerying.data;
  },
});
